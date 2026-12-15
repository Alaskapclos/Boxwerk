// SPDX-License-Identifier: AGPL-3.0-only
import {alignEdges} from './edges.js';
import createOpenSCAD from './runtime/openscad.js';

// Match the native binary STL filter without duplicating the mesh in Python.
function clean(raw){
 const v=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
 const n=v.getUint32(80,true);
 if(raw.length!==84+n*50)throw Error('Unvollständige STL.');
 let count=0;
 const xyz=new Float64Array(12);
 for(let i=0;i<n;i++){
  const p=84+50*i;
  for(let j=0;j<12;j++){
   xyz[j]=v.getFloat32(p+4*j,true);
   if(!Number.isFinite(xyz[j]))throw Error('Ungültige STL-Koordinaten.');
  }
  const a=xyz[6]-xyz[3],b=xyz[7]-xyz[4],c=xyz[8]-xyz[5];
  const x=xyz[9]-xyz[3],y=xyz[10]-xyz[4],z=xyz[11]-xyz[5];
  if(b*z===c*y && c*x===a*z && a*y===b*x)continue;
  if(i!==count)raw.copyWithin(84+50*count,p,p+50);
  count++;
 }
 if(!count)throw Error('Das Modell enthält keine Flächen.');
 v.setUint32(80,count,true);
 return raw.slice(0,84+50*count).buffer;
}

self.onmessage=async({data})=>{
 const errors=[];
 try{
  const scad=await createOpenSCAD({noInitialRun:true,noExitRuntime:true,printErr:line=>{
   if(/ERROR:|Ignoring unknown|undefined operation/.test(line))errors.push(line);
  }});

  scad.FS.writeFile('/box.scad',data.source);
  const code=scad.callMain(['--backend=Manifold','--export-format','binstl','-o','/box.stl','/box.scad']);
  if(code||errors.length)throw Error(errors[0]||'OpenSCAD konnte das Modell nicht erstellen.');
  const raw=clean(scad.FS.readFile('/box.stl'));
  const value=data.align?alignEdges(raw,data.align==='rails'):raw;
  self.postMessage({value},[value]);
 }catch(e){self.postMessage({error:errors[0]||e.message||'Modellberechnung fehlgeschlagen.'})}
};
