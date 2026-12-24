#!/usr/bin/env node
/**
 * Mechanical pre-delivery review for a rendered poster.
 *
 * Usage:
 *   node render/review.mjs content/xxx.yaml
 *   node render/review.mjs content/xxx.yaml --strict
 *
 * It does not replace the visual review. It checks the parts a machine can
 * check: brief strategy fields, output files/manifest warnings, QR status,
 * delivery pack, and source asset resolution.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const yaml = require('./vendor/js-yaml.min.js');
const { PNG } = require('./vendor/pngjs.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function usage() {
  console.log(`交付前机械复核

用法:
  node render/review.mjs <content.yaml> [选项]

选项:
  --out <dir>   输出目录（默认 out/）
  --strict      有警告也按失败处理
  -h, --help    显示帮助

复核内容:
  - brief v2 的商业策略字段是否补齐
  - 是否引用了 brief，brief 是否被归档
  - 成品/manifest 是否存在、尺寸与交付包是否完整
  - manifest 里的警告、二维码状态、DOM 质检
  - 产品图/配图的分辨率是否过低

视觉评分仍需人/Agent 看最终图，标准见 docs/design-review-rubric.md。`);
}

function parseArgs(argv) {
  const opts = { file: null, outRoot: path.join(ROOT, 'out'), strict: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--strict') opts.strict = true;
    else if (arg === '--out') {
      const value = argv[i + 1];
      if (!value) throw new Error('--out 需要一个值');
      opts.outRoot = path.resolve(ROOT, value);
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      usage();
      process.exit(0);
    } else if (arg.startsWith('--')) {
      throw new Error(`未知选项: ${arg}`);
    } else if (!opts.file) {
      opts.file = path.resolve(ROOT, arg);
    } else {
      throw new Error('一次只处理一个内容文件。');
    }
  }
  if (!opts.file) throw new Error('请传入一个内容 YAML 文件。');
  return opts;
}

function safeName(value) {
  return String(value)
    .trim()
    .replace(/[\s<>:"/\\|?*\x00-\x1f]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'poster';
}

function dateString(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string' && value.trim()) return value.trim();
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function get(obj, keys) {
  let current = obj;
  for (const key of keys) {
    if (current === null || typeof current !== 'object') return undefined;
    current = current[key];
  }
  return current;
}

function isEmpty(value) {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') {
    const text = value.trim();
    return text === '' || text === '待确认' || text === '待定';
  }
  if (Array.isArray(value)) return value.filter((item) => !isEmpty(item)).length === 0;
  return false;
}

function loadYaml(file) {
  return yaml.load(fs.readFileSync(file, 'utf8'));
}

function jpegSize(buffer) {
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    let marker = buffer[offset + 1];
    while (marker === 0xff && offset + 2 < buffer.length) {
      offset += 1;
      marker = buffer[offset + 1];
    }
    if (marker === 0xd8 || marker === 0xd9) {
      offset += 2;
      continue;
    }
    if (offset + 4 > buffer.length) break;
    const length = buffer.readUInt16BE(offset + 2);
    if (length < 2) break;
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + length;
  }
  return null;
}

function imageInfo(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.svg') return { vector: true };
  if (ext === '.png') {
    const png = PNG.sync.read(fs.readFileSync(file));
    return { width: png.width, height: png.height };
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return jpegSize(fs.readFileSync(file));
  }
  return null;
}

function briefReport(content, errors, warnings) {
  if (!content.brief) {
    warnings.push('content 没有引用 brief；建议在内容里写 brief: briefs/<id>.yaml');
    return { exists: false, missingCore: [], missingBasics: [], file: null };
  }
  const briefFile = path.isAbsolute(content.brief)
    ? content.brief
    : path.join(ROOT, content.brief);
  if (!fs.existsSync(briefFile)) {
    errors.push(`brief 文件不存在: ${content.brief}`);
    return { exists: false, missingCore: [], missingBasics: [], file: null };
  }
  let brief;
  try {
    brief = loadYaml(briefFile);
  } catch (error) {
    errors.push(`brief 解析失败: ${error.message}`);
    return { exists: false, missingCore: [], missingBasics: [], file: briefFile };
  }
  if (!brief || typeof brief !== 'object' || Array.isArray(brief)) {
    errors.push('brief 必须是一个 YAML 对象');
    return { exists: false, missingCore: [], missingBasics: [], file: briefFile };
  }

  const core = [
    [['strategy', 'businessProblem'], '商业问题'],
    [['strategy', 'objective'], '可衡量目标'],
    [['strategy', 'audienceInsight'], '受众洞察'],
    [['strategy', 'proposition'], '核心主张'],
    [['strategy', 'creativeConcept'], '创意概念'],
    [['strategy', 'reasonsToBelieve'], '支持证据'],
    [['strategy', 'brandVoice', 'use'], '品牌语气（用）'],
    [['strategy', 'brandVoice', 'avoid'], '品牌语气（避免）'],
  ];
  const basics = [
    ['goal', '目标'],
    ['audience', '受众'],
    ['keyMessage', '核心信息'],
    ['mustHave', '必须出现的信息'],
    ['successMetric', '成功标准'],
    ['acceptance', '验收标准'],
  ];
  const missingCore = core.filter(([keys]) => isEmpty(get(brief, keys))).map(([, label]) => label);
  const missingBasics = basics.filter(([key]) => isEmpty(get(brief, [key]))).map(([, label]) => label);

  for (const label of missingCore) warnings.push(`brief 还缺商业策略字段：${label}`);
  for (const label of missingBasics) warnings.push(`brief 还缺基础字段：${label}`);

  const referenceBoard = get(brief, ['referenceBoard']);
  if (!isEmpty(referenceBoard)) {
    const boardFile = path.isAbsolute(referenceBoard)
      ? referenceBoard
      : path.join(ROOT, referenceBoard);
    if (!fs.existsSync(boardFile)) {
      errors.push(`brief 引用的参考板不存在: ${referenceBoard}`);
    }
  }

  return {
    exists: true,
    missingCore,
    missingBasics,
    file: briefFile,
    brief,
    referenceBoard: !isEmpty(referenceBoard) ? String(referenceBoard) : '',
  };
}

function assetReport(content, warnings) {
  const images = [];
  for (const product of content.products || []) {
    if (product && product.image) {
      images.push({
        label: `产品图「${product.name || '未命名'}」`,
        file: product.image,
        minSide: 220,
      });
    }
  }
  if (content.photo) {
    images.push({ label: '配图 photo', file: content.photo, minSide: 800 });
  }
  const findings = [];
  for (const item of images) {
    const abs = path.isAbsolute(item.file) ? item.file : path.join(ROOT, item.file);
    if (!fs.existsSync(abs)) {
      warnings.push(`${item.label} 不存在: ${item.file}`);
      continue;
    }
    const info = imageInfo(abs);
    if (!info) {
      findings.push(`${item.label} 无法读取尺寸: ${item.file}`);
      continue;
    }
    if (info.vector) continue;
    const shortSide = Math.min(info.width, info.height);
    if (shortSide < item.minSide) {
      warnings.push(
        `${item.label} 分辨率偏低（${info.width}×${info.height}，建议短边 ≥ ${item.minSide}px）: ${item.file}`
      );
    }
  }
  return findings;
}

function outputReport(content, opts, errors, warnings) {
  const id = safeName(content.id || 'poster');
  const posterDate = dateString(content.posterDate);
  const version = safeName(content.version ?? 1);
  const outDir = path.join(opts.outRoot, safeName(`${posterDate}_${id}_v${version}`));
  const manifestPath = path.join(outDir, 'manifest.json');
  if (!fs.existsSync(outDir)) {
    errors.push(`找不到成品目录: ${path.relative(ROOT, outDir)}（先运行 render.mjs）`);
    return { outDir, manifest: null };
  }
  if (!fs.existsSync(manifestPath)) {
    errors.push(`成品目录缺少 manifest.json: ${path.relative(ROOT, manifestPath)}`);
    return { outDir, manifest: null };
  }
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (error) {
    errors.push(`manifest.json 解析失败: ${error.message}`);
    return { outDir, manifest: null };
  }

  if (manifest.brief && content.brief && !fs.existsSync(path.join(outDir, manifest.brief))) {
    warnings.push('manifest 记录了 brief，但成品目录里没有 brief 文件');
  }
  if (Array.isArray(manifest.warnings) && manifest.warnings.length) {
    for (const warning of manifest.warnings) warnings.push(`渲染器警告：${warning}`);
  }
  const outputs = manifest.outputs || {};
  if (!Object.keys(outputs).length) errors.push('manifest 里没有 output');
  for (const [format, entry] of Object.entries(outputs)) {
    const file = path.join(outDir, entry.file || '');
    if (!entry.file || !fs.existsSync(file)) {
      errors.push(`${format} 成品文件不存在: ${entry.file}`);
    }
    if (content.qrData && !content.qr) {
      if (entry.qrVerified !== true) warnings.push(`${format}: qrData 已填，但二维码没有通过回读校验`);
    } else if ((content.qr || content.qrData) && !entry.qrDecoded) {
      warnings.push(`${format}: 二维码图片未能自动解码，请人工扫码确认`);
    }
    const domIssues = entry.qa && entry.qa.dom && entry.qa.dom.issues;
    if (Array.isArray(domIssues) && domIssues.length) {
      warnings.push(`${format}: DOM 质检仍有问题：${domIssues.join(' | ')}`);
    }
  }

  const deliveryDir = path.join(outDir, 'delivery');
  if (!fs.existsSync(path.join(deliveryDir, 'web'))) {
    warnings.push('还没有交付包：最终交付前建议加 --pack 重新渲染');
  } else {
    for (const entry of Object.values(outputs)) {
      const jpg = entry.file ? entry.file.replace(/\.png$/i, '.jpg') : '';
      if (!jpg || !fs.existsSync(path.join(deliveryDir, 'web', jpg))) {
        warnings.push(`交付包缺少 ${jpg || '对应 JPG'}`);
      }
    }
  }
  return { outDir, manifest };
}

function writeReview({ content, briefInfo, outInfo, errors, warnings, status, outDir }) {
  const lines = [];
  lines.push('# 设计复核（自动检查）');
  lines.push('');
  lines.push(`- 内容：${content.id || ''}`);
  lines.push(`- 标题：${String(content.title || '').replace(/\s*\n\s*/g, ' / ')}`);
  lines.push(`- 需求卡：${content.brief || '（未引用）'}`);
  lines.push(`- 成品：${outInfo.outDir ? path.relative(ROOT, outInfo.outDir) : '（未找到）'}`);
  lines.push(`- 机械结论：**${status}**`);
  lines.push('');
  lines.push('## 机械检查');
  lines.push('');
  lines.push('| 项目 | 结果 |');
  lines.push('|---|---|');
  lines.push(`| brief v2 商业策略 | ${briefInfo.exists ? (briefInfo.missingCore.length ? `缺 ${briefInfo.missingCore.join('、')}` : '已补齐') : '未提供'} |`);
  lines.push(`| brief 基础字段 | ${briefInfo.exists ? (briefInfo.missingBasics.length ? `缺 ${briefInfo.missingBasics.join('、')}` : '完整') : '未提供'} |`);
  lines.push(`| 参考板 | ${briefInfo.referenceBoard ? '已提供' : '未提供'} |`);
  lines.push(`| 成品与 manifest | ${outInfo.manifest ? '存在' : '缺失'} |`);
  lines.push(`| manifest 警告 | ${outInfo.manifest ? (outInfo.manifest.warnings || []).length : '-'} |`);
  lines.push(`| 交付包 | ${outInfo.outDir && fs.existsSync(path.join(outInfo.outDir, 'delivery', 'web')) ? '存在' : '未生成'} |`);
  lines.push('');
  if (errors.length) {
    lines.push('## 阻塞项');
    lines.push('');
    for (const error of errors) lines.push(`- ${error}`);
    lines.push('');
  }
  if (warnings.length) {
    lines.push('## 待处理');
    lines.push('');
    for (const warning of warnings) lines.push(`- ${warning}`);
    lines.push('');
  }
  lines.push('## 视觉复核（需要看最终图）');
  lines.push('');
  lines.push('按 `docs/design-review-rubric.md` 打 0/1/2 分，记录到 `feedback/design-review-<id>.yaml`：');
  lines.push('');
  lines.push('| 评审项 | 0/1/2 | 证据/备注 |');
  lines.push('|---|---|---|');
  for (const name of [
    '商业匹配',
    '信息层级',
    '文案质量',
    '创意与原创性',
    '字体与可读性',
    '色彩与对比',
    '构图与留白',
    '图片与资产',
    '品牌一致性',
    '生产就绪',
  ]) {
    lines.push(`| ${name} |  |  |`);
  }
  lines.push('');
  lines.push('硬性否决项：信息错误、二维码不可扫、素材授权不明、虚假/合规风险、关键信息被裁、产品名与图片不对应。');
  lines.push('');
  lines.push('**机械检查通过 ≠ 可以交付；没有看过最终图，不要说已完成。**');
  lines.push('');

  const reviewPath = path.join(outDir, 'review-auto.md');
  fs.writeFileSync(reviewPath, lines.join('\n'), 'utf8');
  return reviewPath;
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    usage();
    process.exit(1);
  }

  let content;
  try {
    content = loadYaml(opts.file);
  } catch (error) {
    console.error(`读取内容失败: ${error.message}`);
    process.exit(1);
  }
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    console.error('内容文件必须是一个 YAML 对象。');
    process.exit(1);
  }

  const errors = [];
  const warnings = [];
  const briefInfo = briefReport(content, errors, warnings);
  assetReport(content, warnings);
  const outInfo = outputReport(content, opts, errors, warnings);

  let status = 'READY FOR VISUAL REVIEW';
  if (errors.length) status = 'BLOCKED';
  else if (warnings.length) status = 'NEEDS REVISION';

  console.log(`\n${content.id || 'poster'}: ${status}`);
  console.log(`brief: ${briefInfo.exists ? (briefInfo.missingCore.length ? `缺 ${briefInfo.missingCore.length} 项策略字段` : '策略字段已补齐') : '未提供'}`);
  console.log(`output: ${outInfo.outDir ? path.relative(ROOT, outInfo.outDir) : 'missing'}`);
  if (errors.length) {
    console.log('阻塞项:');
    for (const error of errors) console.log(`  - ${error}`);
  }
  if (warnings.length) {
    console.log('待处理:');
    for (const warning of warnings) console.log(`  - ${warning}`);
  }

  if (outInfo.outDir && fs.existsSync(outInfo.outDir)) {
    const reviewPath = writeReview({ content, briefInfo, outInfo, errors, warnings, status, outDir: outInfo.outDir });
    console.log(`汇报: ${path.relative(ROOT, reviewPath)}`);
  }
  console.log('视觉复核仍需看最终图；评分标准见 docs/design-review-rubric.md。\n');

  if (errors.length || (opts.strict && warnings.length)) process.exit(1);
}

main();
