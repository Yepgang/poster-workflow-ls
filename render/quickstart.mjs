#!/usr/bin/env node
/** One-command first run: environment check + render all examples with delivery packs. */

import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function run(script, args) {
  const result = spawnSync(process.execPath, [path.join(ROOT, 'render', script), ...args], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  if (result.error) {
    console.error(`启动失败: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log('== 1/2 环境检查 ==');
run('doctor.mjs', []);
console.log('\n== 2/2 渲染全部示例 ==');
run('render.mjs', ['--all', '--strict', '--pack']);
console.log('\nQuickstart 完成。打开 out/ 查看成品；示例说明见 README.md。');
