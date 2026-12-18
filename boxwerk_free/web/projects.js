// SPDX-License-Identifier: AGPL-3.0-only
// Revision metadata and print files commit in the same transaction.
import {designFile,projectInfo} from './design-file.js';
import {zip} from './print.js';
const $=id=>document.getElementById(id);
const oldKey='boxwerk-free.projects.v1';
let opening;
function database(){
 if(!opening)opening=new Promise((resolve,reject)=>{
  const req=indexedDB.open('boxwerk-free.projects',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('versions');
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
 return opening;
}
const conflict='Die Ablage wurde inzwischen geändert. Bitte neu öffnen oder unter einem anderen Namen speichern.';
async function local(action,item={},archive=null){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('versions','readwrite'),s=tx.objectStore('versions');
  let result,error,migrated;
  tx.onabort=()=>reject(error||tx.error||Error('Speicher nicht verfügbar.'));
  tx.oncomplete=()=>{
   if(migrated)try{if(localStorage.getItem(oldKey)===migrated)localStorage.removeItem(oldKey)}catch{}
   resolve(result);
  };
  if(action==='file'){s.get(item.date).onsuccess=e=>result=e.target.result;return}
  s.get('index').onsuccess=e=>{
   try{
    let rows=e.target.result;
    if(!rows){
     migrated=localStorage.getItem(oldKey);
     rows=JSON.parse(migrated||'[]');
     const counts=new Map();
     for(const row of rows){
      row.number=(counts.get(row.name)||0)+1;counts.set(row.name,row.number);
      row.bytes=0;
     }
     s.put(rows,'index');
    }
    if(action==='list'){result=rows;return}
    if(action==='save'){
     const last=rows.filter(r=>r.name===item.name).at(-1);
     if((last?.date??0)!==item.expected)throw Error(conflict);
     const date=rows.reduce((t,r)=>Math.max(t,r.date+1),Date.now());
     result={date,name:item.name,design:item.design,project:item.project,plan:item.plan,number:(last?.number||0)+1,bytes:archive?.size||0};
     rows.push(result);
     if(archive)s.add(archive,date);
    }else{
     const i=rows.findIndex(r=>r.date===item.date&&r.name===item.name);
     if(i<0||!!rows[i].trash!==!!item.trash)throw Error(conflict);
     if(action==='delete'&&rows[i].trash){s.delete(item.date);rows.splice(i,1)}
     else if(action==='toggle')rows[i].trash=!rows[i].trash;
     else throw Error(conflict);
    }
    s.put(rows,'index');
   }catch(e){error=e;tx.abort()}
  };
 });
}
function download(blob,name){
 if(!blob)throw Error('Diese Datei ist nicht mehr verfügbar.');
 const link=document.createElement('a');link.download=name;link.href=URL.createObjectURL(blob);
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
export function setupProjects({button,open,current,saved,allowLocal=()=>true}){
 let store=local,rows=[],trash=false,pending=false,serial=0;
 const note=t=>$('libraryNote').textContent=t;
 const safe=fn=>async()=>{
  if(pending)return;
  pending=true;$('keep').disabled=true;
  try{await fn()}catch(e){note(e.name==='QuotaExceededError'?'Speicher voll. Entwurf als Datei sichern.':e.message)}
  finally{pending=false;$('keep').disabled=!current()||trash}
 };
 function paint(){
  $('saved').replaceChildren();
  $('bin').textContent=trash?'Zurück zu Projekten':'Papierkorb ('+rows.filter(r=>r.trash).length+')';
  $('keep').disabled=trash||pending||!current();
  const total=rows.reduce((n,r)=>n+(r.bytes||0),new Blob([JSON.stringify(rows)]).size);
  $('usage').textContent=rows.length+' Versionen inklusive Papierkorb · '+(total/1048576).toLocaleString('de-DE',{maximumFractionDigits:2})+' MiB Projektdateien';
  for(const row of [...rows].reverse()){
   if(!!row.trash!==trash)continue;
   const title=row.name+' · Version '+row.number;
   const base=row.name.replace(/[^\p{L}\p{N} _.-]/gu,'_')+'-V'+row.number;
   const entry=button('saved',title+' · '+new Date(row.date).toLocaleString('de-DE'),safe(()=>open(row.name,designFile(row.design,row.project),row.date)));
   entry.disabled=trash;
   if(row.plan){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
    svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox',[0,0,row.plan.w,row.plan.h].join(' '));
    for(const [x,y,width,height] of row.plan.cells){
     const rect=document.createElementNS(ns,'rect');
     for(const [k,v] of Object.entries({x,y:row.plan.h-y-height,width,height}))rect.setAttribute(k,v);
     svg.append(rect);
    }
    entry.prepend(svg);
   }
   const actions=document.createElement('div');actions.className='versionActions';$('saved').append(actions);
   const add=(text,fn)=>{const b=document.createElement('button');b.textContent=text;b.onclick=safe(fn);actions.append(b)};
   add('JSON',()=>download(new Blob([JSON.stringify(designFile(row.design,row.project),null,2)]),base+'.json'));
   if(row.bytes)add('Druck-ZIP',async()=>download(await store('file',row),base+'.zip'));
   add(trash?'Wiederherstellen':'In den Papierkorb',async()=>{
    await store('toggle',row);await refresh();note(trash?'Version wiederhergestellt.':'Version im Papierkorb.');
   });
   if(trash)add('Endgültig löschen',async()=>{
    if(!confirm(title+' und die zugehörige Druck-ZIP endgültig löschen?'))return;
    await store('delete',row);await refresh();note('Version gelöscht.');
   });
  }
  if(!$('saved').children.length)$('saved').textContent=trash?'Papierkorb leer.':'Noch keine gespeicherten Versionen.';
 }
 async function refresh(){
  const id=++serial;
  $('usage').textContent='Ablage wird geladen …';
  $('saved').replaceChildren();$('keep').disabled=true;
  let list;
  try{list=await store('list')}catch(e){
   if(id===serial){rows=[];$('usage').textContent='Ablage nicht verfügbar.'}
   throw e;
  }
  if(id===serial){rows=list;paint()}
 }
 function switchView(gallery){
  if(!gallery&&!allowLocal())return;
  if(!gallery)refresh().catch(e=>note(e.message));
  $('showTemplates').setAttribute('aria-pressed',String(gallery));
  $('showProjects').setAttribute('aria-pressed',String(!gallery));
  $('galleryPanel').hidden=$('galleryFilters').hidden=!gallery;
  $('projectsPanel').hidden=gallery;
  $('galleryError').hidden=true;
  $('library').scrollTop=0;
  if(gallery)$('templateSearch').focus({preventScroll:true});
 }
 $('showTemplates').onclick=()=>switchView(true);
 $('showProjects').onclick=()=>switchView(false);
 $('projects').onclick=()=>openLibrary(false);
 $('browseTemplates').onclick=()=>openLibrary(true);
 function openLibrary(gallery){
  if(pending||(!gallery&&!allowLocal()))return;
  $('title').value=$('project').value;trash=false;
  note('Ein neuer Name speichert eine Kopie. Nach der Berechnung werden die Druckdateien mitgesichert.');
  $('library').showModal();switchView(gallery);
 };
 $('close').onclick=()=>$('library').close();
 $('bin').onclick=safe(async()=>{trash=!trash;await refresh();note(trash?'Nur hier ist endgültiges Löschen möglich.':'')});
 $('keep').onclick=safe(async()=>{
  const name=$('title').value.trim(),state=current();
  if(!name||!state)throw Error('Bitte gültigen Entwurf und Namen angeben.');
  const {design,files,plan,labels}=state,expected=rows.filter(r=>r.name===name).at(-1)?.date||0;
  const project=projectInfo(name);
  let archive=null;
  if(files){
   const entries={'Entwurf.json':JSON.stringify(designFile(design,project),null,2),'Druckhinweise.txt':$('report').textContent};
   for(const [id,bytes] of Object.entries(files))entries[labels[id].name+'.stl']=bytes;
   archive=zip(entries);
  }
  const row=await store('save',{name,design,project,plan:store===local?plan:null,expected},archive);
  saved(row);await refresh();note('Version '+row.number+(archive?' mit Druckdateien':' als Entwurf')+' gespeichert.');
 });
}
