// SPDX-License-Identifier: AGPL-3.0-only
// Static renders of Boxwerk Free presets, keyed by name so reordering is safe.
const cards=new Map([
 ["Magnetverschluss · rund 6 × 2 mm", ["0", "Verschlüsse", ""]],
 ["Magnetverschluss · Quader zum Einkleben", ["1", "Verschlüsse", ""]],
 ["Klappriegel · vier Federstege", ["2", "Verschlüsse", ""]],
 ["Fingerfreiraum · 4 mm", ["3", "Verschlüsse", ""]],
 ["Riegelpassung · 0,20 mm je Seite", ["4", "Verschlüsse", ""]],
 ["Riegelfase · 0,2 mm", ["5", "Verschlüsse", ""]],
 ["Lange Riegel · 25 mm", ["6", "Verschlüsse", ""]],
 ["Versenkte Riegel · verstärkte Wand", ["7", "Verschlüsse", ""]],
 ["Doppelriegel · mit Führungsrand", ["8", "Verschlüsse", ""]],
 ["Führungsrand · abgesenkter Deckel", ["9", "Fächer & Deckel", ""]],
 ["Getrennte Radien · 14 außen, 17 innen", ["10", "Boxen", ""]],
 ["Holz · bündiges Scharnier", ["11", "Oberflächen", "grain  Relief Textur   Scharnier"]],
 ["Fächer mit Fase · geschlossener Rand", ["12", "Fächer & Deckel", ""]],
 ["Runde Fächer · Fingermulde", ["13", "Fächer & Deckel", ""]],
 ["Japandi · Fingermulde", ["14", "Oberflächen", "japandi  Relief Textur"]],
 ["Japandi · Deckel mit Lasche", ["15", "Oberflächen", "japandi  Relief Textur"]],
 ["Voronoi", ["16", "Oberflächen", "voronoi  Relief Textur"]],
 ["Japandi", ["17", "Oberflächen", "japandi  Relief Textur"]],
 ["Holzmaserung", ["18", "Oberflächen", "grain  Relief Textur"]],
 ["Waben · profiliert", ["19", "Gitter", "hex3     Gerüst"]],
 ["Diagonalgeflecht", ["20", "Gitter", "weave3     Gerüst"]],
 ["Gyroid · räumlich", ["21", "Gitter", "gyro3     Gerüst"]],
 ["Voronoi · offenes Gitter", ["22", "Gitter", "voronoi     Gerüst"]],
 ["Korbgeflecht · offenes Gitter", ["23", "Gitter", "basket     Gerüst"]],
 ["Asanoha · offenes Gitter", ["24", "Gitter", "asanoha     Gerüst"]],
 ["Fischgrät · offenes Gitter", ["25", "Gitter", "herringbone     Gerüst"]],
 ["Bambusgeflecht · offenes Gitter", ["26", "Gitter", "bamboo     Gerüst"]],
 ["Langlöcher · abgerundet · offenes Gitter", ["27", "Gitter", "slots     Gerüst"]],
 ["Wabenbox", ["28", "Gitter", "Gerüst"]],
 ["Einfache Box", ["29", "Boxen", ""]],
 ["Rugged Box", ["30", "Boxen", ""]],
 ["Griff · innen einklipsen", ["31", "Griffe", ""]],
 ["Griff · außen einklipsen", ["32", "Griffe", ""]],
 ["Griff · verschrauben", ["33", "Griffe", ""]],
 ["Werkzeugkoffer", ["34", "Boxen", ""]],
 ["Sortierbox", ["35", "Fächer & Deckel", ""]],
 ["Schnappscharnier · bündig", ["36", "Scharnier & Dichtung", ""]],
 ["Rugged · enge Fuge", ["37", "Boxen", ""]],
 ["Gesamthöhe · Stift", ["38", "Scharnier & Dichtung", ""]],
 ["Gridfinity · Konusscharnier", ["39", "Gridfinity", "Raster"]],
 ["Gridfinity · Print-in-Place", ["40", "Gridfinity", "Raster  PIP Print-in-Place"]],
 ["Trennwände · halbe Innenhöhe", ["41", "Fächer & Deckel", ""]],
 ["Gridfinity · Trennwände", ["42", "Gridfinity", "Raster"]],
 ["Gridfinity · Magnetfüße", ["43", "Gridfinity", "Raster"]],
 ["Gridfinity · verdeckte Magnete", ["44", "Gridfinity", "Raster"]],
 ["Gridfinity · Stapeldeckel", ["45", "Gridfinity", "Raster"]],
 ["Gridfinity · stapelbar PIP", ["46", "Gridfinity", "Raster  PIP Print-in-Place"]],
 ["Gridfinity · Stiftdeckel", ["47", "Gridfinity", "Raster"]],
 ["Gridfinity", ["48", "Gridfinity", "Raster"]],
 ["Individuell", ["49", "Boxen", ""]],
 ["Abgesenkter Deckel", ["50", "Fächer & Deckel", ""]],
 ["Umlaufende Streifen", ["51", "Oberflächen", "bands  Relief Textur"]],
 ["TPU-Dichtung · Print-in-Place", ["52", "Scharnier & Dichtung", "PIP Print-in-Place"]],
 ["Print-in-Place · umlaufender Rand", ["53", "Scharnier & Dichtung", "PIP Print-in-Place"]],
 ["Print-in-Place", ["54", "Scharnier & Dichtung", "PIP Print-in-Place"]]
]);
const $=id=>document.getElementById(id);
const normal=s=>s.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss');
export function setupGallery(){
 const grid=$('templates'),search=$('templateSearch'),category=$('templateCategory');
 const entries=[...grid.children].filter(b=>!b.hidden).map(button=>{
  const name=button.textContent;
  const [file,group,keywords='']=cards.get(name)||[null,'Weitere'];
  if(file){
   const image=document.createElement('img');
   image.alt='';image.loading='lazy';image.width=420;image.height=264;
   const url='/static/gallery/'+file+'.webp';
   let retries=0;
   image.onerror=()=>{
    if(retries>=2){image.remove();return}
    // Stagger retries if the local preview drops simultaneous connections.
    setTimeout(()=>{image.src=url},(++retries)*250+Number(file)*9);
   };
   image.src=url;
   const caption=document.createElement('span');caption.textContent=name;
   button.replaceChildren(image,caption);
  }
  return {button,name,group,terms:normal([name,group,keywords].join(' '))};
 });
 const featured=['Einfache Box','Sortierbox','Werkzeugkoffer','Gridfinity','Abgesenkter Deckel','Asanoha · offenes Gitter','Holzmaserung','Print-in-Place'];
 const rank=e=>featured.includes(e.name)?featured.indexOf(e.name):featured.length;
 entries.sort((a,b)=>rank(a)-rank(b));
 for(const e of entries)grid.append(e.button);
 for(const group of [...new Set(entries.map(e=>e.group))].sort((a,b)=>a.localeCompare(b,'de')))
  category.add(new Option(group,group));
 function filter(){
  const words=normal(search.value.trim()).split(/\s+/);
  $('galleryError').hidden=true;
  let count=0;
  for(const entry of entries){
   entry.button.hidden=!!(category.value&&entry.group!==category.value)||!words.every(w=>entry.terms.includes(w));
   if(!entry.button.hidden)count++;
  }
  $('templateCount').textContent=count?count+' von '+entries.length+' Vorlagen':'Keine Treffer. Versuche einen anderen Suchbegriff oder wähle alle Kategorien.';
  $('clearTemplates').hidden=!search.value&&!category.value;
  $('library').scrollTop=0;
 }
 const shortcut=$('patternGallery'),browse=$('browseTemplates');
 const syncAvailability=()=>{shortcut.disabled=browse.disabled};
 new MutationObserver(syncAvailability).observe(browse,{attributes:true,attributeFilter:['disabled']});
 syncAvailability();
 shortcut.onclick=()=>{
  browse.click();
  if(!$('library').open)return;
  search.value='';
  category.value=document.querySelector('[name="finish"]').value==='lattice'?'Gitter':'Oberflächen';
  filter();
  category.focus();
 };
 search.oninput=category.onchange=filter;
 $('clearTemplates').onclick=()=>{search.value=category.value='';filter();search.focus()};
 filter();
}
