'use strict';
const fs=require('node:fs');
const {seconds,readRun}=require('./audit.cjs');
function label(s) {
  return String(s).replace(/[\x00-\x1f\x7f]/g,' ').slice(0,100).replace(/[^\p{L}\p{N} .()/-]/gu,x=>'&#'+x.codePointAt(0)+';');
}
function summary(a,repo){
  const href='https://github.com/'+repo+'/actions/runs/'+a.runId;
  const job=id=>'[#'+id+']('+href+'/job/'+id+')';
  if(a.decision==='unknown')return [
    '## RunTally · Hold this total','',a.reasons.join(' '),
    'Observed attempts · '+(a.attemptsSeen.join(', ')||'none')+'.',
    'Check [the run]('+href+') and export all attempts. Leave the correction unknown if evidence is missing.',
    'No corrected total or savings estimate issued.',''
  ].join('\n');
  const verdict=a.decision==='adjust'?'Report '+seconds(a.clean)+' instead of '+seconds(a.raw):'Keep '+seconds(a.raw)+' for the supplied jobs';
  let s=['## RunTally · '+verdict,'','[Run '+a.runId+']('+href+') · Successful job time only. Parallel jobs overlap. Billing is separate.','',
    '**'+a.copies.length+' repeated intervals** across '+a.success+' successful job records. '+a.distinct+' repeated names with different times retained. '+a.ambiguous+' ambiguous records retained.','',
    '| Successful job time | Repeated time | Adjusted sum |','|---:|---:|---:|',
    '| '+seconds(a.raw)+' | '+seconds(a.excess)+' | '+seconds(a.clean)+' |','',
    'Sums include parallel jobs. They do not measure billed time or savings.'];

  if(a.missing+a.excluded+a.noClock) s.push('','**Partial evidence** · '+a.missing+' unusable records, '+a.excluded+' uncertain intervals excluded from solo time, '+a.noClock+' missing creation times.');
  if(a.copies.length){
    s.push('','### Repeat evidence · longest five','','| Job | Earlier | Later | Same duration |','|---|---|---|---:|');
    for(const x of [...a.copies].sort((a,b)=>b.duration-a.duration).slice(0,5))
      s.push('| '+label(x.name)+' | '+job(x.copyOf)+' | '+job(x.id)+' | '+seconds(x.duration)+' |');
  }
  s.push('','### Where to look first','',
    'Solo time counts seconds when just one observed job was running within an attempt. Check dependencies before tuning.');
  if(!a.solo.length)s.push('','No measurable solo time.');
  else {
    s.push('','| Job | Attempt | Solo | Duration |','|---|---:|---:|---:|');
    for(const x of a.solo.slice(0,5))s.push('| '+label(x.name)+' '+job(x.id)+' | '+x.attempt+' | '+seconds(x.solo)+' | '+seconds(x.duration)+' |');
  }
  return s.join('\n')+'\n';
}
async function main(env=process.env, request=fetch){
  const repo=env.GITHUB_REPOSITORY,token=env.INPUT_TOKEN;
  if(!token || env.GITHUB_API_URL!=='https://api.github.com') throw Error('Use GitHub.com and grant actions: read.');
  const get=async path=>{
    const res=await request('https://api.github.com'+path,{redirect:'error',signal:AbortSignal.timeout(25000),
      headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'User-Agent':'RunTally-CI'}});
    if(!res.ok) throw Error('GitHub API status '+res.status+'. Check run ID, API limits and actions: read.');
    return res.json();
  };
  const id=env['INPUT_RUN-ID'];
  const a=await readRun(get,repo,id);
  fs.appendFileSync(env.GITHUB_STEP_SUMMARY,summary(a,repo));
  const output=a.decision==='unknown'?{decision:'unknown'}:{decision:a.decision,'duplicate-count':a.copies.length,'duplicate-seconds':a.excess,'corrected-seconds':a.clean,'solo-seconds':a.solo[0]?.solo||0};
  fs.appendFileSync(env.GITHUB_OUTPUT,Object.entries(output).map(([k,v])=>k+'='+v+'\n').join(''));
  console.log('RunTally checked '+a.seen+' records. Open the job summary.');
}
if(require.main===module)main().catch(e=>{console.error('RunTally: '+String(e.message).replace(/[\r\n]/g,' '));process.exitCode=1;});
module.exports={main,summary};
