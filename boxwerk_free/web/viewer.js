// SPDX-License-Identifier: AGPL-3.0-only
import * as THREE from './vendor/three.module.min.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {STLLoader} from './vendor/STLLoader.js';

export function viewer(element,live=false){
 const renderer=new THREE.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0xf5f6f1);element.append(renderer.domElement);
 const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(40,1,.1,3000);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
 scene.add(new THREE.HemisphereLight(0xffffff,0x61745c,3));
 const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(-80,150,100);scene.add(light);
 const root=new THREE.Group();root.rotation.x=-Math.PI/2;scene.add(root);
 const $=id=>document.getElementById(id);
 const palette={seal:0xe97145,body:0x448b7b,lid:0xa5be70,handle:0xe49e52,latch:0xedb152};
 let data,meshes={},part='sketch',direction=[1,1.1,1.35];
 const initial=[0,2.4,1];
 if(live){
  direction=initial;
  controls.maxPolarAngle=Math.PI/2;
 }
 let frameKey;
 function paint(){renderer.render(scene,camera)}
 function reset(){
  for(const m of new Set([...root.children,...Object.values(meshes)])){
   m.geometry.dispose();m.material.dispose();
  }
  root.clear();meshes={};
 }
 function mesh(geo,color){
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.72}));
  root.add(m);return m;
 }
 function fit(){
  const bounds=new THREE.Box3().setFromObject(root,true);
  if(bounds.isEmpty())return;
  const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()),span=size.length();
  if(part!=='sketch'){
   $('extent').textContent=[size.x,size.z,size.y].map(n=>n.toLocaleString('de-DE',{maximumFractionDigits:2})).join(' × ')+' mm';
  }
  camera.far=Math.max(3000,span*25);camera.updateProjectionMatrix();
  controls.target.copy(center);
  const view=new THREE.Vector3(...direction).normalize();
  const right=new THREE.Vector3().crossVectors(camera.up,view).normalize();
  const up=new THREE.Vector3().crossVectors(view,right);
  const extent=v=>Math.abs(v.x)*size.x+Math.abs(v.y)*size.y+Math.abs(v.z)*size.z;
  const distance=extent(view)/2+Math.max(extent(right)/camera.aspect,extent(up))*.54/Math.tan(camera.fov*Math.PI/360);
  camera.position.copy(center).addScaledVector(view,distance*(live?1.12:1));
  controls.update();
 }
 new ResizeObserver(()=>{
  const w=element.clientWidth,h=element.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();fit();if(live)paint();
 }).observe(element);
 if(live){
  controls.enableDamping=false;
  controls.addEventListener('change',paint);
  $('liveHome').onclick=()=>{direction=initial;fit();paint()};
  return {sketch};
 }
 // Retain the chosen viewing angle when a sketch is replaced by the precise mesh.
 controls.addEventListener('end',()=>{
  const offset=camera.position.clone().sub(controls.target);
  if(offset.lengthSq()>0)direction=offset.normalize().toArray();
 });
 renderer.setAnimationLoop(()=>{if(element.clientWidth){controls.update();renderer.render(scene,camera)}});
 for(const [id,dir] of Object.entries({home:direction,top:[0,1,.0001],front:[0,0,1],back:[0,0,-1],side:[1,0,0]})){
  $(id).onclick=()=>{direction=dir;fit()};
 }
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('modelPage').requestFullscreen();
 function sketch(layout,active=-1){
  reset();part='sketch';
  if(!live){$('extent').textContent='';$('tint').value='#'+new THREE.Color(palette.body).getHexString()}
  const {width:w,depth:d,height:h,floor:f}=layout.size,t=layout.size.wall??layout.design.wall;
  // Use the effective radii for the sketch, including a manual override.
  function contour(width,depth,r){
   const points=[],q=(layout.design.resolution||64)/4;
   for(let i=0;i<4;i++){
    const x=(i===0||i===3?1:-1)*(width/2-r),y=(i<2?1:-1)*(depth/2-r);
    for(let k=0;k<=(r?q:0);k++){
     const a=(i+k/q)*Math.PI/2;
     points.push(new THREE.Vector2(x+r*Math.cos(a),y+r*Math.sin(a)));
    }
   }
   return points;
  }
  // Subdivide the sketch along the same Y stations as the STL cutter.
  // Lower the top of each strip, leaving short partitions and the floor intact.
  function slopingSketch(geo,depth,profile){
   const src=geo.attributes.position,vertices=[];
   function half(poly,y,side){
    const out=[];
    poly.forEach((v,i)=>{
     const u=poly[(i+poly.length-1)%poly.length];
     const a=side*(u.y-y),b=side*(v.y-y);
     if(a*b<0)out.push(u.clone().lerp(v,a/(a-b)));
     if(b>=0)out.push(v);
    });
    return out;
   }
   for(let i=0;i<src.count;i+=3){
    const tri=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(src,i+j));
    const lo=Math.min(...tri.map(v=>v.y)),hi=Math.max(...tri.map(v=>v.y));
    for(let k=1;k<profile.length;k++){
     const [a,da]=profile[k-1],[b,db]=profile[k];
     if(b<=lo||a>hi||b<=a)continue;
     const poly=half(half(tri,a,1),b,-1);
     if(poly.length<3)continue;
     const scaled=poly.map(v=>[v.x,v.y,v.z*Math.min(1,(h-da+(da-db)*(v.y-a)/(b-a))/depth)]);
     for(let j=2;j<scaled.length;j++)vertices.push(...scaled[0],...scaled[j-1],...scaled[j]);
    }
   }
   const result=new THREE.BufferGeometry();
   result.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
   result.computeVertexNormals();
   geo.dispose();
   return result;
  }
  function extrude(shape,z,depth,color=palette.body){
   let geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
   const profile=layout.size.slope?.points;
   if(z===f&&profile&&layout.design.lid_style==='open')geo=slopingSketch(geo,depth,profile);
   mesh(geo,color).position.z=z;
  }
  const shell=new THREE.Shape(contour(w+2*t,d+2*t,layout.size.outer_corner));
  const inside=contour(w,d,layout.size.corner);
  extrude(shell,0,f);
  shell.holes.push(new THREE.Path(inside));
  extrude(shell,f,h);
  // Clip the convex interior to each wall rectangle so its ends cannot
  // protrude through the outside of a rounded corner in the sketch.
  for(const [index,[x,y,a,b,dz=layout.size.divider_height]] of layout.walls.entries())if(dz>0){
   let poly=inside;
   for(const [axis,limit,sign] of [['x',x,1],['x',x+a,-1],['y',y,1],['y',y+b,-1]]){
    const clipped=[];
    poly.forEach((v,i)=>{
     const u=poly[(i+poly.length-1)%poly.length];
     const p=sign*(u[axis]-limit),q=sign*(v[axis]-limit);
     if(p*q<0)clipped.push(u.clone().lerp(v,p/(p-q)));
     if(q>=0)clipped.push(v);
    });
    poly=clipped;
   }
   if(poly.length>=3)extrude(new THREE.Shape(poly),f,dz,index===active?0xe49e52:0x96b87c);
  }
  const key=[w,d,h,f,t].join('/');
  if(!live||key!==frameKey)fit();
  frameKey=key;
  if(live)paint();
 }
 function load(files,layout){
  reset();data=layout;
  for(const [id,bytes] of Object.entries(files)){
   meshes[id]=mesh(new STLLoader().parse(bytes),palette[id]||palette.body);
  }
  $('angle').value=layout.pip?180:0;$('explode').checked=false;
 }
 function pose(){
  const {design:d,size:s,closed_hinge}=data;
  const back=s.depth/2+(s.wall??d.wall),top=s.floor+s.height,rib=d.ribs&&!data.grid?d.rib_depth:0;
  const gap=s.joint??s.slope?.gap??data.pip?.pip_joint??(d.lid_style==='hinged'?(d.closure==='rim'?d.rim_joint_gap:.6):0);
  const cone=d.hinge_style==='cone',pin=d.hinge_style==='pin',adjust=cone||pin&&(d.hinge_pin==='metal'||d.hinge_mount!=='legacy');
  const r=adjust?(data.hinge?.roller_diameter??d.hinge_diameter)/2:0;
  const offset=cone?-r:adjust?(data.hinge?.outset??closed_hinge?.outset??(d.hinge_mount==='offset'?d.hinge_outset:0))-r:
   (!pin||d.hinge_pin==='filament'?Math.max(.6,rib/(d.lid_ribs?1:2)+.35):rib+6);
  const axis=new THREE.Vector3(0,back+(data.seal&&d.hinge_style==='snap'?data.seal.seal_snap_axis:data.pip?.pip_axis??offset),top+gap/2+r);
  const theta=d.lid_style==='hinged'?Number($('angle').value):0;
  $('degrees').textContent=theta+'°';
  const separation=$('explode').checked?Math.max(20,s.depth*.35):0;
  const x=new THREE.Vector3(1,0,0);
  for(const [id,m] of Object.entries(meshes)){
   m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
   m.material.transparent=false;m.material.opacity=1;m.material.depthWrite=true;
   if(part!=='all')continue;
   if(id==='seal'){
    m.position.z=top-data.seal.seal_depth+separation/2;
    if(!theta&&!separation)m.scale.z=data.seal.seal_pressed/d.seal_height;
   }
   if(id==='lid'){
    const a=-theta*Math.PI/180;
    m.rotation.x=Math.PI+a;
    m.position.set(0,0,top+gap+(s.roof??d.lid_thickness)+(d.lid_style==='flat'?0:s.slope?.rear_lid??data.pip?.pip_lid_height??s.rear_lid??d.lid_height));
    m.position.sub(axis).applyAxisAngle(x,a).add(axis);m.position.z+=separation;
    if($('transparent').checked){m.material.transparent=true;m.material.opacity=.33;m.material.depthWrite=false}
   }
   if(id==='handle'){m.rotation.x=-Math.PI/2;m.position.set(0,-back-rib-9.5-(s.grip?.grip_section??6)/2-separation,top-(s.slope?.drop??0)-8)}
   if(id==='latch'){
    m.rotation.x=-Math.PI/2;m.scale.z=-1;
    m.position.set(0,-back-rib-3.5+(s.latch_face??4.7)+(d.latch_inset||0)-separation/2,top-(s.slope?.drop??0)-9);
   }
  }
 }
 function select(id){
  part=id;$('tint').value='#'+new THREE.Color(palette[id]||palette.body).getHexString();root.clear();
  for(const [key,m] of Object.entries(meshes))if(id==='all'?key!=='pip':id===key)root.add(m);
  pose();fit();
 }
 for(const id of ['angle','transparent','explode'])$(id).oninput=()=>{if(part==='all'){pose();if(id==='explode')fit();else if(id==='angle')$('extent').textContent=''}};
 $('angle').onchange=()=>{if(part==='all')fit()};
 $('tint').oninput=()=>{
  const key=part==='all'||part==='sketch'?'body':part;
  palette[key]=Number.parseInt($('tint').value.slice(1),16);
  if(part==='sketch')root.children.slice(0,5).forEach(m=>m.material.color.set(palette.body));
  else meshes[key]?.material.color.set(palette[key]);
 };
 $('cut').onchange=()=>{renderer.clippingPlanes=$('cut').checked?[new THREE.Plane(new THREE.Vector3(-1,0,0),0)]:[]};
 return {sketch,load,select};
}
