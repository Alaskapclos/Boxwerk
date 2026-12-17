// SPDX-License-Identifier: AGPL-3.0-only
// Schematics use validated dimensions from the current layout. Only numeric
// measurements and fixed labels enter the markup, never project text.
const green='#357d70', pale='#c7e1d8', accent='#cf652e', white='#f4f8f5';
const fmt=n=>n.toLocaleString('de-DE',{maximumFractionDigits:3});
const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
const box=(x,y,w,h,c=green,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const path=(d,c=green)=>`<path d="${d}" fill="${c}"/>`;
const line=(d,c=accent,w=1.6)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const span=(x,y,w)=>line(`M${x} ${y}h${w}m0 -4v8m${-w} 0v-8`);
const rise=(x,y,h)=>line(`M${x} ${y}v${h}m-4 0h8m0 ${-h}h-8`);
function diagram(form,name,title,svg,rows){
 const field=form.elements.namedItem(name);
 if(!field||field.disabled)return;
 let fig=document.getElementById('guide-'+name);
 if(!fig){
  fig=document.createElement('figure');fig.id='guide-'+name;fig.className='measureGuide';
  const row=field.closest('.settingRow');
  (row.closest('.fields')||row).after(fig);
 }
 fig.hidden=false;
 fig.title='Vereinfachte Darstellung, nicht maßstäblich';
 fig.innerHTML=`<svg viewBox="0 0 136 90" aria-hidden="true">${svg}</svg><figcaption><strong>${title}</strong>${rows.map(row=>`<span>${row}</span>`).join('')}</figcaption>`;
}
export function drawGuides(data,form){
 const {design:d,size:s,grid:g,hinge:h,rim:r,pip}=data;
 const show=(...args)=>diagram(form,...args);
 const t=limit(s.wall*2.8,4,18),f=limit(s.floor*2.6,4,18),b=limit(d.edge_bevel*2.5,0,16);
 for(const guide of form.querySelectorAll('.measureGuide'))guide.hidden=true;
 const edge=70-limit(110*s.height/s.shell_width,24,60);
 if(!g)show('width','Querschnitt',
  path(`M12 ${edge}h${t}V${70-f}H${122-t}V${edge}h${t}V${70-b}l${-b} ${b}H${12+b}L12 ${70-b}Z`)+
  span(12+t,edge-5,110-2*t)+span(12,79,110)+rise(68,70-f,f),
  [`Innenbreite ${fmt(s.width)} mm`,`Außenbreite ${fmt(s.shell_width)} mm`,`Boden ${fmt(s.floor)} mm`]);
 if(!g){
  const outer=limit(s.outer_corner*3.2,0,61),inside=limit(s.corner*3.2,0,61-t);
  show('radius_mode','Ecke von oben',
   path(`M17 80V${9+outer}Q17 9 ${17+outer} 9H119V${9+t}H${17+t+inside}Q${17+t} ${9+t} ${17+t} ${9+t+inside}V80Z`)+
   line(`M17 ${9+outer}Q17 9 ${17+outer} 9`)+line(`M${17+t} ${9+t+inside}Q${17+t} ${9+t} ${17+t+inside} ${9+t}`,accent),
   [`Innenradius ${fmt(s.corner)} mm`,`Außenradius ${fmt(s.outer_corner)} mm`]);
 }
 if(g){
  const a=Math.min(110/d.grid_x,68/d.grid_y);
  let cells='';
  for(let i=0;i<d.grid_x;i++)for(let j=0;j<d.grid_y;j++)cells+=box(68-a*d.grid_x/2+i*a+1,45-a*d.grid_y/2+j*a+1,a-2,a-2,i+j?green:accent,Math.min(a/6,5));
  show('grid_x','Raster von oben',cells,[`${d.grid_x} × ${d.grid_y} Felder`,`${fmt(g.grid_outer_x)} × ${fmt(g.grid_outer_y)} mm`,'Ein Feld hat 42 mm Rastermaß.']);
  if(g.magnet_count){
   const cover=limit(g.grid_cover*12,0,21),depth=limit(g.grid_hole_depth*10,6,35),w=limit(g.grid_hole_d*10,10,95);
   show('grid_magnets','Magnettasche',box(10,12,116,59)+box(68-w/2,71-cover-depth,w,depth,white)+box(70-w/2,73-cover-depth,w-4,depth-4,accent)+span(68-w/2,80,w),
    [`Ø ${fmt(g.grid_hole_d)} mm`,`${fmt(g.grid_hole_depth)} mm tief`,cover?`${fmt(g.grid_cover)} mm Boden`:'Von unten offen']);
  }
 }
 if(d.partition_mode!=='off'){
  const height=56*s.divider_height/s.height,w=limit(d.divider*6,4,36),l=68-w/2,y=72-height,v=Math.min(height,d.divider_bevel*4,18);
  show('divider_mode','Trennwand im Schnitt',box(9,72,118,7,green)+box(9,16,7,56)+box(120,16,7,56)+
   path(`M${l-v} 72l${v} ${-v}V${y}h${w}V${72-v}l${v} ${v}Z`,accent)+rise(100,y,height)+span(l,y-6,w),
   [`${fmt(s.divider_height)} mm hoch`,`${fmt(d.divider)} mm stark`,`${fmt(s.height-s.divider_height)} mm bis zum Rand`]);
 }
 if(h?.metal_count){
  const n=h.metal_count,each=h.count/n;
  const length=118*data.pin_length/s.shell_width;
  const step=n>1?(118-length)/(n-1):0;
  let sketch=box(5,14,126,60,pale,6)+line('M5 44H131',white);
  for(let i=0;i<n;i++){
   const x=n===1?68-length/2:9+step*i;
   for(let j=0;j<each;j++)sketch+=box(x+j*length/each,29,length/each*.91,30,j%2?green:'#77ae9c',1);
   sketch+=line('M'+x+' 44h'+length,accent,2);
  }
  show('hinge_style','Metall · gerade Achse',sketch,[
   n+' × '+fmt(data.pin_length)+' mm', 'Bohrung Ø '+fmt(data.pin_bore)+' mm',each+' Rollen je Scharnier']);
 }else if(h||pip){
  const count=h?.count??pip.pip_count,gap=h?.axial_gap??pip.pip_gap;
  const n=Math.min(count,9),pitch=118/n,space=limit(gap*7,.8,pitch*.45),height=limit(d.hinge_diameter*5,12,40);
  let rolls='';
  for(let i=0;i<n;i++){
   const x=9+i*pitch+space/2;
   rolls+=box(x,i%2?43:11,pitch-space,32,i%2?green:pale)+box(x,43-height/2,pitch-space,height,i%2?green:'#82b79b',3);
  }
  show('hinge_style',count>n?'Rollenausschnitt':'Scharnier von hinten',rolls+line('M4 43H132')+span(9+pitch-space/2,81,space),
    [`${count} Rollen insgesamt`,`Ø ${fmt(d.hinge_diameter)} mm`,`${fmt(gap)} mm Lücke`]);
 }
 if(d.ribs&&!g){
  const w=limit(d.rib_width*2.6,5,28),z=d.rib_depth*5,step=limit(d.rib_spacing*1.6,32,49);
  let ribs=box(4,54,128,14);
  const size=Math.min(d.rib_foot,d.rib_width/2,d.rib_depth);
  const a=d.rib_transition==='straight'?0:Math.min(size*5,z,(step-w)/2);
  for(const x of [68-step,68,68+step]){
   ribs+=box(x-w/2,54-z,w,z,green);
   if(a)for(const side of [-1,1]){
    const edge=x+side*w/2;
    const curve=d.rib_transition==='round'?`a${a} ${a} 0 0 ${side<0?1:0} ${side*a} ${a}`:`l${side*a} ${a}`;
    ribs+=path(`M${edge} 54v${-a}${curve}Z`);
   }
  }
  show('ribs','Rippen von oben',ribs+span(68-w/2,48-z,w)+rise(68+w/2+4,54-z,z)+span(68-step,77,step),
   [`${fmt(d.rib_width)} mm breit`,`${fmt(d.rib_depth)} mm tief`,`Abstand ca. ${fmt(d.rib_spacing)} mm`,...(a?[`${d.rib_transition==='round'?'Radius':'Fase'} bis ${fmt(size)} mm`]:[])]);
 }
 if(s.grip){
  const grip=s.grip,k=110/(2*grip.grip_outer),w=k*grip.grip_width,spanX=k*grip.grip_span,y=limit(d.handle_reach*k,18,48);
  show('handle','Griff von vorne',line(`M${68-w/2} 18v${y}h${w}v${-y}`,green,limit(grip.grip_section*k,4,12))+
   dot(68-spanX/2,18,5,accent)+dot(68+spanX/2,18,5,accent)+span(68-spanX/2,7,spanX)+span(68-w/2,80,w),
   [`Lagerabstand ${fmt(grip.grip_span)} mm`,`Griffbreite ${fmt(grip.grip_width)} mm`]);
 }
 if(r){
  const z=limit(r.rim_profile_height*10,12,42),gap=limit(d.rim_clearance*40,2,15),lip=d.rim_hold*24;
  const shape=box(31,7,74,16)+path(`M46 22h18v${z-10}l${lip} 5 -${lip} 5H46Z`,accent)+
   path(`M${64+gap} 28H99V82H46V${25+z}H${64+gap}l${lip} -8 -${lip} -6Z`,green);
  show('rim_hold',d.rim_construction==='recessed'?'Zunge am Deckel':'Zunge am Unterteil',
   `<g transform="translate(68 45) scale(${d.rim_inverted?1:-1} ${d.rim_construction==='recessed'?1:-1}) translate(-68 -45)">${shape}</g>`,
   [`Profil ${fmt(r.rim_profile_height)} mm hoch`,`Spiel ${fmt(d.rim_clearance)} mm`,'Mehr Spiel erleichtert das Öffnen.']);
 }
 for(const [key,part] of [['finger',s.pocket],['tab',s.tab]])if(part){
  const finger=key==='finger',width=finger?part.pocket_width:part.tab_width;
  const w=104*d[key+'_fraction'],y=limit((finger?part.pocket_start:part.tab_z)*50/(s.rear_lid??d.lid_height),0,47);
  show(key+'_fraction',finger?'Mulde von vorne':'Lasche von vorne',
   box(7,11,122,68,pale,8)+box(16,17,104,55,green,3)+box(68-w/2,16+y,w,limit((finger?d.finger_height:d.tab_gauge)*2,4,56-y),finger?white:accent,3)+span(68-w/2,84,w),
   [`${fmt(width)} mm breit`,`${fmt(d[key+'_fraction']*100)} % der geraden Front`]);
 }
}
