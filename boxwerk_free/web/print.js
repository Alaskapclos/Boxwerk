// SPDX-License-Identifier: AGPL-3.0-only
import {designFile,projectInfo} from './design-file.js';
const encoder=new TextEncoder();
const labels={seal:'TPU-Dichtung',pip:'Print-in-Place',body:'Unterteil',lid:'Deckel',latch:'Riegel',handle:'Griff',handle_mounts:'Griffprobe'};
const $=id=>document.getElementById(id);
const table=Uint32Array.from({length:256},(_,n)=>{
 for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
 return n;
});
// Uncompressed ZIP32. Each entry contains the exact bytes already previewed.
export function zip(entries){
 // ZIP stores local time with two-second precision.
 const now=new Date();
 const time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
 const date=((Math.min(2107,Math.max(1980,now.getFullYear()))-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
 const content=[],directory=[];
 let offset=0,length=0;
 for(const [name,raw] of Object.entries(entries)){
  const bytes=typeof raw==='string'?encoder.encode(raw):new Uint8Array(raw);
  const filename=encoder.encode(name);
  let crc=-1;
  for(const b of bytes)crc=(crc>>>8)^table[(crc^b)&255];
  const head=new DataView(new ArrayBuffer(30)),central=new DataView(new ArrayBuffer(46));
  head.setUint32(0,0x04034b50,true);head.setUint16(4,20,true);head.setUint16(6,2048,true);
  head.setUint16(10,time,true);head.setUint16(12,date,true);head.setUint32(14,~crc,true);
  head.setUint32(18,bytes.length,true);head.setUint32(22,bytes.length,true);head.setUint16(26,filename.length,true);
  central.setUint32(0,0x02014b50,true);central.setUint16(4,20,true);
  new Uint8Array(central.buffer,6,26).set(new Uint8Array(head.buffer,4));
  central.setUint32(42,offset,true);
  content.push(head,filename,bytes);directory.push(central,filename);
  offset+=30+filename.length+bytes.length;length+=46+filename.length;
 }
 const end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,directory.length/2,true);end.setUint16(10,directory.length/2,true);
 end.setUint32(12,length,true);end.setUint32(16,offset,true);
 return new Blob([...content,...directory,end],{type:'application/zip'});
}
export function dimensions(bytes){
 const view=new DataView(bytes),min=[Infinity,Infinity,Infinity],max=min.map(n=>-n);
 for(let i=96;i<bytes.byteLength;i+=50)for(let j=0;j<9;j++){
  const v=view.getFloat32(i+j*4,true),a=j%3;
  min[a]=Math.min(min[a],v);max[a]=Math.max(max[a],v);
 }
 return max.map((v,i)=>v-min[i]);
}
export function gripNotes(d,g){
 if(!g)return [];
 const mm=x=>x.toLocaleString('de-DE',{maximumFractionDigits:2})+' mm';
 const lines=['Griffbreite ohne Pins '+mm(g.grip_width)+' · Lagerabstand '+mm(g.grip_span)+' · Lagerbreite '+mm(g.grip_mount)+'.',
  (d.carry_position==='inside'?'Arme zwischen den Lagern':'Arme außen')+' · Bohrung Ø '+mm(g.grip_bore)+' · Seitenspiel je Seite '+mm(g.grip_gap)+'.'];
 if(d.carry_attachment==='snap'){
  lines.push('Pins nach '+(d.carry_position==='inside'?'außen':'innen')+' · Ø '+mm(g.grip_pin_d)+' · Länge '+mm(g.grip_pin_length)+' · Eingriff '+mm(g.grip_pin_length-g.grip_gap)+'. Stützen unter den Pins prüfen.');
 }else{
  lines.push('Zwei Schraubachsen mit Sicherungsmuttern vorsehen. Klemmlänge je Seite '+mm(g.grip_mount+g.grip_gap+g.grip_arm)+' zuzüglich Scheiben und Mutter. Gelenk beweglich lassen.');
 }
 return lines;
}
export function magnetNotes(d,m){
 if(!m)return [];
 const mm=x=>x.toLocaleString('de-DE',{maximumFractionDigits:3})+' mm';
 const spec=d.magnet_type==='cylinder'?'Ø '+mm(d.cylinder_diameter)+' × '+mm(d.cylinder_height):
  [d.box_length,d.box_depth,d.box_height].map(mm).join(' × ');
 const lines=[m.mag_count+' Magnete · '+spec+' · '+m.mag_centres.length+' je Reihe und Teil · '+(m.mag_rows.length===2?'vorne und hinten':'vorne'),
  'Platzbedarf je Wand innen '+mm(m.mag_inner)+' · außen '+mm(m.mag_outer)+'.'];
 if(m.mag_cover===0)lines.push('Offene Taschen. Magnete nach dem Druck einsetzen und sichern.');
 else if(d.magnet_pause_helper){
  lines.push('Deckschicht '+mm(m.mag_cover)+' bei '+mm((d.height_mode==='total'?d.build_layer:d.magnet_layer_height))+' Schichthöhe.');
  for(const [side,base,lid] of m.mag_rows)
   lines.push((side<0?'Vorne':'Hinten')+' · Unterteil Z '+mm(base-m.mag_cover)+' · Deckel Z '+mm(lid-m.mag_cover));
  lines.push('Pausen vor der ersten Schicht über der Tasche im Slicer setzen. Z-Werte in der Schichtvorschau prüfen.');
 }else lines.push('Geschlossene Taschen. Druckpausen im Slicer erforderlich.');
 lines.push('Polung paarweise prüfen. Alle Magnete müssen vollständig in den Taschen sitzen.');
 return lines;
}
export function preparePrint(files,data,probe=false){
 const sizes=Object.entries(files).map(([id,bytes])=>[id,dimensions(bytes)]);
 const d=data.design;
 function refresh(){
  if($('zip').disabled)return;
  const x=Number($('bedX').value),y=Number($('bedY').value);
  const lines=[(files.pip?'Druckpaar':'Einzelteile')+' in Drucklage · Bettprüfung ohne Rand und Stützen'];
  const name=($('project').value.trim().replace(/[^\p{L}\p{N}_ -]/gu,'_')||'Boxwerk-Free')+(probe?'-Probe':'');
  if(probe)lines.unshift('PASSUNGSPROBE · '+data.size.width+' × '+data.size.depth+' mm innen. Beide Hälften gemeinsam verwenden.');
  if($('material').value.trim())lines.push('Drucknotiz · '+$('material').value+' · Düse '+$('nozzle').value+' mm · Schicht '+$('layer').value+' mm. Im Slicer prüfen.');
  const entries={};
  for(const [i,[id,v]] of sizes.entries()){
   const [w,h]=v,fit=w<=x+.0001&&h<=y+.0001?'passt':w<=y+.0001&&h<=x+.0001?'um 90° drehen':'Bettgröße prüfen';
   lines.push(labels[id]+' · '+v.map(n=>n.toLocaleString('de-DE',{maximumFractionDigits:2})).join(' × ')+' mm · '+fit);
   const file=name+'-'+labels[id]+'.stl';
   $('downloads').children[i].download=file;entries[file]=files[id];
  }
  if(data.size?.pocket){
   const p=data.size.pocket;
   const mm=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
   const anchor=d.finger_anchor==='roof'?'ab Ende der Dachfase':'ab Öffnungsrand';
   const angle=Math.atan2(p.pocket_ramp,d.finger_depth)*180/Math.PI;
   lines.push('Fingermulde · '+mm(d.finger_margin)+' mm '+anchor+' · '+mm(p.pocket_width)+' mm breit · '+mm(d.finger_height)+' mm hoch · '+mm(d.finger_depth)+' mm tief');
   lines.push('Restwand '+mm(p.pocket_skin)+' mm · wirksamer Winkel '+mm(angle)+'° · Fase '+mm(d.finger_bevel)+' mm');
   if(angle<44.99)lines.push('Überhang der Fingermulde im Slicer auf Stützbedarf prüfen.');
  }
  if(data.size?.tab){
   lines.push('Öffnungslasche · '+data.size.tab.tab_width.toLocaleString('de-DE',{maximumFractionDigits:2})+' mm breit · '+d.tab_reach.toLocaleString('de-DE')+' mm Ausladung');
   if(d.tab_angle<45)lines.push('Überhang der Öffnungslasche im Slicer auf Stützbedarf prüfen.');
  }
  if(files.seal){
   lines.push('TPU-Dichtung separat flach drucken. Nach dem Abkühlen ohne Zug in die Nut des Unterteils legen. Deckel vorsichtig schließen und Sitz rundum prüfen. Keine garantierte Dichtwirkung.');
   lines.push('Sollkompression '+d.seal_squeeze+' % · Nuttiefe '+data.seal.seal_depth.toLocaleString('de-DE')+' mm · Ringbreite '+data.seal.seal_width.toLocaleString('de-DE')+' mm.');
  }
  if(files.pip){
   lines.push('Box und Deckel zusammen flach drucken. Körper nicht neu anordnen. Scharnier frei von Stützen und Brim halten. Nach dem Abkühlen vorsichtig bewegen, bei Widerstand nicht erzwingen.');
   lines.push('Zapfen für Düse '+(d.height_mode==='total'?d.build_nozzle:d.pip_nozzle).toLocaleString('de-DE')+' mm'+(d.closure==='rim'?' · Randfuge '+data.pip.pip_joint.toLocaleString('de-DE')+' mm bei '+(d.height_mode==='total'?d.build_layer:d.pip_layer).toLocaleString('de-DE')+' mm Schichthöhe':''));
   if(Number($('nozzle').value)!==(d.height_mode==='total'?d.build_nozzle:d.pip_nozzle)||(d.closure==='rim'&&Number($('layer').value)!==(d.height_mode==='total'?d.build_layer:d.pip_layer)))lines.push('Drucknotiz weicht von der Scharnierauslegung ab. Vor dem Druck abgleichen.');
  }
  if(data.size?.magnets){
   lines.push(...magnetNotes(d,data.size.magnets));
   if(d.layers_over_magnet&&Number($('layer').value)!==(d.height_mode==='total'?d.build_layer:d.magnet_layer_height))lines.push('Die Schichthöhe der Drucknotiz weicht von der Magnetabdeckung ab.');
  }
  if(data.pin_bore&&!data.hinge?.metal_count)lines.push('Stiftkanal Ø '+data.pin_bore.toLocaleString('de-DE')+' mm inkl. '+d.pin_extra_diameter.toLocaleString('de-DE')+' mm Zuschlag.');
  if(files.body&&data.hinge?.metal_count){
   const n=data.hinge.metal_count;
   const mm=value=>value.toLocaleString("de-DE",{maximumFractionDigits:2})+" mm";
   lines.push(n+' Metallstift'+(n>1?'e':'')+' · Ø '+mm(d.metal_diameter)+' · Länge je '+mm(data.pin_length)+' · Bohrung Ø '+mm(data.pin_bore)+'.');
   if(n===3)lines.push('Mittleren Stift zuerst mit einem zweiten Stab durch ein äußeres Scharnier bis zur Mitte schieben.');
   lines.push('Stifte von außen gerade einschieben. Beidseitig offen, Stifte gegen seitliches Wandern sichern.');
  }else if(files.body&&data.pin_length)lines.push((d.hinge_pin==='filament'?'Filament Ø 1,75 mm':'Metallstab Ø 3 mm')+' · Richtwert '+data.pin_length+' mm. Vor dem Kürzen am Druck prüfen.');
  if(data.grid?.lid_stack&&(files.lid||files.pip))lines.push('Der Deckel liegt auf dem Stapelrand. Die Dachfläche beginnt bei Z '+data.grid.seat_depth.toLocaleString('de-DE')+' mm'+'. Große Brücke im Slicer prüfen und bei Bedarf nur unter dem Dach stützen. Scharnier freihalten.');
  if(data.grid?.magnet_count)lines.push(data.grid.magnet_count+' Magnete Ø '+d.grid_magnet_diameter+' × '+d.grid_magnet_height+' mm. '+$('gridInfo').textContent);
  if(files.latch&&data.size?.latch_web){
   lines.push('Vier Federstege je Riegel · Breite '+data.size.latch_web.toLocaleString('de-DE')+' mm · Düse '+(d.height_mode==='total'?d.build_nozzle:d.latch_nozzle).toLocaleString('de-DE')+' mm. Schlitze im Slicer kontrollieren.');
   if(Number($('nozzle').value)!==(d.height_mode==='total'?d.build_nozzle:d.latch_nozzle))lines.push('Düse der Drucknotiz weicht von der Riegeldüse ab. Vor dem Druck prüfen.');
  }
  if(files.latch&&data.size?.latch_print_height)lines.push('Klappriegel · Länge '+d.latch_length.toLocaleString('de-DE')+' mm · Blattstärke '+d.latch_thickness.toLocaleString('de-DE')+' mm · Druckhöhe mit Achsrolle '+data.size.latch_print_height.toLocaleString('de-DE')+' mm.');
  if(files.latch&&data.size?.scoop_depth)lines.push('Fingerfreiraum am Riegel '+d.extra_finger_clearance.toLocaleString('de-DE')+' mm · Restwand im Deckel '+data.size.scoop_skin.toLocaleString('de-DE')+' mm.');
  if(files.latch&&data.size?.latch_bore)lines.push('Riegelspiel je Seite '+d.latch_tolerance.toLocaleString('de-DE')+' mm · Lagerbohrung Ø '+data.size.latch_bore.toLocaleString('de-DE')+' mm · radiales Spiel '+data.size.latch_radial.toLocaleString('de-DE')+' mm.');
  if(files.latch&&d.latch_chamfer)lines.push('Riegelfase '+d.latch_chamfer.toLocaleString('de-DE')+' mm · Hebel, Unterteil und Deckel zusammen neu berechnen.');
  if(files.latch&&data.size?.latch_pad>0)lines.push('Innenverstärkung hinter den Riegeln beansprucht lokal '+data.size.latch_pad.toLocaleString('de-DE')+' mm der Innentiefe.');
  if(files.latch&&d.latch_amount>1)lines.push(d.latch_amount+' Klappriegel in einer STL · Datei einmal drucken. Vor dem Öffnen alle Riegel lösen.');
  if(files.handle)lines.push(...gripNotes(d,data.size?.grip));
  if(files.latch)lines.push('Stützen an Riegel und Fangnase prüfen.');
  if(files.lid&&d.lid_style==='hinged'&&['snap','cone'].includes(d.hinge_style))lines.push('Zapfen örtlich stützen. Deckel rechtwinklig einklipsen.');
  if(files.lid&&data.pin_length&&d.hinge_pin==='filament')lines.push('Filament von rechts zum linken Anschlag einführen. Zum Herausziehen überstehen lassen.');
  if(files.handle_mounts)lines.push('Griffprobe – der Entwurf enthält die vollständige Box.');
  $('report').textContent=lines.join('\n');
  $('zip').onclick=()=>{
   let project;try{project=projectInfo()}catch(e){$('report').textContent=e.message;return}
   entries[name+'.json']=JSON.stringify(designFile(d,project),null,2);entries['Druckhinweise.txt']=lines.join('\n');
   const a=document.createElement('a');a.href=URL.createObjectURL(zip(entries));a.download=name+'.zip';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
 }
 $('zip').disabled=false;
 for(const id of ['bedX','bedY','project','material','nozzle','layer'])$(id).oninput=refresh;
 refresh();
}
