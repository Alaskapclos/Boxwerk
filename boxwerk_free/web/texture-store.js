// SPDX-License-Identifier: AGPL-3.0-only
// Share only binary print files and their exact local design snapshot.
let opening;
function database(){
 if(!opening)opening=new Promise((resolve,reject)=>{
  const req=indexedDB.open('boxwerk-free.textures',1);
  req.onupgradeneeded=()=>{
   const db=req.result;
   db.createObjectStore('sources',{keyPath:'id'});
   db.createObjectStore('exports',{keyPath:'id'}).createIndex('version','version');
  };
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
 return opening;
}
async function run(store,mode,action){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(store,mode), r=action(tx.objectStore(store));
  tx.oncomplete=()=>resolve(r.result);
  tx.onabort=()=>reject(tx.error);
 });
}
export const source=id=>run('sources','readonly',s=>s.get(id));
export const outputs=version=>run('exports','readonly',s=>s.index('version').getAll(version));
// Private HTTP origins may lack SubtleCrypto and randomUUID. Retain
// cryptographically random references without transmitting any mesh data.
function randomId(){
 return Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function rememberSource(version,name,part,bytes){
 const digest=crypto.subtle?await crypto.subtle.digest('SHA-256',await new Blob([version,part,bytes]).arrayBuffer()):null;
 const id=digest?Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join(''):randomId();
 await run('sources','readwrite',s=>s.put({id,version,name,part,bytes}));
 return id;
}
export function rememberOutput(item,blob){
 const record={id:randomId(),version:item.version,source:item.id,name:item.name,part:item.part,date:Date.now(),blob};
 return run('exports','readwrite',s=>s.add(record));
}
export function resultLink(row){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(row.blob);
 a.className='download';
 a.download=(row.name+'-'+row.part+'-'+row.date+'.stl').replace(/[^\p{L}\p{N} _.-]/gu,'_');
 a.textContent=row.part+' · '+new Date(row.date).toLocaleString('de-DE')+' · STL';
 return a;
}

// Keep winding. Only cyclic permutations count as the same triangle.
export function prepareMesh(input){
 const view=new DataView(input), n=view.getUint32(80,true);
 if(!n||84+50*n!==input.byteLength)throw Error('Ungültige STL');
 const buffer=input.slice(0),out=new DataView(buffer),seen=new Set();
 let count=0;
 for(let i=0;i<n;i++){
  const p=84+i*50;
  const [a,b,c]=[0,1,2].map(j=>[0,1,2].map(k=>view.getFloat32(p+12+j*12+k*4,true)));
  const u=b.map((x,k)=>x-a[k]),v=c.map((x,k)=>x-a[k]);
  const normal=[0,1,2].map(k=>u[(k+1)%3]*v[(k+2)%3]-u[(k+2)%3]*v[(k+1)%3]);
  const length=Math.hypot(...normal);
  if(!Number.isFinite(length))throw Error('Fehlerhafte STL-Koordinaten');
  if(!length)continue;
  const key=[[a,b,c],[b,c,a],[c,a,b]].map(t=>t.join(',')).sort()[0];
  if(seen.has(key))continue;
  seen.add(key);
  const q=84+count++*50;
  new Uint8Array(buffer,q,50).set(new Uint8Array(input,p,50));
  normal.forEach((x,k)=>out.setFloat32(q+4*k,x/length,true));
 }
 if(!count)throw Error('Die STL hat keine nutzbaren Flächen.');
 out.setUint32(80,count,true);
 return buffer.slice(0,84+count*50);
}
