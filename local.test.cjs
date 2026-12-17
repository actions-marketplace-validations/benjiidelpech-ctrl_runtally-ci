'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const path = require('node:path');
function cli(...args) {
  return spawnSync(process.execPath, [path.join(__dirname, 'local.cjs'), ...args], {
    encoding: 'utf8', env: {PATH: ''}, timeout: 5000
  });
}
test('local help and short alias succeed', () => {
  const full = cli('--help');
  assert.equal(full.status, 0);
  assert.match(full.stdout, /--demo/);
  assert.equal(cli('-h').stdout, full.stdout);
});
test('offline demo corrects the saved run with no GitHub CLI or credentials', () => {
  const output = cli('--demo');
  assert.equal(output.status, 0, output.stderr);
  assert.match(output.stdout, /00:00:21[\s\S]*00:00:07[\s\S]*00:00:14/);
  assert.equal(output.stderr, '');
});
test('unexpected options do not print a stack trace', () => {
  for (const flag of ['--demo', '--help', '--invalid']) {
    const output = cli(flag, 'extra');
    assert.equal(output.status, 1);
    assert.match(output.stderr, /--help/);
    assert.doesNotMatch(output.stderr, /at Object\./);
  }
});
