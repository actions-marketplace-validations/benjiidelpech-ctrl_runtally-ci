'use strict';
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {readRun,audit,publicGet}=require('./audit.cjs');
const {summary}=require('./index.cjs');
const help = `RunTally CI | Check GitHub Actions minutes after a rerun
Identify job intervals counted twice and see the corrected sum.

  node local.cjs --demo                       Replay a bundled CPython run offline
  node local.cjs OWNER/REPO RUN_ID --public   Fetch a public run without credentials
  node local.cjs OWNER/REPO RUN_ID            Use your signed-in GitHub CLI
  node local.cjs OWNER/REPO RUN_ID jobs.json  Read one complete offline job list
  node local.cjs --help                       Show this help

Example
  node local.cjs python/cpython 49668238822 --public

Job durations can overlap. The sum does not establish billing or savings.`;

// Minimal public fields from python/cpython run 49668238822, both attempts.
function demo(){
 const jobs=[
  {
    "id": 152985043608,
    "name": "Unresolved review",
    "run_id": 49668238822,
    "run_attempt": 1,
    "status": "completed",
    "conclusion": "failure",
    "started_at": "2026-12-15T22:54:56Z",
    "completed_at": "2026-12-15T22:55:05Z",
    "created_at": "2026-12-15T22:54:54Z"
  },
  {
    "id": 152985044242,
    "name": "DO-NOT-MERGE",
    "run_id": 49668238822,
    "run_attempt": 1,
    "status": "completed",
    "conclusion": "success",
    "started_at": "2026-12-15T22:54:56Z",
    "completed_at": "2026-12-15T22:55:03Z",
    "created_at": "2026-12-15T22:54:54Z"
  },
  {
    "id": 152985536665,
    "name": "Unresolved review",
    "run_id": 49668238822,
    "run_attempt": 2,
    "status": "completed",
    "conclusion": "success",
    "started_at": "2026-12-15T22:55:42Z",
    "completed_at": "2026-12-15T22:55:49Z",
    "created_at": "2026-12-15T22:55:40Z"
  },
  {
    "id": 152985540609,
    "name": "DO-NOT-MERGE",
    "run_id": 49668238822,
    "run_attempt": 2,
    "status": "completed",
    "conclusion": "success",
    "started_at": "2026-12-15T22:54:56Z",
    "completed_at": "2026-12-15T22:55:03Z",
    "created_at": "2026-12-15T22:55:40Z"
  }
];
 const result=audit('49668238822',jobs);
 const {seconds}=require('./audit.cjs');
 return [
  'RunTally CI | Offline demo using a saved CPython run',
  'Successful job time   '+seconds(result.raw),
  'Counted twice         '+seconds(result.excess),
  'Corrected job time    '+seconds(result.clean),
  'Check repeated intervals before reporting a total. Billing is separate.',
  'Try a public run with node local.cjs OWNER/REPO RUN_ID --public'
 ].join('\n');
}

async function local(argv){
 if(argv.length===1 && ['--help','-h'].includes(argv[0]))return help;
 if(argv.length===1 && argv[0]==='--demo')return demo();
 if(argv.some((x,i)=>x.startsWith('-') && !(i===2 && x==='--public')))
   throw Error('Unexpected option. Try node local.cjs --help');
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
