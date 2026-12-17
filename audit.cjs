'use strict';
// A single completed GitHub Actions workflow run, including every attempt.
const sum = (list, value) => list.reduce((n, item) => n + value(item), 0);
function seconds(n) {
  return [Math.floor(n/3600), Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':');
}
function validId(id) { return /^[1-9]\d{0,15}$/.test(String(id)) && Number.isSafeInteger(Number(id)); }
function repository(s) { return typeof s === 'string' && /^[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+$/i.test(s) && !/\/\.{1,2}$/.test(s); }
const stamp = x => typeof x==='string' && /(?:Z|[+-]\d\d:\d\d)$/.test(x) ? Date.parse(x)/1000 : NaN;

function audit(runId, jobs,expected=null) {
  if (!validId(runId) || !Array.isArray(jobs)) throw Error('Expected a run id and its jobs.');
  const ids=new Set(), rows=[], repeats=[], originals=new Map(), buckets=new Map(), byName=new Map();
  let missing=0, ambiguous=0, excluded=0, noClock=0;
  for (const j of jobs) {
    if (!j || !validId(j.id) || ids.has(String(j.id)) || (j.run_id!=null && String(j.run_id)!==String(runId)))
      throw Error('Mismatched or repeated job ID. Export a single run again.');
    ids.add(String(j.id));
    if (j.conclusion==='skipped') continue;
    if (j.status && j.status!=='completed') throw Error('Run still in progress. Retry after completion.');
    const start=stamp(j.started_at), end=stamp(j.completed_at), created=stamp(j.created_at);
    if (!Number.isInteger(start)||!Number.isInteger(end)||end<start||!j.conclusion||!j.name||!Number.isInteger(j.run_attempt)||j.run_attempt<1) {missing++;continue;}
    const r={id:String(j.id), name:String(j.name), attempt:j.run_attempt, result:j.conclusion, start,end,
             created:Number.isFinite(created)?created:null, duration:end-start,solo:0};
    rows.push(r);
    const key=JSON.stringify([r.attempt,r.name,r.start,r.end]);
    if(r.result==='success') buckets.set(key,(buckets.get(key)||0)+1);
  }
  rows.sort((a,b)=>a.attempt-b.attempt||a.start-b.start||a.end-b.end);
  const attempts = new Map();
  for (const r of rows) {
    const sig=JSON.stringify([r.name,r.start,r.end]);
    const old=originals.get(sig);
    const stale=r.created!==null && r.end<r.created;
    if(r.result==='success') {
      const first=byName.get(r.name);
      const repeated=first!=null && first<r.attempt;
      if(first==null) byName.set(r.name,r.attempt);
      const unique=buckets.get(JSON.stringify([r.attempt,r.name,r.start,r.end]))===1;
      if(repeated) {
        const same=old && old.attempt<r.attempt;
        if(same && old.unique && unique && stale && r.duration>0 && old.plausible) {
          r.copyOf=old.id;
        } else if(same || stale) { ambiguous++;r.uncertain=true; }
        repeats.push(r);
      }
      if(!old) originals.set(sig,{id:r.id,attempt:r.attempt,unique,plausible:!stale});
    }
    if(r.copyOf) continue;
    if(stale||r.uncertain) {excluded++;continue;}
    if(r.created==null) noClock++;
    if(!attempts.has(r.attempt)) attempts.set(r.attempt,[]);
    attempts.get(r.attempt).push(r);
  }
  // Sweep intervals per attempt. A second counts only while exactly one job runs.
  let covered=0;
  for(const jobs of attempts.values()){
    const points=[];
    for(const r of jobs) if(r.duration) points.push([r.start,1,r],[r.end,0,r]);
    points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const active=new Set();let last=0;
    for(const [t,add,r] of points){
      if(active.size>0) covered+=t-last;
      if(active.size===1) active.values().next().value.solo+=t-last;
      if(add) active.add(r); else active.delete(r);
      last=t;
    }
  }
  const ok=rows.filter(r=>r.result==='success'),copies=repeats.filter(r=>r.copyOf);
  const raw=sum(ok,x=>x.duration), excess=sum(copies,x=>x.duration);
  const solo=rows.filter(r=>r.solo>0).sort((a,b)=>b.solo-a.solo||b.duration-a.duration);
  const numbered=new Set(jobs.map(j=>j.run_attempt).filter(n=>Number.isSafeInteger(n)&&n>0));
  const attemptsSeen=[...numbered].sort((a,b)=>a-b);
  const gap=attemptsSeen.findIndex((v,i)=>v!==i+1);
  const incomplete=gap>=0||jobs.some(j=>!Number.isSafeInteger(j.run_attempt)||j.run_attempt<1);
  const reasons=[];
  if(!jobs.length)reasons.push('No job records returned.');
  if(incomplete)reasons.push(gap>=0?'No job evidence for attempt '+(gap+1)+'.':'Attempt number unavailable.');
  if(expected!==null&&(!Number.isSafeInteger(expected)||expected<1||attemptsSeen.at(-1)!==expected))
    reasons.push('The run and job list disagree on the last attempt.');
  if(missing||excluded||noClock||ambiguous)reasons.push('Timing evidence is missing or ambiguous.');
  if(!ok.length)reasons.push('No measurable successful job.');
  if(new Set(jobs.map(j=>j.head_sha).filter(Boolean)).size>1)reasons.push('More than one commit in this run.');
  if(jobs.some(j=>j.conclusion!=='skipped'&&stamp(j.created_at)>stamp(j.started_at)&&stamp(j.created_at)<=stamp(j.completed_at)))reasons.push('A job starts before its creation and ends after it.');
  const decision=reasons.length?'unknown':copies.length?'adjust':'keep';
  return {decision,reasons,attemptsSeen,runId:String(runId),seen:jobs.length,success:ok.length,raw,excess,clean:raw-excess,covered,missing,
    excluded,noClock,ambiguous,repeat:repeats.length,distinct:repeats.length-copies.length-ambiguous,copies,solo};
}
async function pages(get,path,key,limit=10000){
  const all=[];let total;
  for(let page=1;page<=Math.ceil(limit/100)+1;page++){
    const obj=await get(path+(path.includes('?')?'&':'?')+'per_page=100&page='+page);
    if(!obj||!Array.isArray(obj[key])||!Number.isInteger(obj.total_count)||obj.total_count<0) throw Error('Invalid GitHub page.');
    if(total!==undefined && total!==obj.total_count) throw Error('Results changed while paging. Retry.');
    total=obj.total_count;
    if(total>limit) throw Error('Result limit exceeded. Narrow the selection.');
    all.push(...obj[key]);
    if(all.length===total)return all;
    if(!obj[key].length||all.length>total)break;
  }
  throw Error('Incomplete GitHub data. Retry.');
}
async function readRun(get,repo,id){
  if(!repository(repo)||!validId(id)) throw Error('Invalid repository or workflow run ID.');
  const path='/repos/'+repo+'/actions/runs/'+id;
  const meta=await get(path);
  if(!meta||String(meta.id)!==String(id)||meta.status!=='completed'||!Number.isSafeInteger(meta.run_attempt)||meta.run_attempt<1)
    throw Error('Wait for a completed run with an attempt number.');
  const jobs=await pages(get,path+'/jobs?filter=all','jobs');
  return audit(id,jobs,meta.run_attempt);
}
// Explicit opt-in. This transport never sends a GitHub access token.
async function publicGet(endpoint){
  if(!endpoint.startsWith('/repos/')) throw Error('Expected GitHub repository endpoint.');
  const result=await fetch('https://api.github.com'+endpoint,{redirect:'error',signal:AbortSignal.timeout(35000),
    headers:{Accept:'application/vnd.github+json','User-Agent':'RunTally-CI'}});
  if(!result.ok)throw Error('Public API returned '+result.status+'. Check the public repository, run ID and anonymous API limits.');
  return result.json();
}
module.exports={publicGet,audit,seconds,readRun,pages,repository,validId};
