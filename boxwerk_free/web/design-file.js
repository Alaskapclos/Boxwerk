// SPDX-License-Identifier: AGPL-3.0-only
export const maxFileBytes=65536;
export function projectInfo(name=document.getElementById('project').value.trim()||'Boxwerk-Free'){
 const bedX=Number(document.getElementById('bedX').value),bedY=Number(document.getElementById('bedY').value);
 if(![bedX,bedY].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Bitte im Druckbereich gültige Druckbettmaße in ganzen Millimetern angeben.');
 return {name,bedX,bedY};
}
export function designFile(design,project){return {format:'boxwerk-free',version:1,design:structuredClone(design),...(project?{project:structuredClone(project)}:{})}}
export function parseText(text){return JSON.parse(text.replace(/^\uFEFF/,''))}
