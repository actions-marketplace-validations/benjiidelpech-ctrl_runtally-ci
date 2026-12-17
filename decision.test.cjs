'use strict'
const {audit,readRun}=require('./audit.cjs'),{summary,main}=require('./index.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const repo='sample/repo',id='101'
const base={id:1,run_id:101,name:'lint',status:'completed',conclusion:'success',run_attempt:1,head_sha:'a',created_at:'2026-01-01T10:00:00Z',started_at:'2026-01-01T10:00:01Z',completed_at:'2026-01-01T10:00:08Z'}
const copy={...base,id:2,run_attempt:2,created_at:'2026-01-01T10:00:40Z'}
const fresh={...copy,started_at:'2026-01-01T10:00:41Z',completed_at:'2026-01-01T10:00:48Z'}
let n=0
function check(j,d,expected=null){
 const a=audit(id,j,expected);assert.equal(a.decision,d);n++
 if(d==='unknown')assert.doesNotMatch(summary(a,repo),/0 repeated intervals|\d+:\d+:\d+/)
 return a
}
assert.equal(check([base,copy],'adjust').clean,7)
assert.equal(check([base,fresh],'keep').clean,14)
check([copy],'unknown');check([],'unknown');check([base],'unknown',2)
check([base,{...copy,run_attempt:3}],'unknown')
check([base,{...copy,created_at:null}],'unknown')
check([base,{...copy,created_at:base.created_at}],'unknown')
check([base,{...copy,id:3},copy],'unknown')
check([base,{...copy,head_sha:'b'}],'unknown')
check([base,{...copy,completed_at:null}],'unknown')
check([base,{...copy,created_at:base.completed_at}],'unknown')
check([{...base,conclusion:'skipped'}],'unknown')
check([{...base,conclusion:'failure'}],'unknown')
assert.equal(check([copy,base],'adjust').clean,7)
assert.equal(check([base,copy,{...copy,id:3,run_attempt:3}],'adjust').excess,14)
assert.throws(()=>audit(id,[base,base]));assert.throws(()=>audit(id,[{...base,run_id:42}]))
async function run(){
 const m={id:101,status:'completed',run_attempt:2}
 await assert.rejects(readRun(async path=>path.includes('/jobs')?{jobs:[],total_count:1}:m,repo,id))
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rt-test-'))
 try{
  for(const jobs of [[copy],[base,copy],[base,fresh]]){
   const sum=path.join(dir,'summary'),out=path.join(dir,'output')
   fs.writeFileSync(sum,'');fs.writeFileSync(out,'')
   await main({GITHUB_REPOSITORY:repo,INPUT_TOKEN:'test',GITHUB_API_URL:'https://api.github.com','INPUT_RUN-ID':id,GITHUB_STEP_SUMMARY:sum,GITHUB_OUTPUT:out},async url=>Response.json(url.includes('/jobs')?{total_count:jobs.length,jobs}:m))
   const result=fs.readFileSync(out,'utf8')
   if(jobs.length===1)assert.equal(result,'decision=unknown\n')
   else assert.ok(result.includes('corrected-seconds='+(jobs[1]===copy?'7':'14')+'\n'))
  }
 }finally{fs.rmSync(dir,{recursive:true})}
 console.log('PASS',n,'decision cases, 3 rejected inputs and 3 mocked Action runs')
}
run().catch(e=>{console.error(e);process.exitCode=1})
