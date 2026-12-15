// SPDX-License-Identifier: AGPL-3.0-only
import {source,rememberOutput,resultLink,prepareMesh} from '../../texture-store.js';
const message=document.getElementById('boxwerk-message');
let active=null, original=null, saving=false;
export function checkBoxwerkImport(file){
 if(original && file!==original){
  original=active=null;
  message.textContent='Andere Datei geladen. Die Zuordnung zu Boxwerk wurde aufgehoben.';
 }
}
export async function saveBoxwerkSTL(blob){
 if(!active||!saving||saving!==active)throw Error('Keine passende Boxwerk-Version mehr geöffnet.');
 const row=active;
 await rememberOutput(row,blob);
 if('BroadcastChannel' in window){
  const updates=new BroadcastChannel('boxwerk-free.textures');
  updates.postMessage(row.version);
  updates.close();
 }
 const previous=message.querySelector('a');
 if(previous)URL.revokeObjectURL(previous.href);
 message.textContent='Im Browser bei „'+row.name+'“ gespeichert. ';
 message.append(resultLink({...row,date:Date.now(),blob}));
}
export async function initBoxwerkBridge({load,save,ready}){
 const id=location.hash.slice(1),button=document.getElementById('boxwerk-save');
 if(!/^[a-f0-9]{64}$/.test(id)){message.textContent='Lokaler Modus ohne Entwurfszuordnung. STL oder BumpMesh-Projekt öffnen.';return}
 try{
  document.getElementById('boxwerk-back').onclick=event=>{
   event.preventDefault();
   window.close();
   setTimeout(()=>location.assign('../../'),250);
  };
  const row=await source(id);
  if(!row)throw Error('Entwurf in diesem Browser nicht gefunden.');
  const file=new File([prepareMesh(row.bytes)],row.part+'.stl',{type:'model/stl'});
  original=file;
  await load(file);
  if(original!==file)return;
  active=row;
  message.textContent=row.name+' · '+row.part+' · Gewünschte Außenflächen anklicken. Scharniere, Nut und Passflächen aussparen.';
  button.onclick=async()=>{
   if(!active||saving||!ready())return;
   saving=active;button.disabled=true;
   try{await save()}catch(err){message.textContent=err.message}finally{saving=false}
  };
  setInterval(()=>{button.disabled=!active||!!saving||!ready()},300);
 }catch(err){message.textContent='Übergabe fehlgeschlagen. '+err.message}
}
