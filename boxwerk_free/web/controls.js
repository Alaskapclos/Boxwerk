// SPDX-License-Identifier: AGPL-3.0-only
// Inactive fields retain their original value in the saved design.
export function syncControls(design,form,$,busy,valid){
 const grid=design.base_style==='gridfinity',total=design.height_mode==='total',style=grid&&!total?'open':design.lid_style, flat=style==='flat', hinged=style==='hinged', high=hinged||style==='loose';
 const patterned='finish' in design&&!grid&&design.finish!=='smooth', lattice=patterned&&design.finish==='lattice';
 const relief=patterned&&(!lattice||design.overlay),grain=relief&&['grain','grain_classic'].includes(design.motif);
 const enable=(names,on)=>{for(const n of names.split(' '))form.elements.namedItem(n).disabled=!on};
 enable('finish','finish' in design&&!grid);
 enable('lattice cell_pitch strut lining cell_quality overlay',lattice);
 enable('motif turn_pattern detail',relief);
 enable('period',relief&&!grain);
 enable('relief',patterned&&!['grain','grain_classic'].includes(design.motif));
 enable('grain_depth',patterned&&['grain','grain_classic'].includes(design.motif));
 enable('grain_strength grain_pitch',grain);
 enable('wall_share',patterned);
 enable('match_lid',patterned&&high);
 enable('wrap_corners',patterned&&'wrap_corners' in design);
 $('surfaceNote').hidden=!patterned;
 const regular=design.partition_mode==='regular', free=design.partition_mode==='free';
 for(const label of form.querySelectorAll('.regular-partition')){
  label.hidden=!regular;
  label.querySelector('input').disabled=!regular;
 }
 const wallsActive=free||(regular&&(design.partition_columns>0||design.partition_rows>0));
 for(const name of ['divider','divider_mode','divider_radius','divider_bevel'])form.elements.namedItem(name).disabled=!wallsActive;
 form.elements.divider_height.disabled=!wallsActive||design.divider_mode!=='mm';
 const referenceNote=$('dividerReference');
 if(referenceNote)referenceNote.hidden=!wallsActive||design.divider_mode!=='reference';
 form.elements.divider_percent.disabled=!wallsActive||!['percent','reference'].includes(design.divider_mode);
 $('freePartitionTools').hidden=!free;
 for(const id of ['ratio','splitX','splitY','clear'])$(id).disabled=busy||!free||!valid;
 $('partitionNote').textContent=regular
  ? `${design.partition_columns+1} Spalten × ${design.partition_rows+1} Reihen. Die Wandachsen haben gleichmäßigen Abstand.`
  : free?'Vorne ist unten, hinten ist oben. Fach wählen oder Wand anklicken und verschieben.':'Die Box hat einen durchgehenden Innenraum.';
 for(const n of ['measure_from','width','depth','height','floor','edge_bevel','lid_style','ribs','handle'])form.elements.namedItem(n).disabled=grid;
 enable('corner',design.radius_mode!=='outside'&&(!grid||design.radius_mode==='manual'));
 enable('outer_corner',!grid&&design.radius_mode!=='inside');
 form.elements.namedItem('corner').max='250';
 const outside=design.measure_from==='outside';
 $('widthLabel').textContent=outside?'Schalenbreite außen (mm)':'Innenbreite (mm)';
 $('depthLabel').textContent=outside?'Schalentiefe außen (mm)':'Innentiefe (mm)';
 $('shellSize').hidden=grid;
 const footActive=!grid&&design.ribs&&design.rib_transition!=='straight';
 enable('rib_foot',footActive);
 $('ribFootHelp').hidden=!footActive;
 for(const n of ['rib_depth','rib_width','rib_spacing','rib_transition'])form.elements.namedItem(n).disabled=grid||!design.ribs;
 for(const n of ['grid_x','grid_y','grid_z','grid_fill','grid_stack','grid_magnets','grid_line_width','grid_layer_height'])form.elements.namedItem(n).disabled=!grid;
 form.elements.namedItem('grid_bridge').disabled=!grid||!design.grid_fill;
 form.elements.namedItem('grid_stack_height').disabled=!grid||!design.grid_stack;
 if('grid_pocket_profile' in design)enable('grid_pocket_profile',grid&&design.grid_magnets&&design.grid_pry);
 for(const n of ['grid_magnet_diameter','grid_magnet_height','grid_magnet_clearance','grid_magnet_layers','grid_magnet_layout','grid_pry'])form.elements.namedItem(n).disabled=!grid||!design.grid_magnets;
 for(const n of ['lip_depth','lid_clearance'])form.elements.namedItem(n).disabled=!flat;
 const pip=hinged&&design.hinge_style==='pip';
 const shape='split_mode' in design, open=style==='open'&&!grid;
 const mode=open?design.open_split_mode:design.split_mode;
 const sloped=shape&&!grid&&(high||open)&&mode!=='level';
 enable('open_split_mode',open&&'open_split_mode' in design);
 enable('split_mode',shape&&high&&!grid);
 enable('front_land rear_land front_curve rear_curve',sloped);
 enable('split_dividers',sloped&&high);
 enable('rear_offset',high&&(sloped||total)&&!pip);
 enable('split_angle',sloped&&mode==='angle');
 enable('front_drop',sloped&&mode==='drop');
 $('offsetLabel').textContent=hinged?'Höhenversatz am Scharnier (mm)':'Deckel-Innenhöhe hinten (mm)';
 form.elements.namedItem('lid_height').disabled=total||!high||pip||sloped;
 for(const name of ['pip_outset','pip_separation','pip_nozzle','pip_layer'])
  form.elements.namedItem(name).disabled=!pip||(name==='pip_layer'&&design.height_mode!=='rugged'&&!sloped&&design.closure!=='rim');
 $('pipInfo').hidden=!pip;
 form.elements.namedItem('lid_thickness').disabled=total||style==='open';
 form.elements.namedItem('lid_ribs').disabled=!high||!design.ribs;
 form.elements.namedItem('hinge_style').disabled=!hinged;
 const metal=hinged&&design.hinge_style==='pin'&&design.hinge_pin==='metal';
 enable('metal_count metal_length metal_diameter metal_clearance',metal);
 $('metalInfo').hidden=!metal;
 const adjustable=metal||hinged&&design.hinge_style==='pin'&&design.hinge_mount!=='legacy';
 const closedAvailable=!grid&&(adjustable||pip)&&design.closure==='rim'&&design.rim_construction==='recessed';
 form.elements.namedItem('hinge_closed_rim').disabled=!closedAvailable;
 const closed=closedAvailable&&design.hinge_closed_rim;
 form.elements.namedItem('hinge_closed_position').disabled=!closed;
 if(pip&&closed&&design.hinge_closed_position==='joined')
  form.elements.namedItem('pip_outset').disabled=true;
 const cone=hinged&&design.hinge_style==='cone', tune=adjustable||pip||cone;
 form.elements.namedItem('hinge_spacing_mode').disabled=metal||!tune;
 form.elements.namedItem('hinge_length_target').disabled=metal||!tune||design.hinge_spacing_mode==='pitch';
 form.elements.namedItem('hinge_fit_extra').disabled=!tune;
 form.elements.namedItem('hinge_mount').disabled=metal||!hinged||design.hinge_style!=='pin';
 form.elements.namedItem('hinge_diameter').disabled=!tune;
 form.elements.namedItem('hinge_end_bevel').disabled=!tune;
 const compactAvailable=!metal&&adjustable&&!closed&&!design.seal&&design.hinge_mount==='integrated';
 enable('hinge_compact_clearance',compactAvailable);
 form.elements.namedItem('hinge_relief_gap').disabled=!tune;
 form.elements.namedItem('hinge_relief_angle').disabled=!adjustable&&!cone;
 form.elements.namedItem('hinge_outset').disabled=metal||closed||!adjustable||design.hinge_mount!=='offset';
 $('hingeInfo').textContent=!hinged||design.hinge_style!=='pin'?'Die Anbindung und der Rollendurchmesser gehören zum Stiftscharnier.':design.hinge_mount==='legacy'?'Die Rollen haben bei Filament 6,4 mm Durchmesser, bei Metall 8 mm. Der Abstand zur Wand ist fest vorgegeben.':design.hinge_mount==='integrated'?'Die Rollen schließen mit der Rückwand ab. Mit der Standardfreistellung ist etwa 100° Öffnung geprüft. Zusätzlicher Freiraum kann mehr Bewegung ermöglichen; der Freistellwinkel ist keine Öffnungszusage. Beide Hälften neu berechnen und zusammen verwenden.':'Ausladung ist die hinterste Rollenkante ab Wandaußenfläche. 0 mm entspricht der integrierten Achslage. Mehr Ausladung schafft Platz zum Öffnen. Mit 4,6-mm-Rollen und 2-mm-Rippen sind 5,55 mm bis 180° geprüft. Größere Rollen oder Rippen brauchen mehr Ausladung. Größere Rollen allein garantieren keine höhere Traglast.';
 if(compactAvailable&&design.hinge_compact_clearance)$('hingeInfo').textContent='Die Wand folgt den Rollen enger. Die Standardmaße sind bis 100° Öffnung geprüft. Das Drehspiel und der Abstand zwischen den Rollen bleiben einstellbar. Für größere Aussparungen „Schmale Spalte“ ausschalten. Beide Teile neu berechnen.';
 if(closed)$('hingeInfo').textContent=design.hinge_closed_position==='joined'
  ? 'Die Rollen gehen direkt in die äußere Randzone über. Der umlaufende Rand und der nach außen führende Filamentzugang bleiben frei. Box und Deckel gemeinsam neu berechnen.'
  : 'Die Rollen sitzen mit kurzen schrägen Ansätzen außen am umlaufenden Rand. Der Filamentzugang zeigt nach außen. Box und Deckel gemeinsam neu berechnen.';
 if(closed&&design.hinge_pin==='m3')$('hingeInfo').textContent='Durchgehender Rand mit Metallstab. Beide Hälften gemeinsam neu berechnen.';
 form.elements.namedItem('hinge_pin').disabled=!hinged||design.hinge_style!=='pin';
 for(const n of ['hinge_segment_size','hinge_axial_gap'])form.elements.namedItem(n).disabled=!hinged;
 form.elements.namedItem('hinge_segment_size').disabled=metal||!hinged||(tune&&design.hinge_spacing_mode!=='pitch');
 if(metal)$('hingeInfo').textContent='Gerade, beidseitig offene Bohrungen. Die Rollen werden bei Bedarf für die Bohrung vergrößert. Die Automatik verteilt bis zu drei Scharniere auf der geraden Rückwand.';
 const pinActive=hinged&&design.hinge_style==='pin';
 form.elements.namedItem('pin_extra_diameter').disabled=metal||!pinActive;
 const pinBase=metal?design.metal_diameter:design.hinge_pin==='m3'?3.5:design.filament_bore_diameter;
 const pinExtra=metal?design.metal_clearance:(design.pin_extra_diameter??0);
 const mm=value=>Number(value).toLocaleString('de-DE',{minimumFractionDigits:2});
 $('pinBoreInfo').hidden=!pinActive;
 $('pinBoreInfo').textContent=pinActive?'Stiftkanal Ø '+mm(pinBase+pinExtra)+' mm · Grundmaß '+mm(pinBase)+' mm + '+mm(pinExtra)+' mm für Deckel und Unterteil.':'';
 for(const n of ['filament_bore_diameter','filament_bend','filament_direction'])form.elements.namedItem(n).disabled=!hinged||design.hinge_style!=='pin'||design.hinge_pin!=='filament';
 for(const n of ['snap_clamp','snap_play'])form.elements.namedItem(n).disabled=!hinged||!['snap','cone'].includes(design.hinge_style);
 form.elements.namedItem('closure').disabled=!high;
 const tabAvailable=high&&design.closure!=='latch';
 const tabCustom=tabAvailable&&design.tab_mode==='custom';
 $('openingChoice').hidden=!tabAvailable;
 const tongue=tabCustom||(design.tab_mode==='auto'&&design.closure==='rim'&&!design.finger);
 for(const [id,on] of Object.entries({useTab:tongue,usePocket:design.finger,useNeither:!tongue&&!design.finger})){
  $(id).disabled=busy||!tabAvailable;
  $(id).ariaPressed=String(on);
 }
 enable('finger',high);
 enable('finger_anchor finger_depth finger_height finger_margin finger_fraction finger_angle finger_bevel',tabAvailable&&design.finger);
 $('fingerNote').textContent=!tabAvailable?'Der Klappriegel belegt die Front. Die Mulde bleibt inaktiv und ihre Werte bleiben gespeichert.':
  design.finger?'Die Mulde ersetzt die automatische Lasche.':'Die Mulde erleichtert das Öffnen, ohne vorne überzustehen.';
 enable('tab_mode',high);
 enable('tab_anchor tab_margin tab_fraction tab_reach tab_gauge tab_angle tab_bevel',tabCustom);
 $('tabHelp').hidden=!tabCustom;
 $('tabInfo').textContent=!tabAvailable?'Beim Klappriegel bleibt die Lasche inaktiv. Die Einstellung bleibt gespeichert.':
  tabCustom?'Die Lasche sitzt mittig auf der Vorderseite.':
  design.tab_mode==='off'?'Der Deckel bleibt vorne ohne Lasche.':
  design.finger?'Die Fingermulde ersetzt die automatische Lasche.':
  design.closure==='rim'?'Mit fest dimensionierter Öffnungslasche.':'Ohne Schnapprand bleibt die automatische Lasche aus.';
 const magnetic=high&&design.closure==='magnets',disk=design.magnet_type==='cylinder';
 $('magnetSettings').hidden=!magnetic;
 enable('magnet_type Y_magnet_alignment magnet_tolerance minimum_magnet_gap magnet_array_width_factor magnet_chamfer layers_over_magnet connect_magnets',magnetic);
 enable('magnet_layer_height magnet_pause_helper',magnetic&&design.layers_over_magnet>0);
 enable('cylinder_height cylinder_diameter',magnetic&&disk);
 enable('box_height box_length box_depth',magnetic&&!disk);
 if(!valid)$('magnetInfo').textContent='';
 const hasLatch=high&&design.closure==='latch';
 $('latchSettings').hidden=!hasLatch;
 enable('latch_amount latch_width latch_overlap latch_inset latch_length latch_thickness latch_chamfer latch_tolerance latch_joint_tolerance extra_finger_clearance',hasLatch);
 enable('latch_spring',hasLatch);
 enable('latch_flexure_thickness latch_nozzle',hasLatch&&design.latch_spring);
 enable('latch_back_wall',hasLatch&&(design.latch_inset>0||design.extra_finger_clearance>0));
 if(!valid){$('springInfo').textContent='';$('insetInfo').textContent='';$('leverInfo').textContent='';$('bevelInfo').textContent='';$('fitInfo').textContent='';$('scoopInfo').textContent=''}
 enable('latch_gap',hasLatch&&design.latch_amount>1);
 if(hasLatch){
  const n=design.latch_amount,w=design.latch_width,g=design.latch_gap;
  const mm=x=>x.toLocaleString('de-DE',{maximumFractionDigits:2})+' mm';
  $('latchInfo').textContent=(n===1?'Ein Riegel mittig':n+' Riegel · Mittenabstand '+mm(w+g))+
   ' · Breite mit Lagern '+mm(n*w+(n-1)*g+2*(3.2+(design.latch_tolerance??.35)))+'. Alle Riegel sind in einer STL enthalten.';
 }
 const canSeal=!grid&&!cone&&high&&design.closure==='latch';
 const seal=canSeal&&design.seal;
 form.elements.namedItem('seal').disabled=!canSeal&&!(cone&&design.seal&&!grid);
 for(const name of ['seal_slot','seal_height','seal_squeeze','seal_play'])form.elements.namedItem(name).disabled=!seal;
 $('sealInfo').hidden=!seal;
 if(seal&&hinged){
  form.elements.namedItem('hinge_outset').disabled=true;
  form.elements.namedItem('pip_outset').disabled=true;
  $('hingeInfo').textContent='Die Rollen werden automatisch nach außen gesetzt, damit die Dichtungsnut frei bleibt. Die gewählte Anbindung bleibt gespeichert.';
 }
 const canGuide=!grid&&high&&!seal&&design.closure!=='rim';
 const guided=canGuide&&design.guide;
 enable('guide',canGuide);
 enable('guide_height guide_offset guide_play',guided);
 $('guideFields').hidden=!guided;
 $('guideInfo').textContent=!high?'Für den Führungsrand einen hohen Deckel auswählen.':
  seal?'Die TPU-Dichtung benötigt den Platz des Führungsrands.':
  !canGuide?'Für den Führungsrand Klappriegel oder „Ohne Verschluss“ wählen.':
  !guided?'Eine Stufe in der Boxwand führt den Deckel beim Schließen, ohne einzurasten.':
  (hinged?'Die Führung endet vor dem Scharnier. ':'Die Führung läuft um alle vier Seiten. ')+
  (design.guide_offset<0?'Negative Schräge kann beim Öffnen klemmen. Zuerst eine Probe drucken.':'Positive Schräge verjüngt die Spitze. Bei 0 mm bleibt die Führung gerade.');
 const rim=high&&design.closure==='rim';
 $('rimSideLabel').textContent=design.rim_construction==='recessed'?'Deckelzunge innen · ausschalten für außen':'Rastprofil auf die andere Wandseite legen';
 for(const n of ['rim_construction','rim_hold','rim_height_mode','rim_clearance','rim_inverted'])form.elements.namedItem(n).disabled=!rim;
 $('rimPreset').disabled=busy||!rim;
 form.elements.namedItem('rim_height').disabled=!rim||design.rim_height_mode!=='fixed';
 form.elements.namedItem('rim_height_factor').disabled=!rim||design.rim_height_mode!=='factor';
 form.elements.namedItem('rim_joint_gap').disabled=open||!total&&!sloped&&(!(rim||design.height_mode==='rugged')||!hinged);
 if('height_mode' in design){
  enable('total_height',total&&!grid);
  enable('build_nozzle build_layer',total);
  enable('lid_style',!grid||total);
  $('totalInfo').hidden=!total;
  if(total)enable('height floor lid_thickness pip_nozzle pip_layer grid_stack_height grid_line_width grid_layer_height magnet_layer_height latch_nozzle',false);
  if(grid)enable('guide seal hinge_closed_rim hinge_closed_position',false);
 }
 const activeGrip=!grid&&design.handle, clips=activeGrip&&design.carry_attachment==='snap';
 enable('handle_reach carry_attachment carry_position carry_span_mode carry_section carry_bore carry_clearance',activeGrip);
 enable('handle_width',activeGrip&&design.carry_span_mode==='width');
 enable('carry_mount_spacing',activeGrip&&design.carry_span_mode==='spacing');
 enable('carry_snap_arm',clips);
 enable('carry_pin_diameter carry_pin_length',clips&&design.carry_position==='inside');
 enable('carry_snap_clearance carry_snap_engagement',clips&&design.carry_position==='outside');
 if(!valid||!activeGrip)$('gripInfo').textContent='';
 $('sample').hidden=$('sampleHelp').hidden=!high;
 $('sample').disabled=busy||!valid;
 $('testHandle').disabled=busy||grid||!design.handle;
 $('calculate').textContent=grid&&!total?'Gridfinity-Box berechnen':style==='open'?'Offene Box berechnen':'Box und Deckel berechnen';
 $('lidInfo').textContent=grid&&!total?'Gridfinity: offene Box mit Rasterfuß. Deckel, Griff und Außenrippen sind inaktiv; ihre Werte bleiben für normale Boxen erhalten.':{open:'Die offene Box erhält keinen Deckel, Scharnieransatz oder Verschluss. Ein eingeschalteter Griff bleibt erhalten.',loose:design.closure==='rim'?'Der hohe Deckel ist vollständig abnehmbar. Der Schnapprand greift an allen vier Seiten; zum Öffnen den Deckel vorsichtig anheben. Die rundum geschlossene Passung zuerst an einer kleinen Probe prüfen.':'Der hohe Deckel ist vollständig abnehmbar und wird ohne Scharnierteile ausgegeben. Bei Klappriegel-Auswahl den Riegel vor dem Abheben lösen. Die Box am Griff oder Unterteil tragen.',flat:'Der flache Auflegedeckel hat eine Innenführung. Die Trennwände müssen dafür genügend Abstand zum Rand lassen.',hinged:'Der hohe Klappdeckel bleibt über das gewählte Scharnier mit der Box verbunden.'}[style];
 if(pip)$('lidInfo').textContent='Print-in-Place passt die Deckelinnenhöhe an die Außenhöhe des Unterteils an. Beim Scharnierwechsel gilt wieder die gespeicherte Deckelhöhe.';
 $('closedHingeInfo').hidden=!closedAvailable||!closed;
 $('hingeInfo').hidden=!cone&&(!hinged||design.hinge_style!=='pin');
 if(cone)$('hingeInfo').textContent='Bündige Konuszapfen · Deckel bei 90° von hinten aufdrücken. Zuerst eine Probe drucken. Klemmung und Durchmesserspiel getrennt einstellen.';

}
