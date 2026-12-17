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
test('incomplete history with matching total_count is not a clean result',()=>{
 const fs=require('node:fs'),os=require('node:os');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jobs '));
 try{
  const file=path.join(dir,'sample.json');
  function read(s){fs.writeFileSync(file,s);return cli('sample/project','23',file)}
  for(const s of ['null','{','{"jobs":[],"total_count":1}']){
   const p=read(s);assert.equal(p.status,1);assert.doesNotMatch(p.stderr,/TypeError|properties of null|SyntaxError/);
  }
  const job={run_id:23,id:500,run_attempt:2,name:'build',conclusion:'success',started_at:'2026-01-02T00:00:01Z',completed_at:'2026-01-02T00:00:21Z',created_at:'2026-01-02T00:00:00Z'};
  for(const obj of [{total_count:1,jobs:[job]},{total_count:1,jobs:[{...job,run_attempt:1}],run_attempt:2},{total_count:0,jobs:[]}]){
   const p=read(JSON.stringify(obj));assert.equal(p.status,2);assert.match(p.stdout,/Hold this total/);assert.doesNotMatch(p.stdout,/0 repeated intervals|Adjusted sum/);
  }
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
