#!/usr/bin/env node
/**
 * Generate three direction boards for one poster content file.
 *
 *   node render/concept.mjs content/examples/reading-club.yaml
 *   node render/concept.mjs content/xxx.yaml --format moments --out out/concepts
 *
 * Each direction is rendered with the normal renderer, then a concept sheet
 * (A/B/C) is produced at feed-preview size for a boss/user to choose from.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const yaml = require('./vendor/js-yaml.min.js');
const Mustache = require('./vendor/mustache.min.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(ROOT, 'out', '.work');
const RENDER_SCRIPT = path.join(ROOT, 'render', 'render.mjs');

const FORMATS = {
  xiaohongshu: { label: '小红书 3:4（1080×1440）' },
  moments: { label: '朋友圈 9:16（1080×1920）' },
  square: { label: '方图 1:1（1080×1080）' },
};

const PHONE_HEIGHT = {
  xiaohongshu: 480,
  moments: 640,
  square: 360,
};

const THEME_LABEL = {
  warm: '暖色',
  cool: '清冷',
  bold: '高对比',
  shouqianba: '收钱吧黑黄',
};

const NEXT_THEME = {
  warm: 'cool',
  cool: 'bold',
  bold: 'warm',
  shouqianba: 'bold',
};

// A = current layout, B = an alternate layout, C = current layout + alternate
// colour mood. This keeps the comparison about "which direction feels right",
// not about tiny content changes.
const DIRECTION_SETS = {
  event: [
    {
      key: 'A',
      label: '稳重清晰',
      desc: '信息优先，保留图片 / 艺术字主视觉，适合正式通知和活动报名。',
      variant: 'standard',
      theme: 'same',
    },
    {
      key: 'B',
      label: '大字态度',
      desc: '去掉大图，让标题成为唯一焦点，适合一句话很有力的主题。',
      variant: 'type',
      theme: 'same',
    },
    {
      key: 'C',
      label: '换一种气质',
      desc: '保留版式，换一套色彩气质，适合确认冷暖方向。',
      variant: 'standard',
      theme: 'alt',
    },
  ],
  notice: [
    {
      key: 'A',
      label: '清单直给',
      desc: '逐条列出，信息密度高，适合通知、招募和流程说明。',
      variant: 'standard',
      theme: 'same',
    },
    {
      key: 'B',
      label: '卡片分块',
      desc: '每条独立成卡，手机阅读更轻松，适合要点不多但要记住的内容。',
      variant: 'cards',
      theme: 'same',
    },
    {
      key: 'C',
      label: '换一种气质',
      desc: '保留清单，换一套色彩气质，适合确认冷暖方向。',
      variant: 'standard',
      theme: 'alt',
    },
  ],
  statement: [
    {
      key: 'A',
      label: '编辑手记',
      desc: '左对齐，像一页手记，适合有态度、有分量的句子。',
      variant: 'standard',
      theme: 'same',
    },
    {
      key: 'B',
      label: '居中请柬',
      desc: '居中留白，像请柬或海报，适合短句和仪式感。',
      variant: 'center',
      theme: 'same',
    },
    {
      key: 'C',
      label: '换一种气质',
      desc: '保留版式，换一套色彩气质，适合确认冷暖方向。',
      variant: 'standard',
      theme: 'alt',
    },
  ],
};

function usage() {
  console.log(`方向稿生成器

用法:
  node render/concept.mjs <content.yaml> [选项]

选项:
  --format <name>   方向稿使用的尺寸（默认取内容里的第一个尺寸）
  --out <dir>       方向稿输出目录（默认 out/concepts/）
  --browser <path>  指定 Chrome/Edge
  -h, --help        显示本帮助

可用尺寸: ${Object.entries(FORMATS).map(([k, v]) => `${k}(${v.label})`).join(', ')}
可用模板: ${Object.keys(DIRECTION_SETS).join(', ')}`);
}

function parseArgs(argv) {
  const opts = {
    file: null,
    format: null,
    outRoot: path.join(ROOT, 'out', 'concepts'),
    browser: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--format') {
      opts.format = argv[i + 1];
      if (!opts.format) throw new Error('--format 需要一个值');
      i += 1;
    } else if (arg === '--out') {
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
      throw new Error('一次只处理一个内容文件；需要多个文件就分别运行。');
    }
  }

  if (!opts.file) throw new Error('请传入一个内容 YAML 文件。');
  if (opts.format && !FORMATS[opts.format]) {
    throw new Error(`未知尺寸: ${opts.format}（可用: ${Object.keys(FORMATS).join(', ')}）`);
  }
  return opts;
}

function safeName(value) {
  return (
    String(value)
      .trim()
      .replace(/[\s<>:"/\\|?*\x00-\x1f]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'poster'
  );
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

function findBrowser(override) {
  const candidates = [
    override,
    process.env.POSTER_BROWSER,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
    '/usr/bin/microsoft-edge-stable',
    '/snap/bin/chromium',
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('找不到 Chrome / Edge / Chromium。请用 --browser 指定路径，或设置 POSTER_BROWSER。');
}

function screenshot({ htmlPath, outPath, width, height, browser, profileDir }) {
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
    '--virtual-time-budget=5000',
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
    const detail = `${result.stderr || ''}${result.stdout || ''}`
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .slice(-3)
      .join(' | ');
    throw new Error(`浏览器渲染失败，退出码 ${result.status}${detail ? `: ${detail}` : ''}`);
  }
  if (!fs.existsSync(outPath)) throw new Error('浏览器没有生成截图文件');
}

function findOutputDir(base) {
  if (!fs.existsSync(base)) throw new Error(`找不到输出目录: ${base}`);
  const dirs = fs
    .readdirSync(base, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(base, entry.name))
    .filter((dir) => fs.existsSync(path.join(dir, 'manifest.json')));
  if (dirs.length !== 1) {
    throw new Error(`无法确定方向输出目录（在 ${base} 下找到 ${dirs.length} 个 manifest）`);
  }
  return dirs[0];
}

function runRender({ content, tempDir, conceptRoot, key, format, browser }) {
  const directionId = safeName(`${content.id}-${key}`);
  const variantContent = {
    ...content.raw,
    id: directionId,
    version: content.version,
    template: content.template,
    theme: content.theme,
    variant: content.variant,
    formats: [format],
  };
  const tempYaml = path.join(tempDir, `${directionId}.yaml`);
  fs.writeFileSync(tempYaml, yaml.dump(variantContent, { lineWidth: -1 }), 'utf8');

  const directionOutRoot = path.join(conceptRoot, key);
  const args = [
    RENDER_SCRIPT,
    tempYaml,
    '--out',
    directionOutRoot,
    '--formats',
    format,
  ];
  if (browser) args.push('--browser', browser);
  const result = spawnSync(process.execPath, args, {
    encoding: 'utf8',
    timeout: 180000,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error) {
    throw new Error(`方向 ${key} 渲染失败: ${result.error.message}`);
  }
  if (result.status !== 0) {
    const detail = `${result.stderr || ''}${result.stdout || ''}`
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .slice(-10)
      .join('\n');
    throw new Error(`方向 ${key} 渲染失败，退出码 ${result.status}\n${detail}`);
  }

  const outDir = findOutputDir(directionOutRoot);
  const manifest = JSON.parse(fs.readFileSync(path.join(outDir, 'manifest.json'), 'utf8'));
  const entry = manifest.outputs && manifest.outputs[format];
  if (!entry) throw new Error(`方向 ${key} 没有生成 ${format} 输出`);
  return {
    outDir,
    png: path.join(outDir, entry.file),
    manifest,
  };
}

function writeReadme(conceptRoot, content, directions, baseTheme, format) {
  const lines = [];
  lines.push('海报方向稿');
  lines.push('==========');
  lines.push('');
  lines.push(`标题: ${String(content.raw.title || content.id).replace(/\s*\n\s*/g, ' / ')}`);
  lines.push(`日期 / 版本: ${content.posterDate} / v${content.version}`);
  lines.push(`模板 / 基础主题: ${content.template} / ${baseTheme}`);
  lines.push(`尺寸: ${FORMATS[format].label}`);
  lines.push('');
  lines.push('给老板看：先选 A / B / C，再在选中的方向上精修。');
  lines.push('');
  for (const direction of directions) {
    lines.push(`${direction.key}  ${direction.label}`);
    lines.push(`   版式: ${direction.variant}    主题: ${direction.theme}（${THEME_LABEL[direction.theme]}）`);
    lines.push(`   理由: ${direction.desc}`);
    lines.push('');
  }
  lines.push('怎么采用选中的方向：');
  lines.push(`  1. 打开原始内容：${path.relative(ROOT, content.file)}`);
  lines.push('  2. 把 variant / theme 改成上面选中的值（例如 B 行）。');
  lines.push('  3. 重新渲染；如果只想要一个尺寸，先改 formats。');
  lines.push('');
  lines.push('注意：方向稿用于选方向，图中日期、二维码和文案仍来自同一份内容。');
  lines.push('');
  fs.writeFileSync(path.join(conceptRoot, 'README.txt'), lines.join('\n'), 'utf8');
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
    console.error(`读取内容失败: ${error.message}`);
    process.exit(1);
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    console.error('内容文件必须是一个 YAML 对象。');
    process.exit(1);
  }

  const template = String(raw.template || 'event');
  if (!DIRECTION_SETS[template]) {
    console.error(`模板 ${template} 还没有定义方向稿预设。`);
    process.exit(1);
  }
  const baseTheme = String(raw.theme || 'warm');
  if (!THEME_LABEL[baseTheme]) {
    console.error(`未知主题: ${baseTheme}`);
    process.exit(1);
  }
  const contentFormats = Array.isArray(raw.formats) && raw.formats.length
    ? raw.formats.map(String)
    : ['xiaohongshu'];
  const format = opts.format || contentFormats[0] || 'xiaohongshu';
  if (!FORMATS[format]) {
    console.error(`未知尺寸: ${format}`);
    process.exit(1);
  }

  const id = safeName(raw.id || path.basename(opts.file, path.extname(opts.file)));
  const posterDate = dateString(raw.posterDate);
  const version = safeName(raw.version ?? 1);
  const conceptRoot = path.join(
    opts.outRoot,
    safeName(`${posterDate}_${id}_v${version}`)
  );
  const resolvedOut = path.resolve(opts.outRoot);
  const resolvedConcept = path.resolve(conceptRoot);
  if (!resolvedConcept.startsWith(resolvedOut + path.sep)) {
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
  fs.rmSync(conceptRoot, { recursive: true, force: true });
  fs.mkdirSync(conceptRoot, { recursive: true });
  const tempDir = fs.mkdtempSync(path.join(WORK, 'concept-'));
  const sheetProfile = fs.mkdtempSync(path.join(WORK, 'concept-chrome-'));

  try {
    const directions = [];
    for (const preset of DIRECTION_SETS[template]) {
      const theme = preset.theme === 'alt' ? NEXT_THEME[baseTheme] : baseTheme;
      const content = {
        raw,
        file: opts.file,
        id,
        version,
        posterDate,
        template,
        theme,
        variant: preset.variant,
      };

      console.log(
        `\n方向 ${preset.key}：${preset.label}（${preset.variant} / ${theme}）`
      );
      const rendered = runRender({
        content,
        tempDir,
        conceptRoot,
        key: preset.key,
        format,
        browser: opts.browser,
      });
      const direction = {
        key: preset.key,
        label: preset.label,
        desc: preset.desc,
        variant: preset.variant,
        theme,
        outDir: rendered.outDir,
        png: rendered.png,
        warnings: rendered.manifest.warnings || [],
      };
      directions.push(direction);
      console.log(`  ✔ ${path.relative(ROOT, rendered.png)}`);
      if (direction.warnings.length) {
        console.log(`  提示: ${direction.warnings.join('；')}`);
      }
    }

    const sheetTemplate = fs.readFileSync(
      path.join(ROOT, 'templates', 'concept-sheet.html'),
      'utf8'
    );
    const sheetHeight = PHONE_HEIGHT[format] + 540;
    const view = {
      baseHref: pathToFileURL(ROOT + path.sep).href,
      title: String(raw.title || id).replace(/\s*\n\s*/g, ' / '),
      posterDate,
      format,
      formatLabel: FORMATS[format].label,
      baseThemeLabel: THEME_LABEL[baseTheme],
      sheetHeight,
      directions: directions.map((direction) => ({
        ...direction,
        image: path.relative(ROOT, direction.png).replace(/\\/g, '/'),
        themeLabel: THEME_LABEL[direction.theme],
      })),
    };
    const sheetHtml = Mustache.render(sheetTemplate, view);
    const sheetHtmlPath = path.join(conceptRoot, 'concept-sheet.html');
    const sheetPngPath = path.join(conceptRoot, 'concept-sheet.png');
    fs.writeFileSync(sheetHtmlPath, sheetHtml, 'utf8');
    screenshot({
      htmlPath: sheetHtmlPath,
      outPath: sheetPngPath,
      width: 1600,
      height: sheetHeight,
      browser,
      profileDir: sheetProfile,
    });

    const conceptManifest = {
      id,
      posterDate,
      version,
      template,
      baseTheme,
      format,
      generatedAt: new Date().toISOString(),
      source: path.relative(ROOT, opts.file),
      directions: directions.map((direction) => ({
        key: direction.key,
        label: direction.label,
        desc: direction.desc,
        variant: direction.variant,
        theme: direction.theme,
        directory: path.relative(ROOT, direction.outDir),
        file: path.relative(ROOT, direction.png),
        warnings: direction.warnings,
      })),
      sheet: {
        html: 'concept-sheet.html',
        png: 'concept-sheet.png',
      },
    };
    fs.writeFileSync(
      path.join(conceptRoot, 'concept-manifest.json'),
      JSON.stringify(conceptManifest, null, 2),
      'utf8'
    );
    writeReadme(conceptRoot, { raw, file: opts.file, id, version, posterDate, template, theme: baseTheme }, directions, baseTheme, format);

    console.log(`\n方向总览: ${path.relative(ROOT, sheetPngPath)}`);
    console.log('选定 A/B/C 后，把对应 variant / theme 写回内容再正式渲染。');
  } catch (error) {
    console.error(`\n✘ ${error.message}`);
    process.exitCode = 1;
  } finally {
    for (const dir of [tempDir, sheetProfile]) {
      try {
        fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
      } catch {
        // Best-effort cleanup.
      }
    }
  }
}

main();
