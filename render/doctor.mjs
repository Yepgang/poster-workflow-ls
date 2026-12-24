#!/usr/bin/env node
/** Environment and repository health check. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findBrowser } from './browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const checks = [];
function check(label, ok, detail) {
  checks.push({ label, ok, detail });
}

const nodeMajor = Number(process.versions.node.split('.')[0]);
check('Node.js 18+', nodeMajor >= 18, process.version);

try {
  const browser = findBrowser();
  check('Chrome / Edge / Chromium', true, browser);
} catch (error) {
  check('Chrome / Edge / Chromium', false, error.message);
}

const vendorFiles = [
  'mustache.min.js',
  'js-yaml.min.js',
  'qrcode.js',
  'jsQR.js',
  'pngjs.js',
  'jpeg-js-encoder.js',
];
for (const name of vendorFiles) {
  check(
    `vendor/${name}`,
    fs.existsSync(path.join(ROOT, 'render', 'vendor', name)),
    '离线依赖'
  );
}

const fonts = [
  'noto-sans-sc-400-cn.woff2',
  'noto-sans-sc-400-latin.woff2',
  'noto-sans-sc-500-cn.woff2',
  'noto-sans-sc-500-latin.woff2',
  'noto-sans-sc-700-cn.woff2',
  'noto-sans-sc-700-latin.woff2',
  'noto-sans-sc-900-cn.woff2',
  'noto-sans-sc-900-latin.woff2',
  'noto-serif-sc-600-cn.woff2',
  'noto-serif-sc-600-latin.woff2',
  'noto-serif-sc-700-cn.woff2',
  'noto-serif-sc-700-latin.woff2',
  'zcool-kuaile-400-cn.woff2',
  'zcool-kuaile-400-latin.woff2',
];
const missingFonts = fonts.filter((font) => !fs.existsSync(path.join(ROOT, 'assets', 'fonts', font)));
check('字体文件', missingFonts.length === 0, missingFonts.length ? `缺少 ${missingFonts.length} 个` : `${fonts.length} 个已就绪`);

const templates = ['event', 'notice', 'statement', 'family'];
const missingTemplates = templates.filter(
  (name) =>
    !fs.existsSync(path.join(ROOT, 'templates', `${name}.html`)) ||
    !fs.existsSync(path.join(ROOT, 'templates', `${name}.css`))
);
check('模板', missingTemplates.length === 0, missingTemplates.length ? `缺少 ${missingTemplates.join(', ')}` : templates.join(' / '));

const refTemplates = ['reference-board.html', 'reference-board.css'];
const missingRefTemplates = refTemplates.filter(
  (name) => !fs.existsSync(path.join(ROOT, 'templates', name))
);
check('参考板模板', missingRefTemplates.length === 0, missingRefTemplates.length ? `缺少 ${missingRefTemplates.join(', ')}` : refTemplates.join(' / '));

const contentFiles = [];
function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.ya?ml$/i.test(entry.name)) contentFiles.push(full);
  }
}
walk(path.join(ROOT, 'content'));
check('内容文件', contentFiles.length > 0, `${contentFiles.length} 个`);

const outDir = path.join(ROOT, 'out');
try {
  fs.mkdirSync(outDir, { recursive: true });
  check('输出目录', true, 'out/ 可写');
} catch (error) {
  check('输出目录', false, error.message);
}

const width = Math.max(...checks.map((item) => item.label.length), 8);
for (const item of checks) {
  console.log(`${item.ok ? 'OK  ' : 'FAIL'}  ${item.label.padEnd(width)}  ${item.detail}`);
}
const failed = checks.filter((item) => !item.ok).length;
if (failed) {
  console.error(`\n${failed} 项检查失败。`);
  process.exit(1);
}
console.log('\n环境检查通过。下一步：node render/render.mjs --all --strict --pack');
console.log('也可以直接运行：node render/quickstart.mjs');
