// SPDX-License-Identifier: AGPL-3.0-only
// Match the native align_edges step for a sloping part after float32 export.
// Split only an exactly collinear edge with two existing reverse neighbours.
export function alignEdges(buffer,chains=false){
 const view=new DataView(buffer), borders=new Map();
 const edge=(a,b)=>a.join(',')+';'+b.join(',');
 for(let pos=84;pos<buffer.byteLength;pos+=50){
  const points=Array.from({length:3},(_,i)=>[0,4,8].map(k=>view.getFloat32(pos+12+12*i+k,true)));
  for(let i=0;i<3;i++){
   const a=points[i],b=points[(i+1)%3],c=points[(i+2)%3];
   if(!borders.delete(edge(b,a)))borders.set(edge(a,b),{a,b,c,pos});
  }
 }
 if(!borders.size||borders.size>512)return buffer;
 const splits=new Map();
 for(const {a,b,c,pos} of borders.values()){
  if(splits.has(pos))continue;
  if(chains){
   const axes=[0,1,2].filter(i=>a[i]!==b[i]);
   if(axes.length===1){
    const k=axes[0],points=new Map();
    for(const pair of borders.values())for(const q of [pair.a,pair.b])
     if(q[k]>Math.min(a[k],b[k])&&q[k]<Math.max(a[k],b[k])&&q.every((x,i)=>i===k||x===a[i]))points.set(q[k],q);
    const cuts=[...points.values()].sort((x,y)=>(x[k]-y[k])*Math.sign(b[k]-a[k]));
    if(cuts.length){splits.set(pos,{a,b,c,cuts});continue}
   }
  }
  for(const {a:p,b:q} of borders.values()){
   if(p.some((x,i)=>x!==b[i])||!borders.has(edge(q,a)))continue;
   const u=b.map((x,i)=>x-a[i]),v=q.map((x,i)=>x-a[i]);
   const k=u.map(Math.abs).indexOf(Math.max(...u.map(Math.abs)));
   if(!(v[k]/u[k]>0&&v[k]/u[k]<1)||u.some((x,i)=>x*v[k]!==v[i]*u[k]))continue;
   splits.set(pos,{a,b,c,cuts:[q]});break;
  }
 }
 if(!splits.size)return buffer;
 const out=new Uint8Array(buffer.byteLength+50*[...splits.values()].reduce((n,s)=>n+s.cuts.length,0));
 out.set(new Uint8Array(buffer));
 const data=new DataView(out.buffer);
 let end=buffer.byteLength;
 for(const [pos,{a,b,c,cuts}] of splits){
  for(const [index,q] of cuts.entries()){
  out.copyWithin(end,pos,pos+50);
  if(!index)[...a,...q,...c].forEach((x,i)=>data.setFloat32(pos+12+4*i,x,true));
  [...q,...(cuts[index+1]??b),...c].forEach((x,i)=>data.setFloat32(end+12+4*i,x,true));
  end+=50;
  }
 }
 data.setUint32(80,(end-84)/50,true);
 return out.buffer;
}
