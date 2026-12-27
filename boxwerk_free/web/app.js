// SPDX-License-Identifier: AGPL-3.0-only
import {rememberSource,outputs,resultLink} from './texture-store.js';
import {syncControls} from './controls.js';
import {preparePrint,magnetNotes,gripNotes} from './print.js';
import {guidance,suggestion} from './help.js';
import {setupGallery} from './gallery.js';
import {drawGuides} from './guides.js';
import {viewer} from './viewer.js';
import {designFile,projectInfo,parseText,maxFileBytes} from './design-file.js';
const $=id=>document.getElementById(id), form=$('design'), status=$('status');
// The public site has a dedicated origin. No automatic drafts or offline cache.

let localEnabled=false;
function allowLocal(){
 if(localEnabled)return true;
 if(!window.confirm('Lokale Ablage für diesen Tab einschalten? Projekte und Druckprofile können dann auf diesem Gerät gespeichert und gelesen werden. BumpMesh speichert beim Öffnen auch Einstellungen und übergebene Modelle im Browser. Gespeicherte Daten bleiben bis zum Löschen erhalten. Ohne Ablage kannst du Dateien direkt herunterladen.'))return false;
 localEnabled=true;
 try{profiles()}catch{}
 $('localChoice').textContent='Lokale Ablage ausschalten';
 return true;
}
{
 $('localChoice').onclick=()=>{
  if(!localEnabled){allowLocal();return}
  localEnabled=false;
  $('localChoice').textContent='Lokale Ablage einschalten';
  $('profiles').replaceChildren();clearTextures();
  $('profileNote').textContent='Lokale Ablage aus. Gespeicherte Daten kannst du in den Website-Daten deines Browsers löschen.';
 };

 $('draftStatus').textContent='Keine automatische Sicherung. Mit „Entwurf speichern“ lädst du eine Datei auf dein Gerät.';
}
let show;
try{show=viewer($('viewer'))}catch{show={};$('viewer').textContent='3D-Ansicht ist in diesem Browser nicht verfügbar. STL-Export bleibt möglich.'}
let design, selected='', generation=0, files={}, urls=[], busy=false, hasPreview=false;
const ns='http://www.w3.org/2000/svg';
const parts={seal:{name:'TPU-Dichtung',button:'viewSeal'},pip:{name:'Print-in-Place · Box mit Deckel',button:'viewPip'},body:{name:'Unterteil',button:'viewBody'},lid:{name:'Deckel',button:'viewLid'},latch:{name:'Schnappriegel',button:'viewLatch'},handle:{name:'Griff',button:'viewHandle'},handle_mounts:{name:'Griffhalter-Probe',button:'viewMounts'}};
import {local,cancel} from './local.js';
$('cancel').onclick=cancel;
function read(){
 const field=name=>form.elements.namedItem(name);
 const measure=field('measure_from').value;
 if(measure!==design.measure_from){
  const relief=['grain','grain_classic'].includes(design.motif)?design.grain_depth:Math.abs(design.relief);
  const offset=2*(Number(field('wall').value)+(!design.finish||design.finish==='smooth'?0:design.wall_share*relief))*(measure==='outside'?1:-1);
  if(design.height_mode==='total'&&design.base_style==='plain'){
   const z=field('total_height');
   if(z.value!=='')z.value=String(Number((Number(z.value)+2*Number(field('wall').value)*(measure==='outside'?1:-1)).toFixed(8)));
  }
  for(const name of ['width','depth']){
   const input=field(name);
   if(input.value!=='')input.value=String(Number((Number(input.value)+offset).toFixed(10)));
  }
 }
 for(const input of form.elements)if(input.name&&!input.disabled&&!(input.type==='number'&&!input.validity.valid))design[input.name]=input.type==='checkbox'?input.checked:input.tagName==='SELECT'?input.value:Number(input.value);
 return design;
}
let textureKey=null,revision=null,textureRequest=0;
function clearTextures(){
 for(const link of $('textures').querySelectorAll('a'))URL.revokeObjectURL(link.href);
 $('textures').replaceChildren();
}
// Preserve V29's exact IndexedDB keys when the new option is off.
function textureSnapshot(data){
 const design={...data.design};
 if(design.base_style!=='gridfinity'||!design.grid_magnets||!design.grid_pry||design.grid_pocket_profile==='slim')delete design.grid_pocket_profile;
 if(design.height_mode==='parts')for(const k of ['height_mode','total_height','build_layer','build_nozzle'])delete design[k];
 if(!design.handle||(design.carry_span_mode==='width'&&design.carry_attachment==='snap'&&design.carry_position==='inside'&&design.carry_pin_length===4&&design.carry_clearance===.35&&design.carry_bore===3.5&&design.carry_snap_arm===3.6&&design.carry_pin_diameter===3&&design.carry_section===6))for(const key of Object.keys(design))if(key.startsWith('carry_'))delete design[key];
 if(!design.hinge_compact_clearance||design.hinge_closed_rim||design.hinge_mount!=='integrated'||design.hinge_style!=='pin'||design.lid_style!=='hinged')delete design.hinge_compact_clearance;
 if(design.closure!=='magnets')for(const k of 'magnet_type Y_magnet_alignment magnet_tolerance minimum_magnet_gap magnet_array_width_factor magnet_chamfer layers_over_magnet connect_magnets magnet_layer_height cylinder_height cylinder_diameter box_height box_length box_depth'.split(' '))delete design[k];
 delete design.magnet_pause_helper;
 if(design.latch_tolerance===.35)delete design.latch_tolerance;
 if(design.latch_joint_tolerance===0)delete design.latch_joint_tolerance;
 if(!design.latch_chamfer)delete design.latch_chamfer;
 if(design.latch_length===20.7)delete design.latch_length;
 if(design.latch_thickness===1.4)delete design.latch_thickness;
 for(const field of ['latch_spring','latch_flexure_thickness','latch_nozzle'])delete design[field];
 if(!design.extra_finger_clearance)delete design.extra_finger_clearance;
 if(!design.latch_inset&&!design.extra_finger_clearance){delete design.latch_inset;delete design.latch_back_wall}
 if(design.latch_amount===1&&design.latch_width===12&&design.latch_overlap===.8&&design.latch_gap===20)
  for(const key of ['latch_amount','latch_width','latch_overlap','latch_gap'])delete design[key];
 if(!design.guide)for(const k of ['guide','guide_height','guide_offset','guide_play'])delete design[k];
 if(design.radius_mode==='inside')delete design.radius_mode;
 if(design.radius_mode===undefined||design.base_style==='gridfinity')delete design.outer_corner;
 if(design.resolution===64)delete design.resolution;
 if(!design.divider_bevel)delete design.divider_bevel;
 if(!design.divider_radius)delete design.divider_radius;
 if(!design.finger)for(const key of Object.keys(design))if(key==='finger'||key.startsWith('finger_'))delete design[key];
 if(design.tab_mode==='auto')for(const k of ['tab_mode','tab_anchor','tab_margin','tab_fraction','tab_reach','tab_gauge','tab_angle','tab_bevel'])delete design[k];
 if(design.open_split_mode==='level')delete design.open_split_mode;
 if(design.split_mode==='level'&&!design.open_split_mode)for(const k of ['split_mode','split_angle','front_drop','rear_offset','front_land','rear_land','front_curve','rear_curve','split_dividers'])delete design[k];
 if(!design.match_lid||design.finish==='smooth'||!['loose','hinged'].includes(design.lid_style)||design.base_style==='gridfinity')delete design.match_lid;
 if(!design.wrap_corners)delete design.wrap_corners;
 // Keep previous BumpMesh exports attached to the original relief.
 if(design.finish!=='smooth'&&(design.finish!=='lattice'||design.overlay)){
  if(design.motif==='grain')design.motif='timber-v2';
  else if(design.motif==='grain_classic')design.motif='grain';
 }
 return JSON.stringify(design);
}
function textureVersion(data){
 const snapshot=textureSnapshot(data);
 return JSON.stringify([revision?.snapshot===snapshot?revision.date:null,snapshot]);
}
async function showTextures(){
 const key=textureKey, request=++textureRequest;
 if(!key||!localEnabled)return;
 try{
  const list=await outputs(key);
  if(!localEnabled||key!==textureKey||request!==textureRequest)return;
  clearTextures();
  $('textures').replaceChildren(...list.sort((a,b)=>b.date-a.date).map(row=>{
   return resultLink(row);
  }));
 }catch{$('transferNote').textContent='Lokale Texturablage ist nicht verfügbar.'}
}
window.addEventListener('focus',showTextures);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)showTextures()});
if('BroadcastChannel' in window){
 const changes=new BroadcastChannel('boxwerk-free.textures');
 changes.onmessage=event=>{if(event.data===textureKey)showTextures()};
}
function attachTextures(printable,result){
 if(!result.design.finish)return;
 const snapshot=textureSnapshot(result);
 const saved=revision?.snapshot===snapshot?revision:null;
 textureKey=textureVersion(result);
 const version=textureKey;
 for(const [part,bytes] of Object.entries(printable)){
  if(!['body','lid','pip'].includes(part))continue;
  const label=parts[part].name;
  const b=projectButton('transfer',label+' in BumpMesh öffnen',async()=>{
   if(!allowLocal())return;
   const tab=window.open('about:blank','_blank');
   if(!tab){$('transferNote').textContent='Bitte das Öffnen eines neuen Tabs erlauben.';return}
   tab.opener=null;
   try{
    const id=await rememberSource(version,saved?.name||$('project').value,label,bytes);
    tab.location.replace(new URL('./static/bumpmesh/index.html#'+id,location.href).href);
   }catch{tab.close();$('transferNote').textContent='Übergabe fehlgeschlagen. Freien Browserspeicher prüfen.'}
  });
 }
 showTextures();
}
let savedPrint=null;
function editingNumber(){
 const field=document.activeElement;
 return field?.form===form&&field.type==='number'?field:null;
}
// Anchor each synchronous layout change separately so manual scrolling
// while validation is pending is respected.
function keepPosition(render){
 const field=editingNumber();
 if(!field)return render();
 const pane=form.closest('aside'),top=field.getBoundingClientRect().top;
 try{return render()}finally{
  if(field===document.activeElement&&field.getClientRects().length)
   pane.scrollTop+=field.getBoundingClientRect().top-top;
 }
}
function invalidate(){return keepPosition(clearModel)}
function clearModel(){
 stopPreview();
 $('exportDialog').close();$('exportParts').replaceChildren();
 $('exportSTL').disabled=true;$('exportSTL').title='Nach der Berechnung verfügbar';
 if(!editingNumber())for(const guide of form.querySelectorAll('.measureGuide'))guide.hidden=true;
 savedPrint=null;
 $('liveLabel').textContent='Entwurf wird geprüft';
 $('livePlan').style.opacity=.45;$('liveMeasure').textContent='';
 $('radiusInfo').textContent='';
 $('shapeInfo').textContent='';$('shapePreview').setAttribute('hidden','');$('shapePreview').replaceChildren();
 textureKey=null;clearTextures();
 for(const id of ['transfer','textures','transferNote','surfaceNote'])$(id).replaceChildren();
 additional.clear();$('extent').textContent='';
 valid=false; $('viewAll').disabled=true;$('zip').disabled=true;$('report').textContent='Bitte neu berechnen.';
 $('badge').textContent='Entwurf wird geprüft';$('motion').hidden=true;
 $('dimensions').textContent='';$('layout').replaceChildren();$('cellTools').hidden=true;$('wallTools').hidden=true;$('compartment').textContent='';
 $('metalInfo').textContent='';$('closedHingeInfo').textContent='';$('shellSize').textContent='';
 clearProblem();
 $('sealInfo').textContent='';$('pipInfo').textContent='';$('viewPip').hidden=true;
 $('gridInfo').textContent='Neue Rastermaße noch nicht gültig geprüft.';$('rimInfo').textContent='Neue Randmaße noch nicht gültig geprüft.';$('hingeLayoutInfo').textContent='Neue Rollenmaße noch nicht gültig geprüft.';if($('previewInfo'))$('previewInfo').textContent=hasPreview?'Vorschau gehört zu einem früheren Entwurf. Bitte neu berechnen.':'Noch kein Modell berechnet.';for(const url of urls)URL.revokeObjectURL(url);urls=[];files={};$('downloads').replaceChildren();for(const p of Object.values(parts))$(p.button).disabled=true}
let valid=false,layout,defaults,wall=null;
const additional=new Set();
const history=[],future=[];
let committed;
function remember(d){
 const next=JSON.stringify(d);
 if(next!==committed){
  if(committed){history.push(committed);if(history.length>100)history.shift()}
  future.length=0;committed=next;
 }
 buttons();
}
function buttons(){
 $('storeProfile').disabled=busy||!valid;
 $('sample').disabled=busy||!valid;
 $('undo').disabled=busy||(!history.length&&valid)||!committed;
 $('redo').disabled=busy||!future.length;
 for(const id of ['new','projects','browseTemplates','merge','setMm','equal'])$(id).disabled=busy||!design;
}
function travel(from,to){
 if(busy||!committed)return;
 if(valid||from===future){
  if(!from.length)return;
  to.push(committed);committed=from.pop();
 }
 selected='';wall=null;fill(JSON.parse(committed));update();
}
$('undo').onclick=()=>travel(history,future);
$('redo').onclick=()=>travel(future,history);
document.addEventListener('keydown',e=>{
 if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='z'||e.target.matches('input,textarea')||$('library').open)return;
 e.preventDefault();$(e.shiftKey?'redo':'undo').click();
});
$('compartment').before($('wallTools'));
let liveViewer,liveFrame;
function liveSketch(data,draft=false){
 cancelAnimationFrame(liveFrame);
 if($('planPage').hidden||!data||!valid)return;
 liveFrame=requestAnimationFrame(()=>{
  if(!valid||$('planPage').hidden)return;
  try{
   liveViewer??=viewer($('livePlan'),true);
   liveViewer.sketch(data,wall?.index);
   $('livePlan').style.opacity=1;
   $('liveLabel').textContent=draft?'Vorschau · noch nicht übernommen':'3D-Livevorschau · vereinfacht';
   const heights=data.walls.map(w=>w[4]??data.size.divider_height);
   const lo=Math.min(...heights),hi=Math.max(...heights);
   $('liveMeasure').textContent='Unterteil innen '+fmt(data.size.height)+' mm'+(heights.length?
    ' · Wandhöhe '+fmt(lo)+(hi>lo?' bis '+fmt(hi):'')+' mm · Stärke '+fmt(data.design.divider)+' mm':' · Keine Trennwände');
  }catch{
   $('liveLabel').textContent='3D-Vorschau nicht verfügbar';
   $('liveHome').hidden=true;
  }
 });
}
// Temporary positions stay local until the complete tree passes validation.
function previewWall(){
 if(!valid||!wall||!layout||busy)return;
 const mm=$('mm').valueAsNumber,custom=$('ownHeight'),h=custom.value===''?layout.size.divider_height:custom.valueAsNumber;
 const {width,depth,height}=layout.size,t=design.divider,walls=[];
 const limit=height-(design.lid_style==='flat'&&!(design.base_style==='gridfinity'&&design.height_mode!=='total')?design.lip_depth+design.lid_clearance:0);
 function visit(node,x,y,w,d){
  if(Math.min(w,d)<5-1e-8)return false;
  if(!node)return true;
  const vertical=node.axis==='x',span=(vertical?w:d)-t;
  const a=node===wall.node?mm:span*node.ratio,b=span-a;
  const z=node===wall.node?h:node.height??layout.size.divider_height;
  walls.push(vertical?[x+a,y,t,d,z]:[x,y+a,w,t,z]);
  return vertical
   ? visit(node.first,x,y,a,d)&&visit(node.second,x+a+t,y,b,d)
   : visit(node.first,x,y,w,a)&&visit(node.second,x,y+a+t,w,b);
 }
 if(!Number.isFinite(mm)||!Number.isFinite(h)||!custom.validity.valid||h>limit+1e-8||
    !visit(design.tree,-width/2,-depth/2,width,depth)){
  cancelAnimationFrame(liveFrame);
  $('liveLabel').textContent='Maße prüfen · letzte gültige Ansicht';
  return;
 }
 liveSketch({...layout,walls},true);
}
for(const id of ['mm','ownHeight'])$(id).addEventListener('input',previewWall);
function page(name){
 if(name==='print'&&valid&&layout.design.finish){
  if(!textureKey)textureKey=textureVersion(layout);
  showTextures();
 }
 for(const key of ['plan','model','print']){
  $(key+'Page').hidden=key!==name;
  if(key==='plan'&&name===key)liveSketch(layout);
  $(key+'Tab').setAttribute('aria-pressed',String(name===key));
 }
}
for(const key of ['plan','model','print'])$(key+'Tab').onclick=()=>page(key);
let openBefore;
// Reference names are search terms only. Units and available modes may differ.
const aliases={
 "lid_style": "lid",
 "hinge_style": "hinge_type",
 "closure": "closure_type",
 "width": "X",
 "depth": "Y",
 "height": "rugged_body_height",
 "height_mode": "rugged_mode",
 "total_height": "Z",
 "build_layer": "layer_height",
 "build_nozzle": "nozzle_diameter",
 "measure_from": "dimensions_for",
 "wall": "wallthickness",
 "grid_line_width": "nozzle_diameter",
 "pip_nozzle": "nozzle_diameter",
 "latch_nozzle": "nozzle_diameter",
 "pip_layer": "layer_height",
 "grid_layer_height": "layer_height",
 "magnet_layer_height": "layer_height",
 "base_style": "gridfinity_support",
 "grid_x": "units_X",
 "grid_y": "units_Y",
 "grid_z": "units_Z",
 "grid_fill": "fill_bottom",
 "grid_stack": "stacking_lip",
 "grid_magnets": "base_magnets",
 "grid_magnet_layers": "layers_below_magnet",
 "grid_magnet_clearance": "base_magnet_tolerance",
 "grid_magnet_diameter": "base_magnet_diameter",
 "grid_magnet_height": "base_magnet_height",
 "grid_pry": "add_prying_notch",
 "partition_mode": "dividers divider_layout",
 "partition_columns": "regular_spaced_X_divider",
 "partition_rows": "regular_spaced_Y_divider",
 "divider_height": "divider_Z_height",
 "divider_percent": "divider_Z_height",
 "divider": "divider_thickness",
 "divider_radius": "divider_rounding",
 "divider_bevel": "divider_chamfer",
 "finish": "exterior_type",
 "edge_bevel": "outer_chamfer",
 "outer_corner": "outer_rounding",
 "radius_mode": "overrider_automatic_inner_rounding",
 "corner": "inner_rounding",
 "motif": "texture_pattern",
 "period": "texture_scale",
 "relief": "tex_depth",
 "turn_pattern": "rotate_texture",
 "wall_share": "tex_depth_wallthickness_factor",
 "grain_depth": "wood_grain_depth",
 "grain_strength": "wood_grain_intensity",
 "grain_pitch": "wood_grain_size",
 "lattice": "complex_pattern",
 "cell_pitch": "complex_scale",
 "strut": "scaffold_thickness",
 "overlay": "add_texture_to_complex_shell",
 "lining": "extra_wall",
 "cell_quality": "complex_resolution",
 "rear_offset": "hinge_height_offset",
 "split_mode": "shape_method rugged_mode",
 "split_angle": "lid_angle",
 "front_drop": "lid_downset",
 "rear_land": "hinge_inset",
 "rear_curve": "hinge_inset_rounding",
 "front_land": "lip_inset",
 "front_curve": "lip_inset_rounding",
 "rim_joint_gap": "lid_tolerance",
 "lid_clearance": "lid_tolerance",
 "tab_mode": "lid_handle",
 "tab_anchor": "lid_handle_alignment",
 "tab_reach": "lid_handle_outset",
 "tab_gauge": "lid_handle_thickness",
 "tab_margin": "lid_handle_offset",
 "tab_fraction": "lid_handle_width_factor",
 "tab_angle": "lid_handle_angle",
 "tab_bevel": "lid_handle_chamfer",
 "finger": "lid_groove",
 "finger_anchor": "lid_groove_alignment",
 "finger_depth": "lid_groove_depth",
 "finger_height": "lid_groove_height",
 "finger_margin": "lid_groove_offset",
 "finger_fraction": "lid_groove_width_factor",
 "finger_angle": "lid_groove_angle",
 "finger_bevel": "lid_groove_chamfer",
 "rim_inverted": "invert_snap_rim",
 "rim_hold": "snap_rim_depth",
 "rim_height_factor": "snap_rim_height_factor",
 "rim_clearance": "snap_rim_tolerance",
 "latch_overlap": "latch_clamp_strength",
 "latch_back_wall": "minimum_back_wall_thickness",
 "guide": "rim",
 "guide_height": "rim_height",
 "guide_offset": "rim_offset",
 "guide_play": "rim_tolerance",
 "hinge_diameter": "barrel_diameter",
 "hinge_length_target": "max_barrel_length",
 "hinge_end_bevel": "barrel_chamfer",
 "hinge_axial_gap": "barrel_tolerance",
 "hinge_relief_gap": "barrel_rotary_tolerance",
 "hinge_relief_angle": "extra_clearance",
 "snap_clamp": "snap_hinge_tolerance",
 "filament_bore_diameter": "dpin",
 "filament_bend": "pin_floppiness",
 "filament_direction": "pin_insert_direction",
 "pip_outset": "pip_barrel_outset",
 "pip_separation": "pip_body_lid_tolerance",
 "hinge_fit_extra": "hinge_extra_clearance",
 "ribs": "rugged_mode rugged_ribs",
 "lid_height": "rugged_lid_height",
 "floor": "rugged_bottom_thickness",
 "lid_thickness": "rugged_top_thickness",
 "rib_depth": "rugged_rib_depth",
 "rib_width": "rugged_rib_width",
 "rib_spacing": "rugged_rib_spacing",
 "handle": "carry_handle",
 "handle_reach": "carry_height",
 "seal": "gasket_enabled",
 "seal_slot": "gasket_width",
 "seal_height": "gasket_height",
 "seal_squeeze": "gasket_compression",
 "seal_play": "gasket_side_clearance"
};
function installResetButtons(){
 for(const field of form.querySelectorAll('input[name],select[name]')){
  const label=field.closest('label');
  if(!label||!(field.name in defaults))continue;
  const wrap=document.createElement('div'),button=document.createElement('button');
  wrap.className='settingRow';
  label.before(wrap);wrap.append(label,button);
  button.type='button';button.className='fieldReset';button.dataset.reset=field.name;
  button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1.7 7M4 4v6h6"/></svg>';
  const caption=label.querySelector("span");
  const title=Array.from(label.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').trim()||field.name;
  const value=defaults[field.name];
  function sync(){
   const check=field.type==='checkbox',select=field.tagName==='SELECT';
   const text=check?(value?'Ein':'Aus'):select?Array.from(field.options).find(o=>o.value===value)?.textContent:Number(value).toLocaleString('de-DE',{maximumFractionDigits:8});
   button.title=(caption?.textContent||title)+' auf Standard zurücksetzen ('+text+')';
   button.setAttribute('aria-label',button.title);
   button.disabled=field.disabled||(check?field.checked===value:select?field.value===value:field.valueAsNumber===value);
  }
  field.addEventListener('input',sync);
  button.onpointerdown=e=>e.preventDefault();
  button.onclick=()=>{
   if(busy||field.disabled)return;
   if(field.type==='checkbox')field.checked=value;
   else field.value=String(value);
   field.dispatchEvent(new Event('change',{bubbles:true}));
  };
  resetFields.set(field,sync);
 }
}
const resetFields=new Map();
const related={
   divider_bevel:'trennwandfase schräge',edge_bevel:'abschrägung kantenfase',grid_pry:'entnahmekerbe',
   hinge_style:'gelenk scharnier stift',hinge_length_target:'teilung ziellänge',hinge_segment_size:'rollenabstand',
   finger:'griffmulde öffnungshilfe',ribs:'verstärkung rippen',rib_transition:'rippenfuß verstärkung hohlkehle fase',rib_foot:'rippenradius rippenfase',divider_mode:'fachhöhe',
   partition_mode:'fächer unterteilung',tab_mode:'zunge öffnungshilfe',rim_joint_gap:'deckelspiel fuge'
  };
// Collapsing controls only changes visibility, never the active design.
const essentials=new Set(`base_style measure_from width depth height total_height wall edge_bevel grid_x grid_y grid_z grid_stack grid_magnets
 partition_mode partition_columns partition_rows lid_style lid_height split_mode open_split_mode split_angle front_drop finger tab_mode
 closure magnet_type latch_amount hinge_style hinge_pin metal_count metal_length metal_diameter metal_clearance ribs lid_ribs rib_transition rib_foot handle finish match_lid wrap_corners lattice cell_pitch
 strut lining motif period relief grain_pitch resolution`.split(/\s+/));
const expertGroups=new Map();
function installExpertGroups(){
 for(const group of form.querySelectorAll('details.group')){
  const summary=group.querySelector('summary');
  const extra=[...group.querySelectorAll('input[name],select[name]')].filter(f=>!essentials.has(f.name));
  if(!extra.length)continue;
  const toggle=document.createElement('button');
  toggle.type='button';
  toggle.className='expertToggle';
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-controls',extra.map(field=>{
   const row=field.closest('.settingRow')||field.closest('label');
   return row.id||= 'expert-'+field.name;
  }).join(' '));
  toggle.innerHTML='<span>Expertenmodus</span><span class="expertCount" aria-hidden="true"></span>';
  const state={extra,toggle,expanded:false};
  expertGroups.set(group,state);
  summary.after(toggle);
  toggle.onclick=()=>{
   state.expanded=!state.expanded;
   if(state.expanded)for(const sub of group.querySelectorAll('details'))sub.open=true;
   filter();
  };
 }
}
function filter(){
 const q=$('search').value.trim().toLowerCase();
 $('modeHint').hidden=!!q;
 for(const [group,{extra,toggle,expanded}] of expertGroups){
  const count=extra.filter(f=>!f.disabled).length;
  const name=group.querySelector('summary').textContent.trim();
  toggle.hidden=!!q;
  toggle.disabled=!count;
  toggle.setAttribute('aria-expanded',String(expanded&&count>0));
  toggle.setAttribute('aria-label','Expertenmodus für '+name);
  toggle.title=count?(expanded?'Expertenfelder ausblenden':'Expertenfelder einblenden'):'Für die aktuelle Auswahl sind keine weiteren Einstellungen aktiv.';
  const badge=toggle.lastElementChild;
  if(badge.textContent!==String(count))badge.textContent=String(count);
 }
 const grid=form.elements.finish.value==='lattice'&&!form.elements.finish.disabled;
 const gyro=form.elements.lattice.value==='gyro3';
 $('gyroHint').hidden=!grid||!gyro;
 $('gridHint').hidden=!grid||gyro;
 const groups=[...form.querySelectorAll('details')];
 const found=new Set();
 if(q&&!openBefore)openBefore=groups.filter(g=>g.open);
 for(const label of form.querySelectorAll('label')){
  const field=label.querySelector('input,select');
  resetFields.get(field)?.();
  const group=label.closest('.group');
  const groupName=group.querySelector('summary').textContent;
  const terms=[field.name,...(related[field.name]||'').split(' '),...(aliases[field.name]||'').split(' ')].map(n=>n.toLowerCase());
  if(q&&field.disabled&&(terms.includes(q)||label.textContent.toLowerCase().includes(q)))found.add(groupName);
  const words=[label.textContent,...terms,groupName].join(' ').toLowerCase();
  if(field.disabled&&field.type==='number')field.value=design[field.name];
  label.hidden=field.disabled||(!q&&!essentials.has(field.name)&&!expertGroups.get(group)?.expanded)||(/^[xyz]$/.test(q)?!terms.includes(q):!words.includes(q));
 }
 for(const g of groups.reverse()){
  g.hidden=!g.querySelector('label:not([hidden])')&&(!!q||!expertGroups.get(g)?.extra.some(f=>!f.disabled));
  if(q&&!g.hidden)g.open=true;
  else if(!q&&openBefore)g.open=openBefore.includes(g);
 }
 if(!q)openBefore=null;
 $('empty').textContent=found.size?'Zurzeit inaktiv. Suche leeren und die Auswahl unter „'+[...found].join('“, „')+'“ prüfen.':'Keine passende Einstellung gefunden. Versuche zum Beispiel „Fächer“, „Rippen“ oder „Scharnier“.';
 $('empty').hidden=!!form.querySelector('label:not([hidden])');
}
$('search').oninput=filter;
function opening(mode){
 if(busy)return;
 const pocket=mode==='finger',tab=mode==='tab';
 form.elements.finger.checked=pocket;
 form.elements.tab_mode.value=tab?'custom':'off';
 $('search').value='';
 update();
 if(pocket||tab){
  const group=$(pocket?'fingerGroup':'tabGroup');
  group.open=true;
  group.scrollIntoView({block:'nearest'});
 }
}
$('usePocket').onclick=()=>opening('finger');
$('useTab').onclick=()=>opening('tab');
$('useNeither').onclick=()=>opening('off');
$('toShape').onclick=()=>{
 $('search').value='';filter();$('shapeGroup').open=true;
 form.elements.namedItem(design.lid_style==='open'?'open_split_mode':'split_mode').focus();
};
// Keep focus in the edited input until the fix is applied. A blur first
// would trigger change and hide the button between pointerdown and click.
$('fix').onpointerdown=event=>event.preventDefault();
function clearProblem(){
 $('calculate').disabled=busy;
 $('fix').hidden=true;status.classList.remove('error');
 form.querySelector('.problem')?.classList.remove('problem');
 $('inlineError')?.remove();
}
function problem(message,field){return keepPosition(()=>problemContent(message,field))}
function problemContent(message,field){
 $('liveLabel').textContent='Eingaben prüfen · letzte Ansicht';
 clearProblem();$('badge').textContent='Eingaben prüfen · keine aktuelle Vorschau';
 status.textContent=message;status.classList.add('error');
 const minimum=message.match(/Druckdach mindestens ([0-9.]+) mm/);
 const roller=minimum?Math.max(design.hinge_pin==='m3'?6.4:0,Number(minimum[1])):0;
 const corner=message.startsWith('Umlaufendes Muster braucht');
 const offer=suggestion(message,design,form);
 $('fix').hidden=!(roller||corner||offer);
 if(offer){field=offer.field;$('calculate').disabled=true}
 if(roller||corner||message.includes('Griff')||message.startsWith('Magnet')||message.startsWith('Fingerfreiraum')||message.startsWith('Riegel')||message.startsWith('Führungsrand')||/Außenradius|Innenradius/.test(message)||message.startsWith('Fingermulde:')||message.startsWith('Deckelform:')||message.startsWith('Öffnungslasche:'))$('calculate').disabled=true;
 $('fix').textContent=offer?offer.caption:corner?'Ecken glatt lassen':roller.toLocaleString('de-DE')+' mm übernehmen';
 $('fix').onclick=()=>{
  if(busy)return;
  if(offer)offer.field.value=String(offer.value);
  else if(corner)form.elements.wrap_corners.checked=false;
  else if(roller)form.elements.hinge_diameter.value=String(roller);
  update();
 };
 const keys=[[/^Riegelfeder/,message.includes('Platz')?'latch_width':'latch_flexure_thickness'],[/^Riegeldüse/,'latch_nozzle'],[/^Magnetfase/,'magnet_chamfer'],[/^Magnet/,'magnet_type'],[/^Fingerfreiraum/,'extra_finger_clearance'],[/^Riegelspiel/,'latch_tolerance'],[/^Riegelgelenkspiel/,'latch_joint_tolerance'],[/^Riegelfase/,'latch_chamfer'],[/^Riegellänge/,'latch_length'],[/^Riegelstärke/,'latch_thickness'],[/^Riegeleinzug/,'latch_inset'],[/^Riegelrestwand/,'latch_back_wall'],[/^Riegelabstand/,'latch_gap'],[/^Riegel/,design.latch_amount>1?'latch_amount':'latch_width'],[/Führungsrand/,message.includes('höhe')?'guide_height':'guide_offset'],[/Außenradius|Innenradius/,design.radius_mode==='outside'||(design.radius_mode==='manual'&&message.startsWith('Außenradius')&&design.base_style!=='gridfinity')?'outer_corner':'corner'],[/Modellauflösung/,'resolution'],[/Trennwandfase/,'divider_bevel'],[/Trennwandradius/,'divider_radius'],[/Fingermulde: Tiefe/,'finger_depth'],[/Fingermulde: Höhe/,'finger_height'],[/Fingermulde: Fase/,'finger_bevel'],[/Fingermulde: Breite/,'finger_fraction'],[/Fingermulde/,'finger_margin'],[/Öffnungslasche: Abstand/,'tab_margin'],[/Öffnungslasche: Der Ansatz/,'tab_angle'],[/Öffnungslasche/,'tab_bevel'],[/Deckelform/,design.lid_style==='open'?'open_split_mode':'split_mode'],[/Feste Rollen unterbrechen/,'hinge_mount'],[/Nuttiefe/,'seal_height'],[/Dichtungsnut/,'wall'],[/TPU-Dichtung/,'seal_slot'],[/Trennwand|Trennwände/,design.divider_mode==='percent'?'divider_percent':'divider_height'],[/Rollendurchmesser|Druckdach/,'hinge_diameter'],[/Rollenfase/,'hinge_end_bevel'],[/Profilhöhe|Zunge|Deckelfuge/,'rim_hold'],[/Passungsspiel/,'rim_clearance'],[/Griffbohrung/,'carry_bore'],[/Griffarm/,'carry_snap_arm'],[/Griffpin zu groß/,'carry_pin_diameter'],[/Griffpin zu kurz/,'carry_pin_length'],[/Griff/,design.carry_span_mode==='spacing'?'carry_mount_spacing':'handle_width'],[/Trennwand|Trennwände/,'divider_height'],[/Innenradius/,'corner'],[/Außenfase/,'edge_bevel'],[/Wandstärke/,'wall'],[/Breite|Klappdeckel/,'width']];
 field??=form.elements.namedItem(keys.find(([pattern])=>pattern.test(message))?.[1]||'');
 if(field&&!field.disabled){
  const label=field.closest('label');label.classList.add('problem');
  const note=document.createElement('span');note.id='inlineError';note.className='error';note.textContent=message;label.append(note);
  if(editingNumber()){buttons();return}
  if(label.hidden){
   $('search').value='';
   const state=expertGroups.get(label.closest('.group'));
   if(state&&!essentials.has(field.name))state.expanded=true;
   filter();
  }
  for(let g=label.closest('details');g;g=g.parentElement.closest('details'))g.open=true;
  label.scrollIntoView({block:'nearest'});
 }
 buttons();
}
function check(){
 const bad=[...form.elements].find(f=>f.willValidate&&!f.validity.valid);
 if(bad)problem(bad.validationMessage,bad);
 return !bad;
}
const fmt=n=>n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
function showFrontDimensions(size){
 if(size.pocket){
  const p=size.pocket;
  const angle=Math.atan2(p.pocket_ramp,design.finger_depth)*180/Math.PI;
  $('fingerNote').textContent='Breite '+fmt(p.pocket_width)+' mm · Restwand '+fmt(p.pocket_skin)+' mm.'+
   (design.tab_mode==='auto'?' Ersetzt die automatische Lasche.':'')+
   (angle+.01<design.finger_angle?' Der verfügbare Platz begrenzt den Winkel auf '+fmt(angle)+'°.':'');
 }
 if(size.tab)$('tabInfo').textContent='Breite an der Spitze '+fmt(size.tab.tab_width)+' mm · Ansatz '+fmt(size.tab.tab_base_width)+' × '+fmt(size.tab.tab_base_height)+' mm.';
}
function controls(){return keepPosition(()=>controlsContent())}
function controlsContent(){
 syncControls(design,form,$,busy,valid);
 const radiusOptions=form.elements.radius_mode.options;
 const labels=design.base_style==='gridfinity'
  ? ['Gridfinity · Standardradien','Innen automatisch ab 1,6 mm','Innenradius selbst einstellen']
  : ['Innenradius vorgeben · außen automatisch','Außenradius vorgeben · innen automatisch','Beide Radien einzeln einstellen'];
 labels.forEach((text,i)=>{if(radiusOptions[i].textContent!==text)radiusOptions[i].textContent=text});
 const n=design.resolution;
 if(Number.isInteger(n)&&n>=8&&n<=128&&n%8===0){
  $('resolutionShape').setAttribute('points',Array.from({length:n},(_,i)=>{
   const a=2*Math.PI*i/n;
   return [32+28*Math.cos(a),32+28*Math.sin(a)].join(',');
  }).join(' '));
  $('resolutionInfo').textContent=(n/4)+' Segmente pro 90°-Ecke. '+(n<64?'Bohrungen und Gelenke behalten mindestens 64 Segmente.':'Box und Deckel werden gemeinsam angepasst.');
 }
 if(valid&&layout)showFrontDimensions(layout.size);
 const openBox=!form.elements.namedItem('open_split_mode').disabled;
 $('toShape').hidden=!openBox&&form.elements.namedItem('split_mode').disabled;
 $('toShape').textContent=openBox?'Vorderkante absenken':'Deckelform einstellen';
 $('shapeHeading').textContent=openBox?'Boxform · Vorderkante':'Deckelform';
 $('slopeLabel').textContent=openBox?'Neigungswinkel (°)':'Deckelwinkel (°)';
 $('shapeHelp').textContent=openBox?'Hinten bleibt die Box so hoch wie eingestellt. Vorne wird sie niedriger. Hohe Trennwände folgen der Oberkante.':'Die Oberseite bleibt eben. Vorne reicht der Deckel weiter nach unten.';
 const gap=form.elements.namedItem('rim_joint_gap').closest('.settingRow');
 const target=$(!form.elements.namedItem('front_land').disabled?'shapeFields':'rimFields');
 if(gap.parentElement!==target)target.append(gap);
 for(const note of form.querySelectorAll('[data-separate-hinge]'))note.hidden=!$('pipInfo').hidden;
 $('rollerGoal').textContent=design.hinge_spacing_mode==='reference'?'Mindestabstand Mitte zu Mitte (mm)':'Gewünschte Rollenlänge (mm)';
 const pinNote=$('pinHelp');
 pinNote.hidden=design.hinge_style!=='pin'||design.hinge_pin!=='filament';
 $('snapHelp').hidden=design.hinge_style!=='snap';
 filter();buttons();
}
function fill(d){design=structuredClone(d);for(const input of form.elements)if(input.name){if(input.type==='checkbox')input.checked=design[input.name];else input.value=design[input.name]}controls()}
$('rimPreset').onclick=()=>{if(busy)return;read();fill({...design,rim_construction:'recessed',rim_hold:.2,rim_height_factor:6,rim_height_mode:'factor',rim_clearance:.03,rim_joint_gap:.1,rim_inverted:true});update()};
function saveLocal(d){remember(d)}
function setBusy(value){busy=value;$('fields').disabled=value;for(const id of ['calculate','testHandle','splitX','splitY','clear','saveDesign','loadDesign','rimPreset'])$(id).disabled=value;controls()}
async function update(report=true,persist=true,editStarted=false){
 clearTimeout(editTimer);if(busy||!design)return;const run=++generation;invalidate();read();controls();
 try{if(!check())return;
  const data=await local('layout',structuredClone(design));if(run!==generation)return;
  draw(data);if(persist)saveLocal(data.design);status.textContent='Aufteilung bereit. Modell bei Bedarf neu berechnen.';if(report||editStarted)schedulePreview();
 }catch(e){if(run===generation)problem(e.message)}
}
for(const id of ['project','bedX','bedY'])$(id).addEventListener('change',()=>{
 if(valid&&!busy)saveLocal(layout.design);
});
async function loadIncoming(incoming,message,fallback=''){
 const data=await local('validate',incoming);
 const info=data.file.project;
 if(info||fallback)$('project').value=(info?.name||fallback).slice(0,60);
 if(info){$('bedX').value=info.bedX;$('bedY').value=info.bedY}
 revision=null;fill(data.design);selected='';wall=null;invalidate();draw(data);saveLocal(data.design);status.textContent=message+' Bitte das Modell neu berechnen.';
}
$('saveDesign').onclick=()=>{
 if(busy||!check())return;
 $('saveName').value=$('project').value;
 $('saveDialog').showModal();$('saveName').select();
};
$('cancelSave').onclick=()=>$('saveDialog').close();
$('saveForm').onsubmit=async event=>{
 event.preventDefault();
 const name=$('saveName').value.trim();
 if(!name)return;
 $('saveDialog').close();
 if(busy||!check())return;clearTimeout(editTimer);++generation;read();const snapshot=structuredClone(design);setBusy(true);
 try{const data=await local('validate',designFile(snapshot,projectInfo(name)));
  $('project').value=data.file.project.name;$('project').oninput?.();
  const url=URL.createObjectURL(new Blob([JSON.stringify(data.file,null,2)+'\n'],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=($('project').value.trim().replace(/[^\p{L}\p{N}_ -]/gu,'_')||'Boxwerk-Free')+'-Entwurf.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  if(!valid)draw(data);saveLocal(data.design);status.textContent='Entwurfsdatei zum Herunterladen bereit.';
 }catch(e){status.textContent='Entwurf konnte nicht gespeichert werden: '+e.message}
 finally{setBusy(false)}
};
$('loadDesign').onclick=()=>{if(!busy)$('designFile').click()};
$('designFile').onchange=async()=>{
 const file=$('designFile').files[0];if(!file)return;if(busy){$('designFile').value='';return}
 ++generation;setBusy(true);
 // Preserve the current valid state even if its latest edit was still pending.
 try{const current=await local('layout',structuredClone(read()));saveLocal(current.design)}catch{}
 try{if(file.size>maxFileBytes)throw Error('Die Entwurfsdatei ist zu groß (höchstens 64 KiB).');
  let incoming;try{incoming=parseText(await file.text())}catch{throw Error('Die Datei enthält kein lesbares JSON.')}
  await loadIncoming(incoming,'Entwurf aus Datei geladen.',file.name.replace(/(-Entwurf)?[.]json$/i,''));
 }catch(e){status.textContent='Datei nicht geladen. Dein Entwurf bleibt erhalten. '+e.message}
 finally{$('designFile').value='';setBusy(false)}
};
function draw(data){return keepPosition(()=>drawContent(data))}
function drawContent(data){
 valid=true;layout=data;controls();drawGuides(data,form);
 $('dimensions').textContent='Innen '+[data.size.width,data.size.depth,data.size.height].map(n=>n.toLocaleString('de-DE')).join(' × ')+' mm · '+data.leaves.length+(data.leaves.length===1?' Fach':' Fächer');
 if(data.walls.length){
  const h=data.size.divider_height;
  $('dimensions').textContent+=` · Standardwand ${h.toLocaleString('de-DE')} mm hoch × ${design.divider.toLocaleString('de-DE')} mm stark`;
  if(design.divider_mode==='full'&&h<data.size.height-1e-6)$('dimensions').textContent+=' · Freiraum für die Deckelführung';
  if(design.divider_mode==='reference')$('dimensions').textContent+=h===0?' · Standardwände liegen im Boden. Prozentwert erhöhen.':' · Die Höhe ist auf das Unterteil begrenzt.';
 }
 if(!files.body&&!files.handle){
  show.sketch?.(data);$('badge').textContent='Maßskizze · vereinfacht';
  $('previewInfo').textContent='Innenraum und Fächer. Für genaue Geometrie und Zubehör berechnen.';
 }
 drawPlan(data);
}
function drawPlan(data){
 const h=data.hinge;
 $('closedHingeInfo').textContent=data.closed_hinge
  ? `Automatische Ausladung bis zur äußeren Rollenkante ${fmt(data.closed_hinge.outset)} mm. Der Rand läuft auch hinter dem Scharnier durch. Die Druckpassung ist noch zu prüfen.`
  : 'Für den durchgehenden Rand Stift oder Print-in-Place mit Deckelzunge wählen.';
 $('hingeLayoutInfo').textContent=h?`${h.count} Rollen insgesamt · normale Rollen ${fmt(h.regular_length)} mm · tatsächliche Lücke ${fmt(h.axial_gap)} mm · Drehzugabe ${fmt(h.relief_gap)} mm. Deckel-Endrollen sind länger.`:'Die neue Rollenaufteilung und Spielzugabe gehören zum aktuellen Stiftscharnier.';
 if(h?.metal_count){
  const n=h.metal_count;
  $('metalInfo').textContent=n+' × '+fmt(data.pin_length)+' mm · Bohrung Ø '+fmt(data.pin_bore)+' mm · Rollen Ø '+fmt(h.roller_diameter)+' mm. '+
   (n===3?'Zuerst den mittleren Stift durch ein äußeres Scharnier bis zur Mitte durchschieben. ':'')+
   'Stifte gerade einschieben und gegen seitliches Wandern sichern.';
  $('hingeLayoutInfo').textContent=(h.count/n)+' Rollen je Scharnier · '+fmt(h.regular_length)+' mm je Rolle · '+fmt(h.axial_gap)+' mm Lücke.';
 }
 const seal=data.seal;
 if(seal)$('sealInfo').textContent=`Nuttiefe ${fmt(seal.seal_depth)} mm · Restwand je ${fmt(seal.seal_web)} mm · Ringbreite ${fmt(seal.seal_width)} mm · Höhe geschlossen ${fmt(seal.seal_pressed)} mm. Den Ring separat aus TPU drucken und ohne Dehnen einlegen. Die Kompression ist ein Sollwert. Dichtwirkung am Druck prüfen.`;
 const p=data.pip, joint=p?.pip_joint??design.rim_joint_gap;
 if(p){
  $('pipInfo').textContent=`Gemeinsam aufgeklappt drucken, ohne Stift. Deckel innen ${fmt(p.pip_lid_height)} mm · Achse ${fmt(p.pip_axis)} mm vor der Rückwand. Hintere Rippen werden gekürzt. ${seal?'Die Nut läuft hinter den Rollen durch.':data.closed_hinge
   ? 'Abstand zwischen Rolle und Wand '+fmt(p.pip_axis-design.hinge_diameter/2)+' mm. Der umlaufende Rand ist keine Dichtung.'
   : 'Für einen umlaufenden Rand die Deckelzunge und „Durchgehender Rand“ wählen.'}`;
  $('hingeLayoutInfo').textContent=`${p.pip_count} Rollen · je ${fmt(p.pip_pitch-p.pip_gap)} mm · Lücke ${fmt(p.pip_gap)} mm · Zapfeneingriff ${fmt(p.pip_engagement)} mm · Drehspiel ${fmt(p.pip_free)} mm. Die Fase verkleinert die Zapfen. Bei zu kurzen Rollen wird die Anzahl automatisch reduziert.`;
 }
 const g=data.grid,size=data.size||design;
 $('totalInfo').textContent=size.total?'Außen '+fmt(g?.overall_height??size.total)+' mm · Unterteil innen '+fmt(size.height)+' mm'+(['hinged','loose'].includes(design.lid_style)?' · Deckel hinten innen '+fmt(size.rear_lid)+' mm':'')+'. Boden und Dach folgen der Wandstärke, bei Gridfinity bestimmt der Rasterfuß den Boden. Die Schichtrundung berücksichtigt das Deckelspiel.':'';
 $('surfaceNote').textContent='Effektive Wandstärke '+fmt(size.wall??design.wall)+' mm. '+
  (design.match_lid&&['loose','hinged'].includes(design.lid_style)?'Unterteil und Deckel gemeinsam neu berechnen. Passflächen bleiben geschützt. ':'')+
  (design.wrap_corners?'Das Muster läuft um die Box. Die Wiederholungen werden an den Umfang angepasst.':'Die Ecken bleiben glatt.')+
  (size.minimum_corner>0?' Mindestaußenradius '+fmt(size.minimum_corner+size.wall)+' mm.':'')+
  (design.finish==='lattice'?' Bei 0 Innenwandanteil sind Durchbrüche möglich. Kleine Stege im Slicer prüfen.':'');
 $('radiusInfo').textContent=(g?'Gridfinity · außen fest 3,75 mm':'Außenradius '+fmt(size.outer_corner)+' mm')+
  ' · innen '+fmt(size.corner)+' mm · Wand auf der Eckdiagonale '+fmt(size.corner_wall)+' mm vor Textur und Fase.'+
  (design.radius_mode==='outside'?' Innen automatisch mindestens 1,6 mm.':'');
 $('shellSize').textContent=g?'':`Innen ${fmt(size.width)} × ${fmt(size.depth)} mm · Schale außen ${fmt(size.shell_width)} × ${fmt(size.shell_depth)} mm. Rippen und Zubehör können überstehen.`;
 $('gridInfo').textContent=g?`Außen ${fmt(g.grid_outer_x)} × ${fmt(g.grid_outer_y)} × ${fmt(g.overall_height)} mm · innen ${fmt(size.width)} × ${fmt(size.depth)} mm · Innenhöhe über ${design.grid_fill?'ebenem':'tiefstem'} Boden ${fmt(size.height)} mm.`:'Die Rasterwerte werden erst bei der Boxart Gridfinity verwendet.';
 if(g?.magnet_count){
  const notch=g.grid_notch_width?` · Kerbe ${fmt(g.grid_notch_width)} mm${g.grid_cover>0?' (innen eingeschlossen)':''}`:'';
  const insert=g.grid_cover>0
   ?`${fmt(g.grid_cover)} mm Boden unter den Magneten. Im Slicer eine Pause zum Einlegen vor der ersten Deckschicht über den Taschen einrichten (Taschenoberkante bei Z = ${fmt(g.grid_cover+g.grid_hole_depth)} mm).`
   :'Magnete nach dem Druck von unten einlegen.';
  $('gridInfo').textContent+=` ${g.magnet_count} Magnettaschen · Ø ${fmt(g.grid_hole_d)} mm × ${fmt(g.grid_hole_depth)} mm tief · Achsabstand ${fmt(g.grid_hole_pitch)} mm${notch}. ${insert}`;
 }
 if(g?.lid_stack)$('gridInfo').textContent+=' Stapelrand auf dem Deckel · zusätzlich '+fmt(g.lid_stack)+' mm · Aufnahme '+fmt(g.seat_depth)+' mm tief. Dachbrücke im Slicer prüfen.';
 $('springInfo').textContent=size.latch_web?
  'Vier Federstege mit je '+fmt(size.latch_web)+' mm Breite'+(design.latch_flexure_thickness?' (manuell).':' (automatisch, doppelte Düsenbreite).')+' Vor dem Seriendruck einen Riegel testen.':
  'Das geschlossene Blatt bleibt erhalten. Für einen nachgiebigeren Riegel die vier Federstege aktivieren.';
 $('scoopInfo').textContent=size.scoop_depth?
  'Die Aussparung reicht '+fmt(design.extra_finger_clearance)+' mm über die Griffspitze hinaus. Tiefe '+fmt(size.scoop_depth)+' mm · Restwand im Deckel '+fmt(size.scoop_skin)+' mm.':
  'Für leichteres Öffnen die Deckelwand hinter der Griffspitze absenken. 0 mm lässt die Wand unverändert.';
 $('gripInfo').textContent=gripNotes(design,size.grip).join('\n');
 $('magnetInfo').textContent=magnetNotes(design,size.magnets).join('\n');
 $('fitInfo').textContent=size.latch_centres?
  'Bohrung Ø '+fmt(size.latch_bore)+' mm · Spiel um die 3-mm-Achse je Seite '+size.latch_radial.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:3})+
  ' mm · Achse greift mittig je '+fmt(size.latch_engagement)+' mm ins Lager.'+
  (size.latch_radial<.15?' Enge Passung. Zuerst eine kleine Passungsprobe drucken.':''):'';
 $('bevelInfo').textContent=size.latch_centres?
  '45°-Fase an Blatt, Griffspitze, Rolle, Lager und Fangnase. Bei dieser Blattstärke bis '+fmt(size.latch_bevel_limit)+' mm. '+
  (design.latch_chamfer?'An der Griffspitze bleiben '+fmt(size.latch_tip_skin)+' mm.':'0 mm lässt die Kanten scharf.'):'';
 $('leverInfo').textContent=size.latch_centres?
  'Freies Griffende '+fmt(size.latch_free_end)+' mm · Druckhöhe mit Achsrolle '+fmt(size.latch_print_height)+' mm · '+
  (size.latch_roof_gap>=0?'Abstand zur Dachkante '+fmt(size.latch_roof_gap):'Überstand über das Dach '+fmt(-size.latch_roof_gap))+' mm.'+
  (design.latch_thickness>1.4?' Ein stärkeres Blatt biegt sich schwerer und kann das Entriegeln erschweren. Zuerst eine Probe drucken.':''):'';
 $('insetInfo').textContent=size.latch_centres&&design.latch_inset>0?
  'Taschentiefe '+fmt(size.latch_sink)+' mm · Restwand '+fmt(size.latch_skin)+' mm · innen '+fmt(size.latch_pad)+' mm zusätzlicher Platzbedarf.':'';
 const shape=size.slope;
 if(shape){
  const open=data.design.lid_style==='open';
  $('shapeInfo').textContent=open?'Innenhöhe vorne links '+fmt(shape.front_height)+' mm · hinten rechts '+fmt(size.height)+' mm. Absenkung '+fmt(shape.drop)+' mm bei '+fmt(shape.angle)+'°.':'Vorne links · hinten rechts. '+fmt(shape.angle)+'° ergeben '+fmt(shape.drop)+' mm Absenkung. Unterteil vorne innen '+fmt(shape.front_height)+' mm. Deckel innen vorne '+fmt(shape.front_lid)+' mm und hinten '+fmt(shape.rear_lid)+' mm. Fuge '+fmt(shape.gap)+' mm.';
  const svg=$('shapePreview'), depth=size.shell_depth, roof=open?0:shape.rear_lid+(size.roof??design.lid_thickness);
  svg.removeAttribute('hidden');svg.replaceChildren();
  svg.setAttribute('viewBox',[0,0,depth,roof+size.floor+size.height+shape.gap].join(' '));
  const line=shape.points.map(([y,z])=>[Math.max(0,Math.min(depth,y+depth/2)),z+roof]);
  for(const [top,fill] of [[true,'#b3d4bc'],[false,'#337568']]){
   if(top&&open)continue;
   const poly=document.createElementNS(ns,'polygon'),end=top?0:roof+size.floor+size.height+shape.gap;
   poly.setAttribute('points',[[0,end],...line.map(([x,z])=>[x,z+(top?0:shape.gap)]),[depth,end]].join(' '));
   poly.setAttribute('fill',fill);svg.append(poly);
  }
 }
 const r=data.rim;
 $('rimInfo').textContent=r?`Profilhöhe ${fmt(r.rim_profile_height)} mm · Rastüberdeckung ${fmt(r.rim_retention)} mm · Fugenwert ${fmt(shape?.gap??(design.lid_style==='hinged'?joint:0))} mm${design.rim_construction==='recessed'?' · Außenfuge etwa '+fmt(shape?.gap??(design.lid_style==='hinged'?joint/2:0))+' mm · Zunge am Deckel':''}.`:'Der Schnapprand ist bei dieser Deckel- oder Verschlussart inaktiv.';
 const svg=$('layout');svg.replaceChildren();svg.setAttribute('viewBox',`${-size.width/2-2} ${-size.depth/2-2} ${size.width+4} ${size.depth+4}`);
 if(!data.leaves.some(r=>r.path===selected))selected=data.leaves[0].path;
 for(const r of data.leaves){
  const rect=document.createElementNS(ns,'rect');for(const[k,v]of Object.entries({x:r.x,y:-r.y-r.depth,width:r.width,height:r.depth}))rect.setAttribute(k,v);
  rect.setAttribute('role','button');rect.setAttribute('tabindex','0');rect.setAttribute('aria-label',`Fach ${r.path||'gesamt'}: ${r.width.toFixed(1)} mal ${r.depth.toFixed(1)} mm`);
  if(r.path===selected){rect.classList.add('selected');$('compartment').textContent=`Gewählt: ${r.width.toFixed(1)} × ${r.depth.toFixed(1)} mm freie Fachmaße`}
  const choose=event=>{
   if(busy||!valid)return;
   wall=null;
   if(event?.shiftKey&&design.partition_mode==='free'&&selected!==r.path){
    if(additional.has(r.path))additional.delete(r.path);else additional.add(r.path);
   }else{additional.clear();selected=r.path}
   drawPlan(data);
  };
  if(additional.has(r.path))rect.classList.add('selected');
  rect.addEventListener('click',choose);rect.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(e)}});svg.append(rect);
  const dimensions=`${r.width.toFixed(1)} × ${r.depth.toFixed(1)}`;
  if(r.width>=dimensions.length*1.8&&r.depth>=5){
   const text=document.createElementNS(ns,'text');text.setAttribute('x',r.x+r.width/2);text.setAttribute('y',-r.y-r.depth/2);text.setAttribute('text-anchor','middle');text.textContent=dimensions;svg.append(text);
  }
 }
 if(additional.size)$('compartment').textContent=(additional.size+1)+' Fächer gewählt';
 drawWalls(data);showCell(data);liveSketch(data);
}
// Convert an evenly spaced grid only on an explicit edit. Preserve clear edges,
// including the extra half wall at the two outside cells.
function editableGrid(data,path){
 const cells=data.leaves,t=design.divider;
 if(cells.length>32||cells.some(c=>Math.min(c.width,c.depth)<5-1e-8))return null;
 let focus='';
 function build(list,key){
  if(list.length===1){
   if(list[0].path===path)focus=key;
   return null;
  }
  const axis=list.some(c=>c.x!==list[0].x)?'x':'y';
  const dim=axis==='x'?'width':'depth';
  const starts=[...new Set(list.map(c=>c[axis]))].sort((a,b)=>a-b);
  const mid=starts[Math.floor(starts.length/2)];
  const end=Math.max(...list.map(c=>c[axis]+c[dim]));
  return {axis,ratio:(mid-t-starts[0])/(end-t-starts[0]),
   first:build(list.filter(c=>c[axis]<mid),key+'a'),
   second:build(list.filter(c=>c[axis]>=mid),key+'b')};
 }
 const tree=build(cells,'');
 return {tree,focus};
}
function showCell(data){
 const panel=$('cellTools'),regular=design.partition_mode==='regular';
 panel.hidden=true;
 if(wall||additional.size||data.leaves.length<2)return;
 const cell=data.leaves.find(c=>c.path===selected);
 const plan=regular?editableGrid(data,selected):{tree:design.tree,focus:selected};
 if(!plan){
  $('compartment').textContent+=' · Freie Maße benötigen höchstens 32 Fächer mit mindestens 5 mm je Seite.';
  return;
 }
 panel.hidden=false;
 const {size}=data,t=design.divider;
 const inputs=[$('cellWidth'),$('cellDepth'),$('cellHeight')];
 const [width,depth,height]=inputs;
 const clean=n=>Number(n.toFixed(8));
 // The last split on each axis controls the clear dimension. Keep only the
 // closest boundary on each side when assigning shared wall heights.
 const bounds={},axes={},span={x:size.width,y:size.depth};
 let node=plan.tree;
 for(const side of plan.focus){
  const axis=node.axis,free=span[axis]-t,first=side==='a';
  bounds[axis+side]=node;
  axes[axis]={node,free,first};
  span[axis]=free*(first?node.ratio:1-node.ratio);
  node=first?node.first:node.second;
 }
 const heights=new Set(Object.values(bounds).map(n=>clean(n.height??size.divider_height)));
 width.value=clean(cell.width);depth.value=clean(cell.depth);
 width.disabled=!axes.x;depth.disabled=!axes.y;
 height.value=heights.size===1?[...heights][0]:'';
 const initial=inputs.map(i=>i.value);
 $('cellApply').textContent=regular?'Als freie Teilung übernehmen':'Fachmaße übernehmen';
 $('cellHint').textContent=[
  axes.x?'Bewegliche Wand '+(axes.x.first?'rechts':'links')+'.':'Breite durch Box vorgegeben.',
  axes.y?'Bewegliche Wand '+(axes.y.first?'hinten':'vorne')+'.':'Länge durch Box vorgegeben.',
  regular?'Beim Übernehmen wird das Raster zur freien Aufteilung.':'',
  size.slope?.drop?'Die Schräge begrenzt die tatsächliche Höhe.':''
 ].join(' ');
 const error=$('cellError');
 error.textContent='';
 function change(apply){
  if(busy||!valid||wall||layout!==data)return;
  error.textContent='';
  const edits=new Map();
  for(const [i,axis] of ['x','y'].entries()){
   const input=inputs[i],a=axes[axis];
   if(!a||input.value===initial[i])continue;
   const mm=input.valueAsNumber;
   if(!Number.isFinite(mm)||mm<5||mm>a.free-5+1e-8){
    error.textContent=(i?'Länge':'Breite')+' zwischen 5 und '+clean(a.free-5)+' mm wählen.';break;
   }
   edits.set(a.node,a.first?mm/a.free:1-mm/a.free);
  }
  const z=height.valueAsNumber,custom=height.value!==initial[2];
  const limit=size.height-(design.lid_style==='flat'&&!(design.base_style==='gridfinity'&&design.height_mode!=='total')?design.lip_depth+design.lid_clearance:0);
  if(custom&&(!Number.isFinite(z)||z<.1||z>limit))error.textContent='Wandhöhe zwischen 0,1 und '+clean(limit)+' mm wählen.';
  const walls=[],shared=new Set(Object.values(bounds));
  function rebuild(n,x,y,w,d){
   if(Math.min(w,d)<5-1e-8)error.textContent='Jedes Nachbarfach braucht mindestens 5 mm pro Seite.';
   if(!n)return null;
   const next={...n,ratio:edits.get(n)??n.ratio};
   if(custom&&shared.has(n))next.height=z;
   const vertical=n.axis==='x',a=((vertical?w:d)-t)*next.ratio,h=next.height??size.divider_height;
   walls.push(vertical?[x+a,y,t,d,h]:[x,y+a,w,t,h]);
   next.first=vertical?rebuild(n.first,x,y,a,d):rebuild(n.first,x,y,w,a);
   next.second=vertical?rebuild(n.second,x+a+t,y,w-a-t,d):rebuild(n.second,x,y+a+t,w,d-a-t);
   return next;
  }
  const tree=rebuild(plan.tree,-size.width/2,-size.depth/2,size.width,size.depth);
  if(error.textContent){liveSketch(data);return}
  if(!apply){liveSketch({...data,walls},true);return}
  if(regular&&design.tree&&!confirm('Die bisherige freie Aufteilung durch dieses Raster ersetzen?'))return;
  editTree('',tree,plan.focus,[['',tree]],regular);
 }
 for(const i of inputs){
  i.oninput=()=>change(false);
  i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();change(true)}};
 }
 $('cellApply').onclick=()=>change(true);
 $('cellReset').onclick=()=>{showCell(data);liveSketch(data)};
}
function split(axis){
 if(!valid||busy||design.partition_mode!=='free')return;
 const text=$('ratio').value.trim().replaceAll(',','.');
 const values=text.split(':').map(Number);
 const exact=/^([0-9]+(?:[.][0-9]+)?) *mm$/i.exec(text);
 if(!exact&&(values.length!==2||values.some(v=>!Number.isFinite(v)||v<=0))){
  status.textContent='Bitte ein Verhältnis wie 2:3 oder ein Maß wie 45 mm eingeben.';return;
 }
 const changes=[selected,...additional].map(path=>{
  const leaf=layout.leaves.find(r=>r.path===path);
  const free=(axis==='x'?leaf.width:leaf.depth)-design.divider;
  const ratio=exact?Number(exact[1])/free:values[0]/(values[0]+values[1]);
  return [path,{axis,ratio,first:null,second:null}];
 });
 editTree(selected,null,selected+'a',changes);
}
$('splitX').onclick=()=>split('x');$('splitY').onclick=()=>split('y');
$('clear').onclick=()=>editTree('',null,'');
// Numeric inputs also emit change on blur after the live preview has finished.
let lastNumeric;
form.addEventListener('change',event=>{
 if(lastNumeric===event.target){lastNumeric=null;return}
 if(event.target.name==='partition_mode'){selected='';wall=null;page('plan')}
 update();
});
let editTimer;
form.addEventListener('input',event=>{
 lastNumeric=event.target.type==='number'?event.target:null;
 ++generation;invalidate();buttons();clearTimeout(editTimer);
 editTimer=setTimeout(()=>update(false,true,true),180);
});
$('sample').onclick=()=>{
 if(!valid||busy)return;
 const probe={...layout.design,latch_amount:1,measure_from:'inside',width:Math.min(70,layout.size.width),
  depth:Math.min(50,layout.size.depth),height:Math.min(30,layout.size.height),
  handle:false,partition_mode:'off',tree:null};
 calculate(['body','lid',...(probe.closure==='latch'?['latch']:[])],probe);
};
let previewTimer,previewJob;
function stopPreview(){
 clearTimeout(previewTimer);
 previewJob?.abort();
 previewJob=null;
}
function schedulePreview(template=false){
 const mode=$('autoPreview').value;
 if(!valid||mode==='manual'||(!template&&mode!=='live'))return;
 stopPreview();
 const job=previewJob=new AbortController();
 const result=layout;
 status.textContent=template?'Vorlage geladen. 3D-Modell wird vorbereitet …':'Entwurf geändert. 3D-Vorschau folgt …';
 previewTimer=setTimeout(()=>{
  if(job.signal.aborted||layout!==result||!valid)return;
  if(busy){previewJob=null;status.textContent='Modell bei Bedarf neu berechnen.';return}
  calculate(modelParts(result.design),null,job.signal);
 },template?50:1100);
}
$('autoPreview').onchange=()=>{
 if(previewJob){stopPreview();status.textContent='Automatische Berechnung gestoppt.'}
 if(!busy&&valid&&!Object.keys(files).length)schedulePreview();
};
$('exportSTL').onclick=()=>{
 const links=Array.from($('downloads').children);
 if(!links.length||$('zip').disabled)return;
 if(links.length===1){links[0].click();return}
 $('exportParts').replaceChildren(...links.map(a=>a.cloneNode(true)));
 $('exportTitle').textContent=savedPrint?'STL exportieren':'Probe exportieren';
 $('exportDialog').showModal();
};
$('exportZip').onclick=()=>$('zip').click();
function modelParts(design){
 const grid=design.base_style==='gridfinity',openGrid=grid&&design.height_mode!=='total';
 const high=!openGrid&&['hinged','loose'].includes(design.lid_style);
 const wanted=['body'];
 if(!openGrid&&design.lid_style!=='open')wanted.push('lid');
 if(high&&design.closure==='latch')wanted.push('latch');
 if(!grid&&design.handle)wanted.push('handle');
 return wanted;
}
form.onsubmit=e=>{e.preventDefault();read();calculate(modelParts(design))};
async function calculate(wanted,probe=null,signal=null){
 const automatic=!!signal;
 if(busy||(!automatic&&!check()))return;
 if(!automatic){clearTimeout(editTimer);read();++generation;invalidate();setBusy(true)}
 const snapshot=structuredClone(probe??(automatic?layout.design:design));
 let phase='',timer;
 if(!automatic)$('cancel').hidden=false;
 try{
  const result=automatic?layout:await local('layout',snapshot);
  if(!automatic)draw(probe?layout:result);
  const started=Date.now();
  timer=setInterval(()=>{if(!signal?.aborted)status.textContent=phase+' · '+Math.floor((Date.now()-started)/1000)+' s'},1000);
  signal?.addEventListener('abort',()=>clearInterval(timer),{once:true});
  const pair=result.pip&&wanted.includes('body');
  if(result.seal&&wanted.includes('body'))wanted=[...wanted,'seal'];
  if(pair)wanted=['pip',...wanted];
  const printable={},rendered={};
  for(const part of wanted){
   const name=parts[part].name;phase=status.textContent=`${name} wird berechnet …`;
   const bytes=await local(part,snapshot,signal);
   if(signal?.aborted)return;
   rendered[part]=bytes;
   if(!pair||!['body','lid'].includes(part))printable[part]=bytes;
  }
  files=rendered;
  for(const [part,bytes] of Object.entries(printable)){
   const name=parts[part].name;
   const url=URL.createObjectURL(new Blob([bytes],{type:'model/stl'}));urls.push(url);
   const a=document.createElement('a');a.href=url;a.download=`Boxwerk-Free-${part}.stl`;a.className='download';a.textContent=`${name} STL herunterladen`;$('downloads').append(a);
  }
  show.load?.(files,result);hasPreview=true;
  $('viewAll').disabled=!files.body;
  selectPart(files.body?'all':wanted[0]);if(!automatic)page('model');
  $('viewPip').hidden=!pair;
  $('explode').closest('label').hidden=!!pair;
  preparePrint(printable,result,!!probe);
  if(!probe)savedPrint=printable;
  attachTextures(printable,result);
  if($('previewInfo'))$('previewInfo').textContent='Vorschau und STL-Dateien gehören zum aktuellen Entwurf.';for(const [part,p] of Object.entries(parts))$(p.button).disabled=!files[part];
  if(probe){
   $('previewInfo').textContent='Passungsprobe '+probe.width+' × '+probe.depth+' mm · Entwurf unverändert.';
  }else if(!automatic)saveLocal(snapshot);
  $('exportSTL').disabled=false;
  $('exportSTL').title='Aktuelle Druckteile herunterladen';
  status.textContent='Fertig. Die STL-Dateien sind bereit.';
 }catch(e){
  if(signal?.aborted)return;
  invalidate();
  if((automatic||probe||e.message==='Berechnung abgebrochen.')&&layout){
   draw(layout);
   status.textContent=(automatic?'Vorschau konnte nicht berechnet werden. ':probe?'Kleine Probe ungeeignet. ':'')+e.message;
  }else problem(e.message);
 }finally{
  clearInterval(timer);
  if(automatic){if(previewJob?.signal===signal)previewJob=null}
  else{$('cancel').hidden=true;setBusy(false)}
 }
}
$('testHandle').onclick=()=>calculate(['handle_mounts','handle']);
for(const [part,p] of Object.entries(parts))$(p.button).onclick=()=>selectPart(part);
$('viewAll').onclick=()=>selectPart('all');
function selectPart(part){
 show.select?.(part);
 $('motion').hidden=part!=='all'||!files.lid;
 $('angleLabel').hidden=design.lid_style!=='hinged';
 $('badge').textContent=part==='all'?'Montage · keine Kollisionsprüfung':parts[part].name+' · Drucklage';
 for(const [id,p] of Object.entries(parts))$(p.button).setAttribute('aria-pressed',String(id===part));
 $('viewAll').setAttribute('aria-pressed',String(part==='all'));
}
async function initialise(){
 defaults=await local('defaults');
 installResetButtons();
 installExpertGroups();
 if('split_mode' in defaults){
  const name='Abgesenkter Deckel';
  projectButton('templates',name,()=>openProject(name,{...defaults,width:105,depth:120,corner:15,wall:3,height:70,split_mode:'angle',divider_mode:'percent',divider_percent:100,partition_mode:'regular',partition_columns:2,partition_rows:1,ribs:false,edge_bevel:1}));
 }else $('shapeGroup').hidden=true;
 if('wrap_corners' in defaults){
  const name='Umlaufende Streifen';
  projectButton('templates',name,()=>openProject(name,{...defaults,finish:'emboss',motif:'bands',period:10,relief:.7,wrap_corners:true,width:48,depth:36,wall:3,corner:7.5,height:26,lid_style:'open',ribs:false,edge_bevel:1,partition_mode:'off'}));
 }else form.elements.wrap_corners.closest('label').hidden=true;
 if(!('finish' in defaults)){
  for(const b of $('templates').children)if(['Holzmaserung','Voronoi','Japandi','Wabenbox'].includes(b.textContent))b.hidden=true;
 }
 if('pip_outset' in defaults){
  const sealName='TPU-Dichtung · Print-in-Place';
  if('seal' in defaults)projectButton('templates',sealName,()=>openProject(sealName,{...defaults,width:70,depth:50,height:30,lid_height:30,hinge_style:'pip',closure:'latch',seal:true,ribs:true,lid_ribs:true,hinge_end_bevel:.2,edge_bevel:1.2,partition_mode:'off'}));
  const name='Print-in-Place';
  const closedName='Print-in-Place · umlaufender Rand';
  projectButton('templates',closedName,()=>openProject(closedName,{...defaults,width:70,depth:50,height:30,lid_height:30,hinge_style:'pip',hinge_closed_rim:true,hinge_closed_position:'joined',ribs:true,lid_ribs:true,hinge_end_bevel:.2,edge_bevel:1.2,partition_mode:'off'}));
  projectButton('templates',name,()=>openProject(name,{...defaults,width:70,depth:50,height:30,lid_height:30,hinge_style:'pip',hinge_closed_rim:false,ribs:true,lid_ribs:true,hinge_end_bevel:.2,edge_bevel:1.2,partition_mode:'off'}));
 }else form.elements.hinge_style.querySelector('[value="pip"]')?.remove();
 setupGallery();guidance(form);
 fill(defaults);
 await update(false);

}
$('new').onclick=()=>{if(defaults&&!busy){selected='';wall=null;revision=null;$('project').value='Boxwerk-Free';$('search').value='';fill(defaults);update();page('model')}};
initialise().then(()=>setBusy(false)).catch(e=>{status.textContent='Entwurf konnte nicht gestartet werden: '+e.message});

// The local worker validates the whole edited tree before it replaces the current plan.
async function editTree(path,replacement,focus,changes=[[path,replacement]],convert=false){
 if(!valid||busy||design.partition_mode!==(convert?'regular':'free'))return;
 const candidate=structuredClone(design);
 if(convert)candidate.partition_mode='free';
 for(const [target,value] of changes){
  let parent=candidate,key='tree';
  for(const step of target){parent=parent[key];key=step==='a'?'first':'second'}
  parent[key]=value;
 }
 ++generation;setBusy(true);
 try{
  const result=await local('layout',candidate);
  invalidate();selected=focus;wall=null;fill(result.design);draw(result);saveLocal(design);
  status.textContent='Aufteilung übernommen.';schedulePreview();
 }catch(e){status.textContent=e.message;$('cellError').textContent=e.message;liveSketch(layout)}
 finally{setBusy(false)}
}
function moveWall(mm){
 if(!wall||!Number.isFinite(mm)||mm<5||mm>wall.span-5){
  status.textContent='Auf beiden Seiten müssen mindestens 5 mm bleiben.';return;
 }
 const replacement={...wall.node,ratio:mm/wall.span};
 if($('ownHeight').value==='')delete replacement.height;
 else replacement.height=Number($('ownHeight').value);
 editTree(wall.path,replacement,wall.path+'a');
}
$('setMm').onclick=()=>moveWall(Number($('mm').value));
$('equal').onclick=()=>moveWall(wall.span/2);
$('merge').onclick=()=>editTree(wall.path,null,wall.path);
function drawWalls(data){
 const svg=$('layout');$('wallTools').hidden=true;
 if(design.partition_mode!=='free'){wall=null;return}
 let index=0;
 function visit(node,path,x,y,w,h){
  if(!node)return;
  const wallIndex=index;
  const [left,top,width,height]=data.walls[index++];
  const horizontal=node.axis==='y',span=(horizontal?h:w)-design.divider,start=horizontal?y:x;
  const rect=document.createElementNS(ns,'rect');
  for(const [key,v] of Object.entries({x:left,y:-top-height,width,height,tabindex:0,role:'button','aria-label':'Wand '+(index)+' bearbeiten'}))rect.setAttribute(key,v);
  rect.classList.add('wall',horizontal?'row':'column');svg.append(rect);
  const arrow=document.createElementNS(ns,'path');
  arrow.setAttribute('class','moveArrow');
  arrow.setAttribute('d','M-4 0H4 M-2 -2L-4 0L-2 2 M2 -2L4 0L2 2');
  svg.append(arrow);
  function placeArrow(delta=0){
   const scale=2/(svg.getScreenCTM()?.a||1);
   arrow.setAttribute('transform',`translate(${left+width/2+(horizontal?0:delta)} ${-top-height/2-(horizontal?delta:0)}) rotate(${horizontal?90:0}) scale(${scale})`);
  }
  rect.onpointerenter=()=>placeArrow();
  rect.onfocus=()=>placeArrow();
  function choose(){
   if(busy)return;
   $('cellTools').hidden=true;additional.clear();wall={node,path,span,index:wallIndex};liveSketch(data);$('wallTools').hidden=false;
   $('wallLabel').firstChild.textContent=(horizontal?'Freie Tiefe vorne':'Freie Breite links')+' (mm)';
   $('ownHeight').placeholder=fmt(data.size.divider_height)+' mm';
   $('ownHeight').value=node.height??'';$('mm').value=Number((span*node.ratio).toFixed(8));$('mm').max=span-5;
   $('merge').textContent=node.first||node.second?'Teilung samt Unterteilungen aufheben':'Teilung aufheben';
   svg.querySelector('.active')?.classList.remove('active');rect.classList.add('active');
  }
  if(wall?.path===path)choose();
  rect.onkeydown=e=>{
   if(busy)return;
   if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}
   const keys=horizontal?['ArrowDown','ArrowUp']:['ArrowLeft','ArrowRight'];
   if(keys.includes(e.key)){
    e.preventDefault();choose();
    moveWall(span*node.ratio+(e.key===keys[0]?-1:1)*(e.shiftKey?1:.1));
   }
  };
  rect.onpointerdown=e=>{
   if(busy)return;
   choose();rect.setPointerCapture(e.pointerId);
   rect.classList.add('moving');placeArrow();
   const origin=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
   const attr=horizontal?'y':'x',initial=rect.getAttribute(attr);
   rect.onpointermove=ev=>{
    if(!rect.hasPointerCapture(ev.pointerId))return;
    const pos=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const mm=Math.min(span-5,Math.max(5,span*node.ratio+(horizontal?-1:1)*(pos[attr]-origin[attr])));
    $('mm').value=mm.toFixed(2);rect.setAttribute(attr,horizontal?-start-mm-height:start+mm);placeArrow(mm-span*node.ratio);previewWall();
   };
   function release(){rect.classList.remove('moving');rect.setAttribute(attr,initial);placeArrow()}
   rect.onpointercancel=()=>{release();choose()};
   rect.onpointerup=()=>{
    const changed=rect.getAttribute(attr)!==initial;release();
    if(changed)moveWall(Number($('mm').value));else liveSketch(data);
   };
  };
  const a=span*node.ratio,b=span-a;
  visit(node.first,path+'a',x,y,horizontal?w:a,horizontal?a:h);
  visit(node.second,path+'b',horizontal?x:left+width,horizontal?top+height:y,horizontal?w:b,horizontal?b:h);
 }
 visit(design.tree,'',-data.size.width/2,-data.size.depth/2,data.size.width,data.size.depth);
}

import {setupProjects} from './projects.js';
function projectButton(container,text,callback){
 const b=document.createElement('button');b.textContent=text;b.onclick=callback;
 $(container).append(b);return b;
}
async function openProject(name,d,date=null){
 if(busy)return;
 ++generation;setBusy(true);
 try{
  await loadIncoming(d.format==='boxwerk-free'?d:designFile(d),'Entwurf geöffnet.',name);
  revision=date?{date,name,snapshot:textureSnapshot(layout)}:null;
  $('project').value=name;$('library').close();page('model');schedulePreview(date===null);
  if(layout.size.grip){
   $('search').value='';filter();
   const group=$('gripInfo').closest('details');
   group.open=true;group.scrollIntoView({block:'nearest'});
  }else if(layout.size.magnets){
   $('search').value='';filter();
   const group=$('magnetSettings').closest('details');
   group.open=true;group.scrollIntoView({block:'nearest'});
  }else if(layout.size.latch_centres?.length>1){
   $('search').value='';filter();
   const group=$('latchSettings').closest('details');
   group.open=true;group.scrollIntoView({block:'nearest'});
  }else if(layout.size.pocket){
   $('search').value='';filter();$('fingerGroup').open=true;
   $('fingerGroup').scrollIntoView({block:'nearest'});
  }else if(layout.size.slope){
   $('search').value='';filter();$('shapeGroup').open=true;
   $('shapeGroup').scrollIntoView({block:'nearest'});
  }
 }catch(e){
  const note=$($('galleryPanel').hidden?'libraryNote':'galleryError');
  note.hidden=false;note.textContent=e.message;note.scrollIntoView({block:'nearest'});
 }
 finally{setBusy(false)}
}
for(const [name,preset] of Object.entries({
 'Magnetverschluss · rund 6 × 2 mm':{closure:'magnets',width:110,depth:80,height:60,corner:4.8,wall:3.2,guide:true,ribs:false,partition_mode:'off'},
 'Magnetverschluss · Quader zum Einkleben':{closure:'magnets',magnet_type:'box',Y_magnet_alignment:'outside',layers_over_magnet:0,connect_magnets:false,width:110,depth:80,height:60,corner:4.8,wall:3.2,guide:true,ribs:false,partition_mode:'off'},
 'Klappriegel · vier Federstege':{closure:'latch',latch_spring:true,latch_amount:2,latch_width:20,latch_length:25,latch_thickness:1.6,latch_chamfer:.2,extra_finger_clearance:4,latch_inset:2.4,ribs:false,wall:3.2,guide:true,width:136,depth:80,height:60,lid_height:25,partition_mode:'off'},
 'Fingerfreiraum · 4 mm':{closure:'latch',latch_amount:2,latch_width:20,latch_length:25,latch_thickness:1.6,latch_chamfer:.2,extra_finger_clearance:4,latch_inset:2.4,ribs:false,wall:3.2,guide:true,width:136,depth:80,height:60,lid_height:25,partition_mode:'off'},
 'Riegelpassung · 0,20 mm je Seite':{closure:'latch',latch_amount:2,latch_width:20,latch_length:25,latch_thickness:1.6,latch_chamfer:.2,latch_tolerance:.2,latch_joint_tolerance:-.1,latch_inset:2.4,ribs:false,wall:3.2,guide:true,width:136,depth:80,height:60,lid_height:25,partition_mode:'off'},
 'Riegelfase · 0,2 mm':{closure:'latch',latch_amount:2,latch_width:20,latch_length:25,latch_thickness:1.6,latch_chamfer:.2,latch_inset:2.4,ribs:false,wall:3.2,guide:true,width:136,depth:80,height:60,lid_height:25,partition_mode:'off'},
 'Lange Riegel · 25 mm':{closure:'latch',latch_amount:2,latch_width:20,latch_length:25,latch_thickness:1.6,latch_inset:2.4,ribs:false,wall:3.2,guide:true,width:136,depth:80,height:60,lid_height:25,partition_mode:'off'},
 'Versenkte Riegel · verstärkte Wand':{closure:'latch',latch_amount:2,latch_width:20,latch_gap:20,latch_inset:2.4,latch_back_wall:1.6,ribs:false,wall:3.2,guide:true,width:136,depth:80,height:60,partition_mode:'off'},
 'Doppelriegel · mit Führungsrand':{closure:'latch',latch_amount:2,latch_width:20,latch_gap:20,guide:true,width:136,depth:80,height:60,partition_mode:'off'},
 'Führungsrand · abgesenkter Deckel':{closure:'none',guide:true,width:84,depth:80,height:44,corner:4.8,split_mode:'angle',ribs:false,partition_mode:'off'},
 'Getrennte Radien · 14 außen, 17 innen':{radius_mode:'manual',outer_corner:14,corner:17,width:84,depth:80,height:40,split_mode:'angle',ribs:false,partition_mode:'off'},
 'Holz · bündiges Scharnier':{width:120,depth:80,height:40,corner:3,wall:3.2,split_mode:'angle',finish:'emboss',motif:'grain',ribs:true,lid_ribs:false,wrap_corners:false,hinge_closed_rim:false,hinge_compact_clearance:true},
 'Fächer mit Fase · geschlossener Rand':{width:70,depth:70,corner:9,height:46,wall:3,split_mode:'drop',front_drop:22,ribs:false,edge_bevel:1,partition_mode:'free',tree:{axis:'x',ratio:.4,first:{axis:'y',ratio:.5,first:null,second:null},second:null},divider_mode:'percent',divider_percent:100,divider_radius:3,divider_bevel:1.6,finger:true,finger_margin:2,tab_mode:'off',hinge_closed_rim:true,hinge_closed_position:'joined'},
 'Runde Fächer · Fingermulde':{width:70,depth:70,corner:9,height:46,wall:3,split_mode:'drop',front_drop:22,ribs:false,edge_bevel:1,partition_mode:'free',tree:{axis:'x',ratio:.4,first:{axis:'y',ratio:.5,first:null,second:null},second:null},divider_mode:'percent',divider_percent:100,divider_radius:3,finger:true,finger_margin:2,tab_mode:'off'},
 'Japandi · Fingermulde':{width:70,depth:70,corner:9,height:46,wall:3,split_mode:'drop',front_drop:22,finish:'emboss',motif:'japandi',detail:24,period:13.5,wrap_corners:true,ribs:false,edge_bevel:1,partition_mode:'off',finger:true,finger_margin:2},
 'Japandi · Deckel mit Lasche':{width:70,depth:70,corner:9,height:46,split_mode:'drop',front_drop:22,finish:'emboss',motif:'japandi',detail:24,period:13.5,wrap_corners:true,ribs:false,edge_bevel:1,partition_mode:'off',tab_mode:'custom',tab_reach:2.5,tab_angle:35,tab_fraction:.45,tab_margin:3,tab_bevel:.3},
 'Voronoi':{finish:'emboss',motif:'voronoi',period:11,relief:.7,wrap_corners:true,width:70,depth:50,height:30,lid_style:'open',ribs:false,edge_bevel:1},
 'Japandi':{finish:'emboss',motif:'japandi',period:13.5,relief:.65,wrap_corners:true,width:70,depth:50,height:30,lid_style:'open',ribs:false,edge_bevel:1},
 'Holzmaserung':{finish:'emboss',motif:'grain',turn_pattern:true,wrap_corners:true,width:70,depth:50,height:30,lid_style:'open',ribs:false,edge_bevel:1},
 'Waben · profiliert':{finish:'lattice',lattice:'hex3',width:70,depth:50,height:35,wall:3,corner:5,lid_style:'open',ribs:false,lining:.4,wrap_corners:true},
 'Diagonalgeflecht':{finish:'lattice',lattice:'weave3',width:70,depth:50,height:35,wall:3,corner:5,lid_style:'open',ribs:false,lining:.4,wrap_corners:true},
 'Gyroid · räumlich':{finish:'lattice',lattice:'gyro3',cell_pitch:14,cell_quality:5,width:70,depth:50,height:35,wall:3,corner:5,lid_style:'open',ribs:false,lining:.4,wrap_corners:true,time_limit:'10'},
 'Voronoi · offenes Gitter':{finish:'lattice',lattice:'voronoi',cell_pitch:12,strut:.3,cell_quality:5,width:70,depth:50,height:35,wall:3,corner:6,lid_style:'open',ribs:false,lining:0,overlay:false,wrap_corners:true,edge_bevel:1,partition_mode:'off'},
 'Korbgeflecht · offenes Gitter':{finish:'lattice',lattice:'basket',cell_pitch:12,strut:.3,cell_quality:5,width:70,depth:50,height:35,wall:3,corner:6,lid_style:'open',ribs:false,lining:0,overlay:false,wrap_corners:true,edge_bevel:1,partition_mode:'off'},
 'Asanoha · offenes Gitter':{finish:'lattice',lattice:'asanoha',cell_pitch:16,strut:.3,cell_quality:9,width:70,depth:50,height:35,wall:3,corner:6,lid_style:'open',ribs:false,lining:0,overlay:false,wrap_corners:true,edge_bevel:1,partition_mode:'off'},
 'Fischgrät · offenes Gitter':{finish:'lattice',lattice:'herringbone',cell_pitch:16,strut:.3,cell_quality:9,width:70,depth:50,height:35,wall:3,corner:6,lid_style:'open',ribs:false,lining:0,overlay:false,wrap_corners:true,edge_bevel:1,partition_mode:'off'},
 'Bambusgeflecht · offenes Gitter':{finish:'lattice',lattice:'bamboo',cell_pitch:14,strut:.3,cell_quality:9,width:70,depth:50,height:35,wall:3,corner:6,lid_style:'open',ribs:false,lining:0,overlay:false,wrap_corners:true,edge_bevel:1,partition_mode:'off'},
 'Langlöcher · abgerundet · offenes Gitter':{finish:'lattice',lattice:'slots',cell_pitch:12,strut:.3,cell_quality:9,width:70,depth:50,height:35,wall:3,corner:6,lid_style:'open',ribs:false,lining:0,overlay:false,wrap_corners:true,edge_bevel:1,partition_mode:'off'},
 'Wabenbox':{finish:'lattice',width:70,depth:50,height:30,lid_style:'open',ribs:false,edge_bevel:1},
 'Einfache Box':{lid_style:'open',ribs:false},
 'Rugged Box':{hinge_closed_rim:true,ribs:true,lid_ribs:true,edge_bevel:1.2},
 'Griff · innen einklipsen':{handle:true,carry_attachment:'snap',carry_position:'inside',carry_span_mode:'spacing',carry_mount_spacing:78,carry_section:7,width:136,height:60,closure:'latch',partition_mode:'off'},
 'Griff · außen einklipsen':{handle:true,carry_attachment:'snap',carry_position:'outside',carry_span_mode:'spacing',carry_mount_spacing:78,carry_section:7,width:136,height:60,closure:'latch',partition_mode:'off'},
 'Griff · verschrauben':{handle:true,carry_attachment:'screw',carry_position:'outside',carry_span_mode:'spacing',carry_mount_spacing:78,carry_section:7,width:136,height:60,closure:'latch',partition_mode:'off'},
 'Werkzeugkoffer':{handle:true,closure:'latch',hinge_mount:'offset',hinge_diameter:6.4,hinge_outset:6.4},
 'Sortierbox':{partition_mode:'regular'},
 'Schnappscharnier · bündig':{width:70,depth:50,corner:4,wall:3,height_mode:'total',total_height:40,hinge_style:'cone',hinge_spacing_mode:'reference',hinge_end_bevel:.2,closure:'none',ribs:false,tab_mode:'off'},
 'Rugged · enge Fuge':{height_mode:'rugged',width:70,depth:50,wall:3,height:36,lid_height:16,ribs:true,lid_ribs:true,rib_spacing:10,closure:'none',rim_joint_gap:.1,hinge_spacing_mode:'reference',hinge_closed_rim:false,tab_mode:'off'},
 'Gesamthöhe · Stift':{height_mode:'total',total_height:40,width:70,depth:50,wall:3,ribs:false,corner:4,hinge_spacing_mode:'reference',hinge_end_bevel:.2,closure:'none',hinge_closed_rim:false,tab_mode:'off'},
 'Gridfinity · Konusscharnier':{base_style:'gridfinity',height_mode:'total',wall:3,grid_z:8,lid_style:'hinged',hinge_style:'cone',hinge_spacing_mode:'reference',hinge_end_bevel:.2,closure:'rim',hinge_closed_rim:false,tab_mode:'off'},
 'Gridfinity · Print-in-Place':{base_style:'gridfinity',height_mode:'total',wall:3,grid_z:10,lid_style:'hinged',hinge_style:'pip',hinge_spacing_mode:'reference',hinge_end_bevel:.2,closure:'none',hinge_closed_rim:false,tab_mode:'off'},
 'Trennwände · halbe Innenhöhe':{height_mode:'total',total_height:40,width:70,depth:50,wall:3,lid_style:'open',closure:'none',partition_mode:'regular',partition_columns:1,partition_rows:1,divider_mode:'reference',divider_percent:50,divider:1.2},
 'Gridfinity · Trennwände':{base_style:'gridfinity',height_mode:'total',grid_x:2,grid_y:1,grid_z:6,grid_fill:true,wall:3,lid_style:'open',closure:'none',partition_mode:'regular',partition_columns:1,partition_rows:0,divider_mode:'reference',divider_percent:50,divider:1.6},
 'Gridfinity · Magnetfüße':{base_style:'gridfinity',height_mode:'total',grid_x:1,grid_y:1,grid_z:3,wall:3,lid_style:'open',closure:'none',grid_magnets:true,grid_magnet_layout:'reference',grid_pocket_profile:'round',grid_pry:true,grid_magnet_layers:0},
 'Gridfinity · verdeckte Magnete':{base_style:'gridfinity',height_mode:'total',grid_x:1,grid_y:1,grid_z:3,wall:3,lid_style:'open',closure:'none',grid_magnets:true,grid_magnet_layout:'reference',grid_pocket_profile:'round',grid_pry:false,grid_magnet_layers:2},
 'Gridfinity · Stapeldeckel':{base_style:'gridfinity',height_mode:'total',grid_stack:true,grid_z:6,wall:3,lid_style:'hinged',hinge_style:'pin',closure:'none',hinge_spacing_mode:'reference',hinge_closed_rim:false,tab_mode:'off'},
 'Gridfinity · stapelbar PIP':{base_style:'gridfinity',height_mode:'total',grid_stack:true,grid_z:10,wall:3,lid_style:'hinged',hinge_style:'pip',closure:'none',hinge_spacing_mode:'reference',hinge_closed_rim:false,tab_mode:'off'},
 'Gridfinity · Stiftdeckel':{base_style:'gridfinity',height_mode:'total',wall:3,lid_style:'hinged',hinge_style:'pin',closure:'none',hinge_spacing_mode:'reference',hinge_closed_rim:false,tab_mode:'off'},
 'Gridfinity':{base_style:'gridfinity'},
 'Individuell':{}
}))projectButton('templates',name,()=>openProject(name,{...defaults,...preset}));
setupProjects({
 allowLocal,button:projectButton,open:openProject,
 current(){
  if(!valid||busy)return null;
  const {width:w,depth:h}=layout.size;
  const cells=layout.leaves.map(r=>[r.x+w/2,r.y+h/2,r.width,r.depth]);
  return {design:layout.design,plan:{w,h,cells},files:savedPrint,labels:parts};
 },
 saved({name,date,design:stored}){
  if(!valid||JSON.stringify(stored)!==JSON.stringify(layout.design))return;
  revision={date,name,snapshot:textureSnapshot(layout)};
  if(files.body&&textureKey&&JSON.parse(textureKey)[1]===revision.snapshot){
   clearTextures();
   textureKey=JSON.stringify([revision.date,revision.snapshot]);
   $('transfer').replaceChildren();
   attachTextures(files.pip?{pip:files.pip}:files,layout);
  }
  $('project').value=name;$('project').oninput?.();saveLocal(layout.design);
 }
});

const profileKey='boxwerk-free.print-profiles.v1';
const fitFields=['lid_clearance','rim_clearance','rim_hold','rim_joint_gap','hinge_fit_extra','hinge_axial_gap','hinge_relief_gap','filament_bore_diameter','pin_extra_diameter','snap_clamp','snap_play','grid_magnet_clearance'];
const printFields=['material','nozzle','layer','bedX','bedY'];
function profiles(){
 if(!localEnabled)return [];
 const list=JSON.parse(localStorage.getItem(profileKey)||'[]');
 $('profiles').replaceChildren();
 for(const record of list){
  const {material,nozzle,layer}=record.settings;
  projectButton('profiles',material+' · '+nozzle+' / '+layer+' mm laden',()=>{
   if(busy||!valid)return;
   for(const k of printFields)$(k).value=record.settings[k];
   const next=structuredClone(design);
   for(const k of fitFields)next[k]=record.fit[k];
   fill(next);update();
   $('profileNote').textContent='Profil übernommen. Druckwerte im Slicer prüfen.';
  });
 }
 return list;
}
$('storeProfile').onclick=()=>{
 if(!valid||busy)return;
 if(printFields.some(k=>!$(k).value.trim()||!$(k).reportValidity())){
  $('profileNote').textContent='Bitte alle Druckwerte ausfüllen.';return;
 }
 try{
  if(!allowLocal())return;
  const list=profiles();
  list.push({settings:Object.fromEntries(printFields.map(k=>[k,$(k).value])),
             fit:Object.fromEntries(fitFields.map(k=>[k,design[k]]))});
  localStorage.setItem(profileKey,JSON.stringify(list));profiles();
  $('profileNote').textContent='Profil in diesem Browser gespeichert.';
 }catch{$('profileNote').textContent='Profil konnte nicht gespeichert werden.'}
};
try{profiles()}catch{$('profileNote').textContent='Profile nicht verfügbar.'}


for(const [trigger,target] of [['alphaBadge','alphaInfo'],['feedback','alphaInfo']]){
 $(trigger).onclick=()=>{const dialog=$(target);dialog.showModal();dialog.scrollTop=0};
}
function showInfoLink(){
 if(['#impressum','#datenschutz'].includes(location.hash)){
  location.replace('./'+location.hash.slice(1)+'.html');
 }else if(location.hash==='#feedback'){
  document.querySelector('dialog[open]')?.close();
  $('feedback').click();
  window.history.replaceState(null,'',location.pathname);
 }
}
window.addEventListener('hashchange',showInfoLink);
showInfoLink();
