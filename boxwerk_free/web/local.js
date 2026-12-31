// SPDX-License-Identifier: AGPL-3.0-only
let next=0,model,cad;
const pending=new Map();
function reset(message){
 model?.terminate();model=null;
 cad?.terminate();cad=null;
 for(const job of pending.values())job.reject(Error(message));
 pending.clear();
}
export function cancel(){reset('Berechnung abgebrochen.')}
function fail(event){reset(event.message||'Browserberechnung unterbrochen. Bitte erneut versuchen.')}
export function local(action,payload={},signal=null){
 if(!model){
  model=new Worker(new URL('./model-worker.js',import.meta.url));
  model.onerror=fail;
  model.onmessage=({data:{id,value,error}})=>{
   const job=pending.get(id);
   if(!job)return;
   if(error){job.reject(Error(error));return}
   if(!(value instanceof Uint8Array)){job.resolve(value);return}
   cad=new Worker(new URL('./cad-worker.js',import.meta.url),{type:'module'});
   const worker=job.worker=cad;
   worker.onerror=event=>{if(pending.get(id)===job)fail(event)};
   cad.onmessage=({data})=>{
    if(pending.get(id)!==job)return;
    worker.terminate();if(cad===worker)cad=null;
    if(data.error)job.reject(Error(data.error));else job.resolve(data.value);
   };
   cad.postMessage({source:value,align:job.align},[value.buffer]);
  };
 }
 const id=++next;
 const minutes=payload.time_limit==='auto'?(payload.base_style==='gridfinity'?10:2):Number(payload.time_limit)||2;
 const timer=setTimeout(()=>reset('Zeitlimit erreicht. Unter Berechnung eine längere Dauer wählen.'),minutes*60000);
 const abort=()=>{
  const job=pending.get(id);
  if(!job)return;
  pending.delete(id);
  job.worker?.terminate();
  if(job.worker===cad)cad=null;
  job.reject(Error('Berechnung abgebrochen.'));
 };
 return new Promise((resolve,reject)=>{
  // The worker outlives its first request. Keep export flags with each job.
  const align=(payload.closure==="magnets" || payload.ribs || payload.latch_inset>0 || payload.guide || (payload.split_mode && payload.split_mode!=='level') || (payload.lid_style==='open' && payload.open_split_mode && payload.open_split_mode!=='level') || payload.divider_bevel>0 || (payload.resolution??64)!==64 || (payload.radius_mode??'inside')!=='inside') && ['body','lid','pip'].includes(action);
  pending.set(id,{resolve,reject,align:align&&payload.closure==='magnets'?'rails':align});
  if(signal?.aborted){abort();return}
  signal?.addEventListener('abort',abort,{once:true});
  model.postMessage({id,action,payload});
 }).finally(()=>{signal?.removeEventListener('abort',abort);clearTimeout(timer);pending.delete(id)});
}
