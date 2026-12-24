#!/usr/bin/env node
/**
 * Poster renderer.
 *
 * Usage:
 *   node render/render.mjs content/examples/reading-club.yaml
 *   node render/render.mjs --all
 *   node render/render.mjs content/xxx.yaml --formats xiaohongshu,square
 *   node render/render.mjs --all --strict
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const yaml = require('./vendor/js-yaml.min.js');
const Mustache = require('./vendor/mustache.min.js');
const qrcode = require('./vendor/qrcode.js');
const { PNG } = require('./vendor/pngjs.js');
const jsQR = require('./vendor/jsQR.js');
const jpegEncode = require('./vendor/jpeg-js-encoder.js');

// This gives QR text (including Chinese) UTF-8 encoding.
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(ROOT, 'out', '.work');
const CONTENT_DIR = path.join(ROOT, 'content');

const FORMATS = {
  xiaohongshu: { width: 1080, height: 1440, label: '小红书 3:4' },
  moments: { width: 1080, height: 1920, label: '朋友圈 9:16' },
  square: { width: 1080, height: 1080, label: '方图 1:1' },
  wide: { width: 1920, height: 1080, label: '横版 16:9（1920×1080）' },
};

const TEMPLATES = {
  event: { required: ['title', 'datetime', 'location'], titleWarn: 18, qrRecommended: true },
  notice: { required: ['title', 'points'], titleWarn: 16, qrRecommended: true },
  statement: { required: ['title'], titleWarn: 34, qrRecommended: false },
  family: { required: ['title', 'products'], titleWarn: 20, qrRecommended: false },
};

const VARIANTS = {
  event: ['standard', 'type'],
  notice: ['standard', 'cards'],
  statement: ['standard', 'center'],
  family: ['standard'],
};

function usage() {
  console.log(`海报渲染器

用法:
  node render/render.mjs <content.yaml> [选项]
  node render/render.mjs --all [选项]

选项:
  --formats <a,b>   覆盖内容里写的尺寸，例如: --formats xiaohongshu,square
  --out <dir>       输出目录（默认 out/）
  --browser <path>  指定 Chrome/Edge 可执行文件
  --strict          有警告也按失败处理
  --pack            额外生成交付包（JPEG + 带 sha256 的 manifest + README）
  --keep-html       保留临时 HTML 便于调试
  --no-qr-check     跳过二维码解码校验
  --all             渲染 content/ 下所有 YAML
  -h, --help        显示本帮助

可用尺寸: ${Object.entries(FORMATS).map(([k, v]) => `${k}(${v.label})`).join(', ')}
可用模板: ${Object.keys(TEMPLATES).join(', ')}
可用变体: ${Object.entries(VARIANTS).map(([k, v]) => `${k}=${v.join('/')}`).join('; ')}
可用主题: 见 templates/themes/ 目录`);
}

function parseArgs(argv) {
  const opts = {
    all: false,
    strict: false,
    pack: false,
    keepHtml: false,
    noQrCheck: false,
    formats: null,
    outRoot: path.join(ROOT, 'out'),
    browser: null,
    files: [],
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--all') opts.all = true;
    else if (arg === '--strict') opts.strict = true;
    else if (arg === '--pack') opts.pack = true;
    else if (arg === '--keep-html') opts.keepHtml = true;
    else if (arg === '--no-qr-check') opts.noQrCheck = true;
    else if (arg === '--formats') {
      const value = argv[i + 1];
      if (!value) throw new Error('--formats 需要一个值');
      opts.formats = value.split(',').map((s) => s.trim()).filter(Boolean);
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
    } else {
      opts.files.push(path.resolve(ROOT, arg));
    }
  }

  if (opts.formats) {
    for (const f of opts.formats) {
      if (!FORMATS[f]) throw new Error(`未知尺寸: ${f}（可用: ${Object.keys(FORMATS).join(', ')}）`);
    }
  }

  return opts;
}

function listContent(dir) {
  const found = [];
  if (!fs.existsSync(dir)) return found;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...listContent(full));
    else if (/\.ya?ml$/i.test(entry.name)) found.push(full);
  }
  return found.sort();
}

function safeName(value) {
  return String(value)
    .trim()
    .replace(/[\s<>:"/\\|?*\x00-\x1f]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'poster';
}

function localDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dateString(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string' && value.trim()) return value.trim();
  return localDateString();
}

function asString(value, fallback = '') {
  if (value === undefined || value === null) return fallback;
  return String(value);
}

function makeQrDataUri(text) {
  const qr = qrcode(0, 'M');
  qr.addData(String(text));
  qr.make();
  const svg = qr.createSvgTag({ cellSize: 8, margin: 4, scalable: true });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function fileDigest(file) {
  const buffer = fs.readFileSync(file);
  return {
    bytes: buffer.length,
    sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
  };
}

// WCAG relative luminance / contrast. Borrowed from the theme gate in
// duduhaibao's preflight.py (MIT), adapted to this project's CSS variables.
function relativeLuminance(hex) {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

function checkThemeContrast(theme) {
  const warnings = [];
  let colors;
  try {
    const css = fs.readFileSync(
      path.join(ROOT, 'templates', 'themes', `${theme}.css`),
      'utf8'
    );
    colors = {};
    for (const match of css.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)) {
      colors[match[1].toLowerCase()] = match[2];
    }
  } catch {
    return warnings;
  }

  const rules = [
    ['ink', 'bg', 4.5, '正文/标题'],
    ['muted', 'bg', 4.5, '次要文字（画布底）'],
    ['muted', 'paper', 4.5, '次要文字（卡片底）'],
    ['ink', 'paper', 4.5, '卡片文字'],
    ['on-accent', 'accent', 3.0, '强调底色上的文字（大字）'],
    ['accent-strong', 'bg', 3.0, '强调色文字/装饰（大字）'],
  ];

  for (const [fg, bg, minimum, label] of rules) {
    const fgColor = colors[fg];
    const bgColor = colors[bg];
    if (!fgColor || !bgColor) continue;
    const ratio = contrastRatio(fgColor, bgColor);
    if (ratio < minimum) {
      warnings.push(
        `主题 ${theme} 对比度不足：${label} ${fg}/${bg} = ${ratio.toFixed(2)}:1，建议 ≥ ${minimum}:1`
      );
    }
  }
  return warnings;
}

function checkContentRisk(data) {
  const warnings = [];
  const text = [
    data.title,
    data.subtitle,
    data.body,
    data.brand,
    data.topnote,
    data.eyebrow,
    data.datetime,
    data.location,
    data.cta,
    data.ctaNote,
    data.footer,
    data.badge,
    data.artWord,
    ...data.points.map((point) => point.text),
    ...data.products.flatMap((product) => [product.name, product.note]),
    ...data.tags,
  ]
    .filter(Boolean)
    .join('\n');

  // Borrowed from luobo-design's check.py (MIT): absolute advertising words
  // and leftover placeholder markers are warnings for a human to confirm.
  const absoluteWords = [
    '最好',
    '最佳',
    '最优',
    '最低价',
    '最便宜',
    '最高级',
    '国家级',
    '世界级',
    '顶级',
    '绝对',
    '唯一',
    '100%',
    '全网第一',
    '销量第一',
  ];
  const hits = [...new Set(absoluteWords.filter((word) => text.includes(word)))];
  if (hits.length) {
    warnings.push(`疑似广告法绝对化用语（请确认）：${hits.join('、')}`);
  }

  const placeholder =
    /\b(?:TODO|TBD|FIXME|Lorem ipsum)\b|待补充|待确认|待定|示例数据|占位/i.exec(text);
  if (placeholder) {
    warnings.push(`内容里仍有待补/占位标记：${placeholder[0]}`);
  }
  return warnings;
}

function assetExists(value) {
  if (!value || /^data:/i.test(value)) return true;
  if (/^https?:/i.test(value)) return false;
  const abs = path.isAbsolute(value) ? value : path.join(ROOT, value);
  return fs.existsSync(abs);
}

function prepare(raw, file, opts) {
  const errors = [];
  const warnings = [];
  const data = { ...raw };

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('内容文件必须是一个 YAML 对象');
  }

  data.id = safeName(data.id || path.basename(file, path.extname(file)));
  data.version = safeName(data.version ?? 1);
  data.posterDate = dateString(data.posterDate);
  data.template = asString(data.template, 'event');
  data.theme = asString(data.theme, 'warm');
  data.variant = asString(data.variant, 'standard');
  data.brief = asString(data.brief);
  data.brand = asString(data.brand);
  data.topnote = asString(data.topnote);
  data.eyebrow = asString(data.eyebrow);
  data.title = asString(data.title);
  data.subtitle = asString(data.subtitle);
  data.body = asString(data.body);
  data.datetime = asString(data.datetime);
  data.location = asString(data.location);
  data.cta = asString(data.cta, '扫码查看');
  data.ctaNote = asString(data.ctaNote);
  data.badge = asString(data.badge);
  data.footer = asString(data.footer);
  data.photo = asString(data.photo);
  data.logo = asString(data.logo);
  data.qr = asString(data.qr);
  data.qrData = asString(data.qrData);
  data.artWord = asString(data.artWord) || Array.from(data.title.replace(/\s+/g, ''))[0] || '·';

  if (opts.formats) data.formats = opts.formats;
  else if (Array.isArray(data.formats) && data.formats.length) data.formats = data.formats.map(String);
  else data.formats = ['xiaohongshu'];

  data.tags = Array.isArray(data.tags) ? data.tags.map((t) => String(t)) : [];
  data.products = Array.isArray(data.products)
    ? data.products.map((product) => {
        if (product && typeof product === 'object') {
          return {
            name: asString(product.name),
            image: asString(product.image),
            note: asString(product.note),
          };
        }
        return { name: asString(product), image: '', note: '' };
      })
    : [];
  data.points = Array.isArray(data.points)
    ? data.points.map((point, index) => {
        const no = String(index + 1).padStart(2, '0');
        if (point && typeof point === 'object') {
          return {
            no: asString(point.no, no),
            text: asString(point.text ?? point.title ?? point.value ?? ''),
          };
        }
        return { no, text: asString(point) };
      })
    : [];

  if (!TEMPLATES[data.template]) {
    errors.push(`未知模板: ${data.template}（可用: ${Object.keys(TEMPLATES).join(', ')}）`);
  } else if (!VARIANTS[data.template].includes(data.variant)) {
    errors.push(
      `未知版式变体: ${data.variant}（${data.template} 可用: ${VARIANTS[data.template].join(', ')}）`
    );
  }
  if (!fs.existsSync(path.join(ROOT, 'templates', 'themes', `${data.theme}.css`))) {
    errors.push(`未知主题: ${data.theme}`);
  } else {
    warnings.push(...checkThemeContrast(data.theme));
  }
  for (const format of data.formats) {
    if (!FORMATS[format]) errors.push(`未知尺寸: ${format}`);
  }

  if (data.qr && data.qrData) warnings.push('同时提供 qr 与 qrData，本次优先使用 qr 图片');
  if (!data.qr && data.qrData) {
    try {
      data.qr = makeQrDataUri(data.qrData);
      data.qrGenerated = true;
    } catch (error) {
      errors.push(`二维码生成失败: ${error.message}`);
    }
  }
  data.hasQr = Boolean(data.qr);
  data.hasMeta = Boolean(data.datetime || data.location);
  data.hasTags = data.tags.length > 0;

  if (data.logo && !assetExists(data.logo)) errors.push(`logo 文件不存在: ${data.logo}`);
  if (data.photo && !assetExists(data.photo)) errors.push(`photo 文件不存在: ${data.photo}`);
  if (data.brief && !assetExists(data.brief)) errors.push(`brief 文件不存在: ${data.brief}`);
  for (const product of data.products) {
    if (product.image && !assetExists(product.image)) {
      errors.push(`产品图不存在: ${product.image}`);
    }
    if (product.image && /^https?:/i.test(product.image)) {
      errors.push('产品图暂只支持本地图片路径');
    }
  }
  if (data.qr && !data.qrGenerated && !assetExists(data.qr)) errors.push(`qr 图片不存在: ${data.qr}`);
  if (data.qr && /^https?:/i.test(data.qr)) errors.push('qr 暂只支持本地图片路径或 qrData，不支持远程 URL');
  if (data.logo && /^https?:/i.test(data.logo)) errors.push('logo 暂只支持本地图片路径');
  if (data.photo && /^https?:/i.test(data.photo)) errors.push('photo 暂只支持本地图片路径');

  if (!data.logo && !data.brand) warnings.push('logo 与 brand 都为空，左上角品牌位会留空');
  if (data.title.length > 0) {
    const count = Array.from(data.title.replace(/\s/g, '')).length;
    const rule = TEMPLATES[data.template];
    if (rule && count > rule.titleWarn) {
      warnings.push(`标题 ${count} 字，超过建议的 ${rule.titleWarn} 字；会自动缩小字号，建议精简`);
    }
  }
  if (data.points.length > 5) warnings.push(`要点 ${data.points.length} 条，建议不超过 5 条，否则可能拥挤`);
  if (data.products.length > 8) warnings.push(`产品 ${data.products.length} 款，建议不超过 8 款，否则可能拥挤`);
  if (data.subtitle.length > 46) warnings.push('副标题较长，建议控制在 46 字以内');
  if (data.ctaNote.length > 26) warnings.push('行动说明较长，建议控制在 26 字以内');
  if (data.qrData.length > 500) warnings.push('二维码内容较长，码点会更密，建议缩短链接');
  warnings.push(...checkContentRisk(data));

  if (!TEMPLATES[data.template]) return { data, errors, warnings };
  for (const key of TEMPLATES[data.template].required) {
    const value = data[key];
    if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
      errors.push(`缺少必填字段: ${key}`);
    }
  }
  if (TEMPLATES[data.template].qrRecommended && !data.hasQr) {
    warnings.push('没有二维码：海报上会缺少扫码入口，确认这是有意为之');
  }
  if (data.template === 'notice' && data.points.some((p) => !p.text.trim())) {
    errors.push('points 里有空条目');
  }
  if (data.template === 'family' && data.products.some((p) => !p.name.trim() || !p.image.trim())) {
    errors.push('products 的每一项都需要 name 和 image');
  }
  if (data.title.trim() === '') errors.push('标题不能为空');

  data.baseHref = pathToFileURL(ROOT + path.sep).href;

  return { data, errors, warnings };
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

function renderWithBrowser({ htmlPath, outPath, width, height, browser, profileDir }) {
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
    '--virtual-time-budget=4000',
    `--screenshot=${outPath}`,
    // The same browser run also returns the post-script DOM, so we can read
    // the layout QA markers written by assets/fit.js without a second launch.
    '--dump-dom',
    pathToFileURL(htmlPath).href,
  ];

  const result = spawnSync(browser, args, {
    timeout: 120000,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });

  if (result.error) throw new Error(`启动浏览器失败: ${result.error.message}`);
  if (result.status !== 0) {
    const detail = (result.stderr || '')
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .slice(-3)
      .join(' | ');
    throw new Error(`浏览器渲染失败，退出码 ${result.status}${detail ? `: ${detail}` : ''}`);
  }
  if (!fs.existsSync(outPath)) throw new Error('浏览器没有生成截图文件');
  return result.stdout || '';
}

function parseDomQa(dom) {
  const htmlTag = /<html\b[^>]*>/i.exec(dom || '');
  if (!htmlTag) return { ran: false, issues: [] };
  const tag = htmlTag[0];
  const match = /\bdata-qa-issues="([^"]*)"/i.exec(tag);
  const issues = match
    ? match[1]
        .split('|')
        .filter(Boolean)
        .map((issue) =>
          issue
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
        )
    : [];
  return {
    ran: /\bdata-qa-ran="1"/i.test(tag),
    issues,
  };
}

function inspectPng(file, noQrCheck) {
  const png = PNG.sync.read(fs.readFileSync(file));
  const info = {
    width: png.width,
    height: png.height,
    qrDecoded: null,
  };
  if (!noQrCheck) {
    try {
      const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
      info.qrDecoded = decoded ? decoded.data : null;
    } catch (error) {
      info.qrError = error.message;
    }
  }
  info.pixel = analyzePng(png);
  return info;
}

// Postflight pixel checks borrowed from duduhaibao's preflight.py (MIT):
// detect blank renders and content that has fallen into the bottom edge.
function analyzePng(png) {
  const width = png.width;
  const height = png.height;
  const data = png.data;

  function addRegion(counts, x0, y0, x1, y1) {
    const step = 2;
    for (let y = y0; y < y1; y += step) {
      for (let x = x0; x < x1; x += step) {
        const i = (y * width + x) * 4;
        const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
  }

  // The bottom corners are the reliable page-background sample: top corners
  // can be covered by a full-width brand band.
  const counts = new Map();
  const patch = Math.min(16, width, height);
  addRegion(counts, 0, height - patch, patch, height);
  addRegion(counts, width - patch, height - patch, width, height);
  let backgroundKey = 0;
  let backgroundCount = -1;
  for (const [key, count] of counts) {
    if (count > backgroundCount) {
      backgroundCount = count;
      backgroundKey = key;
    }
  }
  const background = {
    r: (backgroundKey >> 16) & 0xff,
    g: (backgroundKey >> 8) & 0xff,
    b: backgroundKey & 0xff,
  };

  function isDirty(x, y) {
    const i = (y * width + x) * 4;
    return (
      Math.abs(data[i] - background.r) +
        Math.abs(data[i + 1] - background.g) +
        Math.abs(data[i + 2] - background.b) >
      24
    );
  }

  let total = 0;
  let dirty = 0;
  for (let y = 0; y < height; y += 3) {
    for (let x = 0; x < width; x += 3) {
      total += 1;
      if (isDirty(x, y)) dirty += 1;
    }
  }

  const bottomSafePixels = Math.min(24, height);
  let bottomTotal = 0;
  let bottomDirty = 0;
  for (let y = height - bottomSafePixels; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      bottomTotal += 1;
      if (isDirty(x, y)) bottomDirty += 1;
    }
  }

  return {
    backgroundColor: backgroundKey.toString(16).padStart(6, '0'),
    inkRatio: total ? dirty / total : 0,
    bottomSafePixels,
    bottomDirtyRatio: bottomTotal ? bottomDirty / bottomTotal : 0,
  };
}

function makeDelivery(outDir, manifest) {
  const deliveryDir = path.join(outDir, 'delivery');
  const webDir = path.join(deliveryDir, 'web');
  fs.rmSync(deliveryDir, { recursive: true, force: true });
  fs.mkdirSync(webDir, { recursive: true });

  const files = [];
  for (const [format, entry] of Object.entries(manifest.outputs)) {
    const pngPath = path.join(outDir, entry.file);
    const png = PNG.sync.read(fs.readFileSync(pngPath));
    const jpeg = jpegEncode(
      { data: png.data, width: png.width, height: png.height },
      88
    );
    const name = entry.file.replace(/\.png$/i, '.jpg');
    const jpgPath = path.join(webDir, name);
    fs.writeFileSync(jpgPath, jpeg.data);
    const digest = fileDigest(jpgPath);
    files.push({
      format,
      file: `web/${name}`,
      width: png.width,
      height: png.height,
      label: FORMATS[format] ? FORMATS[format].label : format,
      bytes: digest.bytes,
      sha256: digest.sha256,
      source: entry.file,
    });
  }

  // Delivery-pack idea and manifest fields borrowed from duduhaibao's
  // build --pack (MIT): platform-friendly RGB JPEGs + byte size + sha256.
  manifest.delivery = {
    dir: 'delivery',
    jpegQuality: 88,
    files,
  };
  return deliveryDir;
}

function writeDeliveryReadme(outDir, manifest) {
  const deliveryDir = path.join(outDir, 'delivery');
  const lines = [];
  lines.push('海报交付包');
  lines.push('============');
  lines.push('');
  lines.push(
    `标题: ${String(manifest.title || manifest.id).replace(/\s*\n\s*/g, ' / ')}`
  );
  lines.push(`品牌: ${manifest.brand || '（无）'}`);
  lines.push(`模板 / 主题 / 版式: ${manifest.template} / ${manifest.theme} / ${manifest.variant || 'standard'}`);
  if (manifest.brief) lines.push(`需求卡: 上级目录的 ${manifest.brief}`);
  lines.push(`归档日期 / 版本: ${manifest.posterDate} / v${manifest.version}`);
  lines.push(`生成时间: ${manifest.generatedAt}`);
  lines.push('');
  lines.push('可直接上传的 JPEG（RGB）:');
  for (const file of manifest.delivery.files) {
    lines.push(
      `  - ${file.file}  ${file.width}×${file.height}  ${(file.bytes / 1024).toFixed(1)} KB  ${file.label}`
    );
  }
  lines.push('');
  lines.push('无损原图: 上级目录中的同名 PNG。');
  lines.push('manifest.json: 尺寸、字节数、sha256、二维码校验和质检结果。');
  lines.push('');
  lines.push('二维码:');
  for (const [format, entry] of Object.entries(manifest.outputs)) {
    let status = '未提供 / 未检查';
    if (entry.qrVerified === true) status = '已校验（成图可解码，内容与 qrData 一致）';
    else if (entry.qrDecoded) status = '已解码，但未与源内容比对';
    else if (entry.qrVerified === false) status = '未通过';
    lines.push(`  - ${format}: ${status}`);
  }
  lines.push('');
  lines.push('投放提示:');
  lines.push('  - JPEG 已转为 RGB，适合直接上传；需要二次编辑或印刷请用 PNG。');
  lines.push('  - 当前模板以信息流图片为主；发到 Story 等有 UI 遮挡的平台时，请人工确认底部信息未被盖住。');
  lines.push('  - 若平台有单张体积上限，可再次压缩 JPEG，或缩短二维码内容。');
  lines.push('');
  lines.push('未处理的提示:');
  if (manifest.warnings && manifest.warnings.length) {
    for (const warning of manifest.warnings) lines.push(`  - ${warning}`);
  } else {
    lines.push('  - 无');
  }
  lines.push('');

  fs.writeFileSync(path.join(deliveryDir, 'README.txt'), lines.join('\n'), 'utf8');
  fs.copyFileSync(
    path.join(outDir, 'manifest.json'),
    path.join(deliveryDir, 'manifest.json')
  );
}

function renderOne(file, opts, browser, profileDir) {
  const raw = yaml.load(fs.readFileSync(file, 'utf8'));
  const { data, errors, warnings } = prepare(raw, file, opts);
  if (errors.length) {
    throw new Error(`内容校验失败:\n  - ${errors.join('\n  - ')}`);
  }

  const outDirName = safeName(`${data.posterDate}_${data.id}_v${data.version}`);
  const outDir = path.join(opts.outRoot, outDirName);
  fs.mkdirSync(outDir, { recursive: true });
  fs.copyFileSync(file, path.join(outDir, 'content.yaml'));

  const manifest = {
    schemaVersion: 2,
    id: data.id,
    title: data.title,
    posterDate: data.posterDate,
    version: data.version,
    template: data.template,
    theme: data.theme,
    variant: data.variant,
    brand: data.brand,
    generatedAt: new Date().toISOString(),
    source: path.relative(ROOT, file),
    warnings,
    outputs: {},
  };

  if (data.brief) {
    const briefSource = path.isAbsolute(data.brief) ? data.brief : path.join(ROOT, data.brief);
    const briefName = `brief${path.extname(briefSource) || '.yaml'}`;
    fs.copyFileSync(briefSource, path.join(outDir, briefName));
    manifest.brief = briefName;
  }

  const expectedQr = data.qrGenerated ? data.qrData : null;

  for (const format of data.formats) {
    const fmt = FORMATS[format];
    const templatePath = path.join(ROOT, 'templates', `${data.template}.html`);
    const templateHtml = fs.readFileSync(templatePath, 'utf8');
    const view = { ...data, format, formatLabel: fmt.label };
    const html = Mustache.render(templateHtml, view);
    const htmlPath = path.join(WORK, `${data.id}-${format}.html`);
    fs.writeFileSync(htmlPath, html, 'utf8');

    const outPath = path.join(outDir, `${data.id}-${format}.png`);
    let dom = '';
    try {
      dom = renderWithBrowser({
        htmlPath,
        outPath,
        width: fmt.width,
        height: fmt.height,
        browser,
        profileDir,
      });
    } catch (error) {
      throw new Error(`${format} 渲染失败: ${error.message}\n  临时 HTML: ${htmlPath}`);
    }

    const domQa = parseDomQa(dom);
    const info = inspectPng(outPath, opts.noQrCheck);
    if (info.width !== fmt.width || info.height !== fmt.height) {
      throw new Error(
        `${format} 尺寸不符: 期望 ${fmt.width}×${fmt.height}，实际 ${info.width}×${info.height}`
      );
    }

    if (!opts.noQrCheck) {
      if (expectedQr) {
        if (info.qrDecoded === null) {
          throw new Error(`${format} 二维码解码失败，请检查二维码尺寸与留白`);
        }
        if (info.qrDecoded !== expectedQr) {
          throw new Error(`${format} 二维码内容不一致: 期望 ${expectedQr}，实际 ${info.qrDecoded}`);
        }
      } else if (data.hasQr && info.qrDecoded === null) {
        warnings.push(`${format}: 二维码图片未能自动解码，请人工扫码确认`);
      }
    }

    if (info.pixel.inkRatio < 0.005) {
      throw new Error(
        `${format} 画面几乎空白（墨迹 ${(info.pixel.inkRatio * 100).toFixed(2)}%），渲染可能失败`
      );
    }
    if (info.pixel.bottomDirtyRatio > 0.005) {
      warnings.push(
        `${format}: 底部 ${info.pixel.bottomSafePixels}px 内有内容（${(
          info.pixel.bottomDirtyRatio * 100
        ).toFixed(2)}%），检查是否贴边或被裁切`
      );
    }

    // DOM layout gate. Severe problems fail; cosmetic overflow is a warning.
    const hardQa = [];
    const softQa = [];
    if (!domQa.ran) softQa.push('页面布局检查脚本未执行，未得到 DOM 质检结果');
    for (const issue of domQa.issues) {
      if (issue === 'title-overflow') {
        hardQa.push('标题在最小字号下仍超出允许行数，会被裁切');
      } else if (issue.startsWith('clip:')) {
        hardQa.push(`内容超出画布（会被裁切）：${issue.slice(5)}`);
      } else if (issue.startsWith('overlap:')) {
        hardQa.push(`区块重叠：${issue.slice(8)}`);
      } else if (issue.startsWith('image-failed:')) {
        hardQa.push(`图片加载失败：${issue.slice(13)}`);
      } else if (issue.startsWith('x-overflow:')) {
        softQa.push(`文字超出自身容器：${issue.slice(11)}`);
      } else {
        softQa.push(`布局检查：${issue}`);
      }
    }
    for (const message of softQa) warnings.push(`${format}: ${message}`);
    if (hardQa.length) {
      throw new Error(
        `${format} 布局质检失败:\n  - ${hardQa.join('\n  - ')}\n  临时 HTML: ${htmlPath}`
      );
    }

    const pngDigest = fileDigest(outPath);
    manifest.outputs[format] = {
      file: path.basename(outPath),
      width: info.width,
      height: info.height,
      bytes: pngDigest.bytes,
      sha256: pngDigest.sha256,
      qrDecoded: info.qrDecoded,
      qrVerified: expectedQr ? info.qrDecoded === expectedQr : null,
      qa: {
        dom: { ran: domQa.ran, issues: domQa.issues },
        pixel: {
          inkRatio: Number(info.pixel.inkRatio.toFixed(4)),
          bottomSafePixels: info.pixel.bottomSafePixels,
          bottomDirtyRatio: Number(info.pixel.bottomDirtyRatio.toFixed(4)),
        },
      },
    };

    let qrLabel = '';
    if (opts.noQrCheck) {
      if (data.hasQr) qrLabel = '  [二维码检查已跳过]';
    } else if (expectedQr) {
      qrLabel = '  [二维码已校验]';
    } else if (data.hasQr) {
      qrLabel = info.qrDecoded ? '  [二维码已解码]' : '  [二维码未能解码]';
    }
    console.log(
      `  ✔ ${format.padEnd(12)} ${info.width}×${info.height}  ${path.relative(ROOT, outPath)}${qrLabel}`
    );

    if (!opts.keepHtml) fs.rmSync(htmlPath, { force: true });
  }

  if (!opts.noQrCheck && expectedQr) {
    // All QR checks passed above.
  }

  if (opts.pack) makeDelivery(outDir, manifest);

  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

  if (opts.pack) writeDeliveryReadme(outDir, manifest);

  if (opts.strict && warnings.length) {
    throw new Error(`严格模式：存在警告:\n  - ${warnings.join('\n  - ')}`);
  }

  return { data, outDir, manifest, warnings };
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

  if (opts.all) {
    opts.files = listContent(CONTENT_DIR);
  }
  if (!opts.files.length) {
    console.error('没有指定内容文件。使用 --all 或传入一个 YAML 路径。');
    usage();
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
  const profileDir = fs.mkdtempSync(path.join(WORK, 'chrome-'));
  let failures = 0;

  try {
    for (let i = 0; i < opts.files.length; i += 1) {
      const file = opts.files[i];
      console.log(`\n[${i + 1}/${opts.files.length}] ${path.relative(ROOT, file)}`);
      try {
        if (!fs.existsSync(file)) throw new Error('文件不存在');
        const result = renderOne(file, opts, browser, profileDir);
        if (result.warnings.length) {
          console.log('  提示:');
          for (const warning of result.warnings) console.log(`  - ${warning}`);
        }
        console.log(`  → ${path.relative(ROOT, result.outDir)}`);
        if (result.manifest.delivery) {
          console.log(
            `  交付包: ${path.relative(ROOT, path.join(result.outDir, 'delivery'))}/`
          );
        }
      } catch (error) {
        failures += 1;
        console.error(`  ✘ ${error.message}`);
      }
    }
  } finally {
    try {
      fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 3 });
    } catch {
      // Browser profile cleanup is best-effort.
    }
  }

  if (failures) {
    console.error(`\n完成，但有 ${failures} 个任务失败。`);
    process.exit(1);
  }
  console.log('\n全部完成。');
}

main();
