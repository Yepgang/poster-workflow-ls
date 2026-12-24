#!/usr/bin/env node
/**
 * Build a reference/moodboard from references/<id>.yaml.
 *
 * Images are optional. With --capture, pages without an image are captured
 * into assets/references/<id>/ (ignored by Git) so the board can still show a
 * visual preview. Only use captured images for internal direction research.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { findBrowser } from './browser.mjs';

const require = createRequire(import.meta.url);
const yaml = require('./vendor/js-yaml.min.js');
const Mustache = require('./vendor/mustache.min.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(ROOT, 'out', '.work');

function usage() {
  console.log(`参考研究板

用法:
  node render/reference.mjs <reference.yaml> [选项]

选项:
  --capture      对没有本地图片的条目，用无头浏览器截取页面（存到 assets/references/，默认不提交）
  --out <dir>    输出目录（默认 out/references/）
  --browser <p>  指定 Chrome/Edge
  -h, --help     显示帮助

说明:
  - 先由 Agent 检索并填写 references/<id>.yaml；
  - 不要直接复制第三方页面/图片当成品；
  - 参考板用于方向判断，不代替原始 brief 和视觉评审。`);
}

function parseArgs(argv) {
  const opts = {
    file: null,
    outRoot: path.join(ROOT, 'out', 'references'),
    browser: null,
    capture: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--capture') opts.capture = true;
    else if (arg === '--out') {
      const value = argv[i + 1];
      if (!value) throw new Error('--out 需要一个值');
      opts.outRoot = path.resolve(ROOT, value);
      i += 1;
    } else if (arg === '--browser') {
      opts.browser = argv[i + 1];
      if (!opts.browser) throw new Error('--browser 需要一个值');
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      usage();
      process.exit(0);
    } else if (arg.startsWith('--')) {
      throw new Error(`未知选项: ${arg}`);
    } else if (!opts.file) {
      opts.file = path.resolve(ROOT, arg);
    } else {
      throw new Error('一次只处理一个参考 YAML；需要多个文件就分别运行。');
    }
  }
  if (!opts.file) throw new Error('请传入一个参考 YAML 文件。');
  return opts;
}

function safeName(value) {
  return String(value)
    .trim()
    .replace(/[\s<>:"/\\|?*\x00-\x1f]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'reference';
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

function splitDetail(result) {
  return `${result.stderr || ''}${result.stdout || ''}`
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .slice(-3)
    .join(' | ');
}

function screenshotFile({ htmlPath, outPath, width, height, browser }) {
  const profileDir = fs.mkdtempSync(path.join(WORK, 'ref-board-chrome-'));
  try {
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--window-size=${width},${height}`,
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--log-level=3',
      '--allow-file-access-from-files',
      '--virtual-time-budget=6000',
      `--screenshot=${outPath}`,
      pathToFileURL(htmlPath).href,
    ];
    const result = spawnSync(browser, args, {
      encoding: 'utf8',
      timeout: 120000,
      maxBuffer: 8 * 1024 * 1024,
    });
    if (result.error) throw new Error(`启动浏览器失败: ${result.error.message}`);
    if (result.status !== 0) {
      throw new Error(`浏览器渲染参考板失败，退出码 ${result.status}${splitDetail(result) ? `: ${splitDetail(result)}` : ''}`);
    }
    if (!fs.existsSync(outPath)) throw new Error('浏览器没有生成参考板截图');
  } finally {
    fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 3 });
  }
}

function captureUrl({ url, outPath, browser }) {
  const profileDir = fs.mkdtempSync(path.join(WORK, 'ref-capture-'));
  try {
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1280,800',
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--log-level=3',
      '--virtual-time-budget=6000',
      `--screenshot=${outPath}`,
      url,
    ];
    const result = spawnSync(browser, args, {
      encoding: 'utf8',
      timeout: 90000,
      maxBuffer: 8 * 1024 * 1024,
    });
    if (result.error) return { ok: false, error: result.error.message };
    if (result.status !== 0 || !fs.existsSync(outPath) || fs.statSync(outPath).size === 0) {
      return { ok: false, error: `退出码 ${result.status}${splitDetail(result) ? `: ${splitDetail(result)}` : ''}` };
    }
    return { ok: true };
  } finally {
    fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 3 });
  }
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

  let raw;
  try {
    raw = yaml.load(fs.readFileSync(opts.file, 'utf8'));
  } catch (error) {
    console.error(`读取参考文件失败: ${error.message}`);
    process.exit(1);
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    console.error('参考文件必须是一个 YAML 对象。');
    process.exit(1);
  }
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  if (!rawItems.length) {
    console.error('参考文件至少需要一个 items 条目。');
    process.exit(1);
  }

  const id = safeName(raw.id || path.basename(opts.file, path.extname(opts.file)));
  const date = dateString(raw.date || raw.posterDate);
  const version = safeName(raw.version ?? 1);
  const outRoot = path.resolve(opts.outRoot);
  const outDir = path.join(outRoot, safeName(`${date}_${id}_v${version}`));
  if (!path.resolve(outDir).startsWith(outRoot + path.sep)) {
    console.error('拒绝写入意料之外的路径。');
    process.exit(1);
  }

  let browser;
  try {
    browser = findBrowser(opts.browser);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }

  fs.mkdirSync(WORK, { recursive: true });
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const warnings = [];
  const items = [];
  for (let index = 0; index < rawItems.length; index += 1) {
    const source = rawItems[index] || {};
    const label = String(source.label || `参考 ${index + 1}`).trim();
    const role = String(source.role || '').trim();
    const url = String(source.url || '').trim();
    let image = String(source.image || '').trim();
    let captured = false;

    if (image && !/^https?:/i.test(image)) {
      const abs = path.isAbsolute(image) ? image : path.join(ROOT, image);
      if (!fs.existsSync(abs)) {
        warnings.push(`${label}: 图片不存在，已改为链接卡（${image}）`);
        image = '';
      }
    }

    if (!image && opts.capture && url) {
      const captureDir = path.join(ROOT, 'assets', 'references', id);
      fs.mkdirSync(captureDir, { recursive: true });
      const capturePath = path.join(captureDir, `${index + 1}-${safeName(label)}.png`);
      const result = captureUrl({ url, outPath: capturePath, browser });
      if (result.ok) {
        image = path.relative(ROOT, capturePath).replace(/\\/g, '/');
        captured = true;
        console.log(`  captured ${label}: ${image}`);
      } else {
        warnings.push(`${label}: 页面截图失败，已改为链接卡（${result.error}）`);
      }
    }

    if (image) {
      console.log(`  image ${label}: ${captured ? 'captured' : image}`);
    }

    items.push({
      label,
      role,
      source: String(source.source || '').trim(),
      url,
      image: image ? (image.startsWith('http') ? image : image.replace(/\\/g, '/')) : '',
      borrow: String(source.borrow || '').trim(),
      avoid: String(source.avoid || '').trim(),
      note: String(source.note || '').trim(),
      captured,
    });
  }

  const rows = Math.ceil(items.length / 2);
  const sheetHeight = Math.max(760, 250 + rows * 450 + 60);
  const view = {
    baseHref: pathToFileURL(ROOT + path.sep).href,
    title: String(raw.title || `参考研究：${id}`),
    date,
    purpose: String(raw.purpose || '找方向，不找模板；只借方法，不抄版式。'),
    query: String(raw.query || ''),
    itemCount: items.length,
    sheetHeight,
    footer: String(raw.footer || '参考只用于方向判断；不直接复制版式、图片或文案。图片来源/授权需在采用前确认。'),
    items,
  };

  const template = fs.readFileSync(path.join(ROOT, 'templates', 'reference-board.html'), 'utf8');
  const html = Mustache.render(template, view);
  const htmlPath = path.join(outDir, 'reference-board.html');
  const pngPath = path.join(outDir, 'reference-board.png');
  fs.writeFileSync(htmlPath, html, 'utf8');
  try {
    screenshotFile({ htmlPath, outPath: pngPath, width: 1600, height: sheetHeight, browser });
  } catch (error) {
    console.error(`✘ ${error.message}`);
    process.exitCode = 1;
    return;
  }

  const manifest = {
    id,
    title: view.title,
    date,
    version,
    generatedAt: new Date().toISOString(),
    source: path.relative(ROOT, opts.file),
    capture: Boolean(opts.capture),
    items: items.map((item) => ({
      label: item.label,
      role: item.role,
      source: item.source,
      url: item.url,
      image: item.image,
      captured: item.captured,
      borrow: item.borrow,
      avoid: item.avoid,
      note: item.note,
    })),
    warnings,
    board: { html: 'reference-board.html', png: 'reference-board.png' },
  };
  fs.writeFileSync(path.join(outDir, 'reference-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

  const lines = [];
  lines.push('参考研究板');
  lines.push('==========');
  lines.push('');
  lines.push(`标题: ${view.title}`);
  lines.push(`日期: ${date}`);
  lines.push(`来源 YAML: ${path.relative(ROOT, opts.file)}`);
  lines.push(`参考数量: ${items.length}`);
  if (warnings.length) {
    lines.push('');
    lines.push('提示:');
    for (const warning of warnings) lines.push(`  - ${warning}`);
  }
  lines.push('');
  lines.push('怎么用:');
  lines.push('  1. 看参考板的“借鉴 / 避免”，只借方法，不复制版式、图片或文案。');
  lines.push('  2. 把结论写进 brief 的 strategy / references，再出 A/B/C 方向。');
  lines.push('  3. 采用第三方图片前确认授权；assets/references/ 默认不提交。');
  lines.push('');
  fs.writeFileSync(path.join(outDir, 'README.txt'), lines.join('\n'), 'utf8');

  console.log(`\n参考板: ${path.relative(ROOT, pngPath)}`);
  if (warnings.length) {
    console.log('提示:');
    for (const warning of warnings) console.log(`  - ${warning}`);
  }
  console.log('参考只用于方向判断；不要把参考图当成品。');
}

main();
