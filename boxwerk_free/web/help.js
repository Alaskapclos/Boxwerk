// SPDX-License-Identifier: AGPL-3.0-only
const de=n=>n.toLocaleString('de-DE',{maximumFractionDigits:3});
export function guidance(form){
 const get=k=>form.elements.namedItem(k);
 const hints={
  measure_from:'Innenmaß bestimmt den nutzbaren Platz. Beim Außenmaß zählen vorstehende Griffe und Scharniere nicht mit.',
  width:'Miss den breitesten Gegenstand und plane Platz zum Herausnehmen ein.',
  depth:'Die Tiefe verläuft von der Vorderseite bis zur Rückwand am Scharnier.',
  height:'Die Innenhöhe beginnt auf dem Boxboden. Die Bodenstärke kommt dazu.',
  height_mode:'Einzelmaße geben Unterteil und Deckel getrennt vor. Die Gesamthöhe berücksichtigt die eingestellte Schichthöhe.',
  wall:'Die Wand trägt Verschlüsse und Scharniere. Bei einem Innenmaß wächst die Box nach außen.',
  floor:'Ein dickerer Boden erhöht die Außenhöhe und lässt mehr Platz für die untere Fase.',
  edge_bevel:'Die Schräge nimmt Material an der Außenkante weg. Wand, Boden und gegebenenfalls Deckeldach begrenzen ihre Größe.',
  lid_style:'Für eine offene Sortierschale wähle die Variante ohne Deckel. Am Klappdeckel kannst du ein Scharnier einstellen.',
  partition_mode:'Mit gleichmäßigen Fächern beginnst du im Raster. Im Fachplan kannst du die Aufteilung bearbeiten.',
  divider_mode:'Volle Höhe folgt dem Unterteil. Prozentwerte passen sich bei Höhenänderungen an, Millimeter bleiben fest.',
  divider_bevel:'Die Fase verstärkt den Fuß der Trennwand und nimmt am Boden etwas Platz im Fach ein.',
  divider_radius:'Größere Radien runden die Innenecken der Fächer ab. Das kleinste Fach begrenzt den Radius.',
  hinge_style:'Beim Stiftscharnier schiebst du die Achse nach dem Druck ein. Print-in-Place druckt beide Hälften zusammen.',
  metal_count:'Die Automatik nutzt die gerade Rückwand. Ein Scharnier sitzt mittig, zwei außen, das dritte in der Mitte.',
  metal_diameter:'Durchmesser des geraden Metallstifts. Für die fertige Bohrung kommt das Spiel einmal hinzu.',
  metal_length:'Die gesamte Scharnierbreite entspricht der Stiftlänge. Zu lange Stifte werden nicht automatisch gekürzt.',
  metal_clearance:'Bei 3 mm Stiftdurchmesser und 0,3 mm Spiel entsteht eine Bohrung mit 3,3 mm Nenndurchmesser.',
  hinge_diameter:'Der Außendurchmesser muss neben dem Stiftkanal noch Material für die Rollenwand lassen.',
  hinge_end_bevel:'Die Fase erleichtert das Einführen des Stifts. Bei zu großen Fasen wird das Rollenende zu dünn.',
  open_split_mode:'Die Box bleibt hinten hoch. Wähle die Absenkung vorne in Millimetern oder über den Winkel der Schräge.',
  split_mode:'Mit einer abgesenkten Vorderkante kommst du leichter an den Inhalt. Der Deckel reicht vorne entsprechend weiter herunter.',
  closure:'Der Schnapprand hält über die Passung am Rand. Magnete brauchen passende Taschen, Riegel brauchen Platz vor der Box.',
  finish:'Relief verändert die Oberfläche. Gitter können die Wand durchbrechen, wenn der Innenwandanteil null ist.',
  lattice:'Für durchbrochene Seiten wähle ein Gitter ohne Innenwand. Der räumliche Gyroid braucht eine tragende Innenwand.',
  wrap_corners:'Läuft das Muster um die Ecken, muss der Radius zur Mustertiefe passen. Glatte Ecken lassen mehr Material stehen.',
  cell_pitch:'Größere Zellen ergeben weniger Wiederholungen und mehr Platz für einzelne Öffnungen.',
  strut:'Ein höherer Steganteil macht die Verbindungen breiter und die Öffnungen kleiner.',
  cell_quality:'Höhere Werte glätten feine Konturen und erhöhen Rechenzeit und Speicherbedarf.',
  seal:'Die Dichtung benötigt eine durchgehende Wand. Die Passung solltest du vor dem Einsatz mit einem Probedruck prüfen.',
  hinge_axial_gap:'Das Spiel zwischen benachbarten Rollen verhindert, dass sich die Rollen beim Drucken verbinden.',
  grid_z:'Die Höhe wird in Schritten von 7 mm eingestellt.',
  relief:'Das Relief braucht Material. Prüfe bei tiefen Mustern die verbleibende Wandstärke im Slicer.'
 };
 const panel=document.getElementById('fieldHint'),toggle=document.getElementById('hintToggle');
 let active;
 function explain(field){
  if(!field?.name)return;
  active=field;
  const title=field.labels?.[0]?.innerText.split('\n')[0]?.trim()||field.name;
  let text=hints[field.name]||field.title;
  if(field.name==='lining'){
   const mm=get('wall').valueAsNumber*field.valueAsNumber;
   text=mm>0?'Die Innenwand ist rechnerisch '+de(mm)+' mm dick. Sie verschließt die Gitteröffnungen.':'Bei 0 entstehen offene Zellen. Für eine geschlossene Innenwand wähle mindestens 0,4 mm Reststärke.';
  }
  if(!text&&field.type==='number'&&field.min&&field.max)text='Eingabebereich von '+de(+field.min)+' bis '+de(+field.max)+'. Die übrigen Maße können diesen Bereich einschränken.';
  panel.textContent=title+' — '+(text||'Der Kreispfeil setzt diese Einstellung auf den Standardwert zurück.');
 }
 toggle.onclick=()=>{
  panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));
  if(!panel.hidden&&active)explain(active);
 };
 for(const event of ['focusin','input'])form.addEventListener(event,e=>{
  if(!e.target.name)return;
  active=e.target;if(!panel.hidden)explain(active);
 });
}

// Use the validated model limits, rounded inward to the form's input grid.
export function suggestion(message,d,form){
 const propose=(key,value,label)=>{
  const field=form.elements.namedItem(key);
  if(!field||field.disabled||!Number.isFinite(value)||value<Number(field.min)||value>Number(field.max)||field.valueAsNumber===value)return null;
  return {field,value,caption:label+' '+de(value)+(key==='cell_quality'||key==='strut'||key==='lining'?'':' mm')};
 };
 const limits=[
  ['Die Außenfase','edge_bevel','Außenfase'],['Die Rollenfase','hinge_end_bevel','Rollenfase'],
  ['Trennwandradius','divider_radius','Radius'],['Trennwandfase','divider_bevel','Trennwandfase'],
  ['Riegelfase','latch_chamfer','Riegelfase'],['Riegellänge','latch_length','Riegellänge'],
  ['Riegeleinzug','latch_inset','Riegeleinzug'],['Magnetfase','magnet_chamfer','Magnetfase']
 ];
 const max=message.match(/(?:höchstens|maximal) ([\d.]+) mm/);
 if(max)for(const [prefix,key,title] of limits)if(message.startsWith(prefix)){
  const field=form.elements.namedItem(key),step=Number(field.step),base=Number(field.min);
  const limit=Number(max[1]);
  if(field.valueAsNumber<=limit)return null;
  return propose(key,Number((base+step*Math.floor((limit-base)/step+1e-8)).toFixed(6)),title+' auf');
 }
 if(message.startsWith('3D-Gyroid benötigt mindestens Auflösung'))return propose('cell_quality',4,'Auflösung auf');
 if(message.startsWith('3D-Gyroid benötigt eine relative'))return propose('strut',d.strut<.18 ? .18 : .8,'Steganteil auf');
 if(/^(Gerüst mit Innenwand|Für die Dichtung eine geschlossene|3D-Gyroid benötigt mindestens 0,4|Für das Gyroid muss Platz)/.test(message)){
  const ratio=Math.ceil((d.seal ? .8 : .4)*40/d.wall-1e-8)/40;
  if(ratio<1)return propose('lining',ratio,'Innenwandanteil auf');
 }
 if(message.startsWith('Der Schnapprand benötigt mindestens'))return propose('wall',2.4,'Wandstärke auf');
 return null;
}
