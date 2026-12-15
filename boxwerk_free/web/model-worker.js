// SPDX-License-Identifier: AGPL-3.0-only
importScripts('./runtime/pyodide.js');
async function start(){
 const indexURL=new URL('./runtime/',location.href).href;
 const [py,archive]=await Promise.all([loadPyodide({indexURL}),fetch('./runtime/model.zip')]);
 if(!archive.ok)throw Error('Das Modellpaket fehlt.');
 py.unpackArchive(await archive.arrayBuffer(),'zip');
 py.runPython('from boxwerk_free.browser import dispatch');
 return py.globals.get('dispatch');
}
let ready;
onmessage=async({data:{id,action,payload}})=>{
 try{
  const dispatch=await (ready??=start());
  const result=dispatch(action,JSON.stringify(payload));
  if(result.startsWith('{')){
   const value=JSON.parse(result);
   postMessage({id,value,error:value.error});
  }else{
   const value=new TextEncoder().encode(result);
   postMessage({id,value},[value.buffer]);
  }
 }catch(e){console.error(e);postMessage({id,error:e.message.slice(-400)})}
};
