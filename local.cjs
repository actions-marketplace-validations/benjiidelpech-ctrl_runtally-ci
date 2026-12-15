'use strict';
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {readRun,audit,publicGet}=require('./audit.cjs');
const {summary}=require('./index.cjs');
async function local(argv){
 const [repo,id,file]=argv;
 if(!repo||!id||argv.length>3||!require('./audit.cjs').repository(repo))throw Error('Usage: node local.cjs OWNER/REPO RUN_ID [jobs.json | --public]');
 let a;
 if(file==='--public'){a=await readRun(publicGet,repo,id);}
 else if(file){
   const data=JSON.parse(fs.readFileSync(file,'utf8'));
   if(!Array.isArray(data.jobs)||data.total_count!==data.jobs.length)throw Error('Expected one complete GitHub job list with total_count.');
   a=audit(id,data.jobs);
 } else {
   const get=async endpoint=>JSON.parse(execFileSync('gh',['api','--hostname','github.com',endpoint],{timeout:40000,maxBuffer:32*1024*1024,encoding:'utf8'}));
   a=await readRun(get,repo,id);
 }
 return summary(a,repo);
}
if(require.main===module)local(process.argv.slice(2)).then(s=>console.log(s)).catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports=local;
