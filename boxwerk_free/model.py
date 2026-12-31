# SPDX-License-Identifier: AGPL-3.0-only
"""Independent millimetre-based design schema, derived from project requirements."""
from dataclasses import asdict, dataclass, replace
import math
from . import surface, lid_profile


@dataclass(frozen=True)
class Design:
    base_style: str = "plain"
    resolution: int = 64
    time_limit: str = "auto"
    grid_x: int = 2
    grid_y: int = 1
    grid_z: int = 6
    grid_fill: bool = True
    grid_bridge: float = .85
    grid_stack: bool = False
    grid_stack_height: float = 3.6
    grid_magnets: bool = False
    grid_magnet_layers: int = 0
    grid_layer_height: float = .2
    grid_line_width: float = .42
    grid_magnet_diameter: float = 6
    grid_magnet_height: float = 2
    grid_magnet_clearance: float = .2
    grid_magnet_layout: str = "standard"
    grid_pry: bool = False
    grid_pocket_profile: str = "slim"
    measure_from: str = "inside"
    width: float = 120
    depth: float = 80
    height_mode: str = 'parts'
    total_height: float = 50
    build_layer: float = .2
    build_nozzle: float = .42
    height: float = 40
    wall: float = 3.2
    finish: str = 'smooth'
    motif: str = 'bands'
    period: float = 12
    relief: float = .6
    turn_pattern: bool = False
    wrap_corners: bool = False
    match_lid: bool = True
    wall_share: float = .75
    grain_depth: float = .6
    grain_strength: float = 65
    grain_pitch: float = 2
    detail: int = 32
    lattice: str = 'honeycomb'
    cell_pitch: float = 12
    strut: float = .4
    overlay: bool = False
    lining: float = 0
    cell_quality: int = 5
    edge_bevel: float = 0
    floor: float = 3
    radius_mode: str = "inside"
    outer_corner: float = 6.2
    corner: float = 3
    divider: float = 2
    divider_bevel: float = 0
    divider_radius: float = 0
    divider_height: float = 25
    divider_mode: str = "mm"
    divider_percent: float = 50
    partition_mode: str = "free"
    partition_columns: int = 2
    partition_rows: int = 1
    lid_style: str = "hinged"
    closure: str = "rim"
    Y_magnet_alignment: str = "center"
    magnet_pause_helper: bool = True
    connect_magnets: bool = True
    magnet_chamfer: float = .4
    magnet_layer_height: float = .2
    layers_over_magnet: int = 4
    minimum_magnet_gap: float = 3
    magnet_array_width_factor: float = 1
    magnet_type: str = "cylinder"
    magnet_tolerance: float = .2
    cylinder_diameter: float = 6
    cylinder_height: float = 2
    box_height: float = 10
    box_depth: float = 2
    box_length: float = 20
    latch_inset: float = 0
    latch_back_wall: float = 1.6
    latch_amount: int = 1
    latch_gap: float = 20
    extra_finger_clearance: float = 0
    latch_tolerance: float = .35
    latch_joint_tolerance: float = 0
    latch_chamfer: float = 0
    latch_length: float = 20.7
    latch_thickness: float = 1.4
    latch_spring: bool = False
    latch_flexure_thickness: float = 0
    latch_nozzle: float = .4
    latch_width: float = 12
    latch_overlap: float = .8
    guide: bool = False
    guide_height: float = .8
    guide_offset: float = .2
    guide_play: float = .1
    seal: bool = False
    seal_slot: float = 1.6
    seal_height: float = 2.4
    seal_squeeze: float = 20
    seal_play: float = .15
    rim_construction: str = "raised"
    rim_hold: float = .2
    rim_height_mode: str = "fixed"
    rim_height: float = 3.2
    rim_height_factor: float = 6
    rim_clearance: float = .18
    rim_inverted: bool = False
    rim_joint_gap: float = .6
    hinge_style: str = "pin"
    pip_outset: float = .5
    pip_separation: float = .1
    pip_nozzle: float = .4
    pip_layer: float = .2
    hinge_mount: str = "integrated"
    hinge_closed_rim: bool = False
    hinge_closed_position: str = "outside"
    hinge_diameter: float = 4.6
    hinge_outset: float = 5.55
    hinge_segment_size: float = 5.5
    hinge_spacing_mode: str = "pitch"
    hinge_length_target: float = 5
    hinge_fit_extra: float = 0
    hinge_axial_gap: float = .3
    hinge_end_bevel: float = 0
    hinge_compact_clearance: bool = True
    hinge_relief_gap: float = .25
    hinge_relief_angle: float = 0
    snap_clamp: float = .2
    snap_play: float = .3
    hinge_pin: str = "filament"
    metal_diameter: float = 3
    metal_clearance: float = .3
    metal_length: float = 45
    metal_count: str = "auto"
    filament_bore_diameter: float = 2.15
    pin_extra_diameter: float = 0
    filament_bend: float = .6
    filament_direction: float = 45
    open_split_mode: str = 'level'
    split_mode: str = 'level'
    split_angle: float = 30
    front_drop: float = 35
    rear_offset: float = 6
    front_land: float = .33
    rear_land: float = .33
    front_curve: float = .5
    rear_curve: float = .5
    split_dividers: bool = True
    finger: bool = False
    finger_anchor: str = 'lip'
    finger_depth: float = 2
    finger_height: float = 6
    finger_margin: float = 1
    finger_fraction: float = .5
    finger_angle: float = 45
    finger_bevel: float = .2
    tab_mode: str = 'auto'
    tab_anchor: str = 'lip'
    tab_reach: float = 2
    tab_gauge: float = 1.6
    tab_margin: float = 3
    tab_fraction: float = .5
    tab_angle: float = 45
    tab_bevel: float = .2
    lid_height: float = 15
    lid_thickness: float = 3
    lip_depth: float = 4
    lid_clearance: float = .3
    rib_transition: str = 'straight'
    rib_foot: float = 1
    rib_depth: float = 2
    rib_width: float = 4
    rib_spacing: float = 24
    ribs: bool = False
    lid_ribs: bool = False
    handle: bool = False
    carry_attachment: str = "snap"
    carry_position: str = "inside"
    carry_span_mode: str = "width"
    carry_mount_spacing: float = 0
    carry_pin_diameter: float = 3
    carry_pin_length: float = 4
    carry_snap_clearance: float = .3
    carry_snap_engagement: float = 2
    carry_snap_arm: float = 3.6
    carry_section: float = 6
    carry_bore: float = 3.5
    carry_clearance: float = .35
    handle_width: float = 76
    handle_reach: float = 26
    tree: object = None

    @property
    def shell_radius(self):
        if self.base_style=='gridfinity':
            return 3.75
        return self.corner+self.wall if self.radius_mode=='inside' else self.outer_corner

    @property
    def outer_inset(self):
        # Where the outside straight ends, measured from the inside bounds.
        return self.corner if self.radius_mode=='inside' and self.base_style!='gridfinity' else round(self.shell_radius-self.wall,10)

    @property
    def corner_wall(self):
        # Distance between both contours on the 45 degree bisector.
        return self.wall+(self.corner-self.outer_inset)*(math.sqrt(2)-1)

    def data(self):
        return asdict(self)


RANGES = {
    'metal_diameter': (1, 10), 'metal_clearance': (0, 1.5), 'metal_length': (12, 300),
    'total_height':(5,400),'build_layer':(.05,1),'build_nozzle':(.1,2),
    'finger_depth':(.2,20),'finger_height':(.5,100),'finger_margin':(-10,400),
    'finger_fraction':(.05,1),'finger_angle':(0,90),'finger_bevel':(0,10),
    'tab_reach':(.2,20),'tab_gauge':(.4,20),'tab_margin':(-10,400),
    'tab_fraction':(.05,1),'tab_angle':(0,65),'tab_bevel':(0,10),
    'split_angle':(0,90),'front_drop':(0,300),'rear_offset':(0,80),
    'front_land':(0,1),'rear_land':(0,1),'front_curve':(0,1),'rear_curve':(0,1),
    'period':(.1,250),'relief':(-10,10),'wall_share':(0,1),
    'grain_depth':(0,2),'grain_strength':(0,100),'grain_pitch':(.8,8),
    'detail':(8,128),'cell_pitch':(.1,250),'strut':(.01,.99),
    'lining':(0,1),'cell_quality':(1,20),
    'seal_slot': (1.2,4), 'seal_height': (1.2,4),
    'seal_squeeze': (5,35), 'seal_play': (.05,.3),
    'grid_x': (1, 11), 'grid_y': (1, 11), 'grid_z': (1, 42),
    'grid_bridge': (.4, 20), 'grid_stack_height': (.4, 4.4),
    'grid_magnet_layers': (0, 100), 'grid_layer_height': (.05, 1), 'grid_line_width': (.1, 2),
    'grid_magnet_diameter': (1, 12), 'grid_magnet_height': (.4, 20), 'grid_magnet_clearance': (0, 1),
    'width': (20, 520), 'depth': (20, 520), 'height': (5, 300),
    'wall': (.8, 10), 'floor': (.8, 10), 'corner': (0, 250),
    'divider_bevel': (0, 10), 'divider_radius': (0, 40), 'divider': (.8, 10), 'divider_height': (1, 300),
    'lid_height': (5, 80), 'lid_thickness': (.8, 10), 'lip_depth': (1, 15),
    'lid_clearance': (.1, 1), 'rib_depth': (.5, 6),
    'rib_foot': (.1, 6), 'rib_width': (2, 12), 'rib_spacing': (10, 80),
    'rim_hold': (.1, .35),
    'rim_height': (.6, 20), 'rim_height_factor': (1, 60),
    'latch_inset': (0,10), 'latch_back_wall': (.8,4),
    'magnet_chamfer': (0,1.8), 'magnet_layer_height': (.05,.5),
    'minimum_magnet_gap': (0,500), 'magnet_array_width_factor': (.1,1),
    'magnet_tolerance': (0,1), 'cylinder_diameter': (1,40), 'cylinder_height': (.4,30),
    'box_height': (.4,40), 'box_depth': (1,40), 'box_length': (1,150),
    'extra_finger_clearance': (0,30), 'latch_tolerance': (.1,.8), 'latch_joint_tolerance': (-.4,.3),
    'latch_chamfer': (0,1), 'latch_length': (19,60), 'latch_thickness': (1,5),
    'latch_flexure_thickness': (0,2), 'latch_nozzle': (.2,1),
    'latch_gap': (0,500), 'latch_width': (10,40), 'latch_overlap': (.1,1.3),
    'guide_height': (.2,6), 'guide_offset': (-.5,1), 'guide_play': (.02,.6),
    'rim_clearance': (.02, .6), 'rim_joint_gap': (.1, 1),
    'edge_bevel': (0, 10),
    'filament_bore_diameter': (.4, 3.2), 'pin_extra_diameter': (0, .6), 'filament_bend': (0, 1),
    'filament_direction': (-180, 90),
    'pip_outset': (0,3), 'pip_separation': (0,2),
    'pip_nozzle': (.2,1), 'pip_layer': (.05,.5),
    'hinge_diameter': (3.6, 30), 'hinge_outset': (0, 20),
    'hinge_segment_size': (4, 12), 'hinge_axial_gap': (.2, 1),
    'hinge_length_target': (1, 100), 'hinge_fit_extra': (0, .4),
    'hinge_end_bevel': (0, 5),
    'hinge_relief_gap': (0, 2), 'hinge_relief_angle': (0, 60),
    'snap_clamp': (.05, .5), 'snap_play': (.15, .6),
    'carry_pin_diameter': (2.5,4), 'carry_pin_length': (1,6),
    'carry_snap_clearance': (.15,.5), 'carry_snap_engagement': (1,2.5),
    'carry_snap_arm': (2.4,4), 'carry_section': (5,10), 'carry_bore': (3,5),
    'carry_clearance': (.15,1), 'carry_mount_spacing': (0,240),
    'handle_width': (40, 200), 'handle_reach': (18, 60),
}


def pin_bore(d):
    if d.hinge_pin=='metal':
        return round(d.metal_diameter+d.metal_clearance,8)
    base = d.filament_bore_diameter if d.hinge_pin == 'filament' else 3.5
    return round(base + d.pin_extra_diameter, 8) if d.hinge_style == 'pin' and d.lid_style == 'hinged' else base


def parse(data):
    if not isinstance(data, dict) or set(data) - set(Design.__dataclass_fields__):
        raise ValueError('Unbekannte oder ungültige Entwurfsangaben.')
    values = Design().data() | data
    for name, (low, high) in RANGES.items():
        v = values[name]
        if type(v) not in (int, float) or not math.isfinite(v) or not low <= v <= high:
            unit = ' %' if name=='seal_squeeze' else '°' if name in ('filament_direction','hinge_relief_angle') else '' if name in ('pip_outset','filament_bend','rim_height_factor','grid_x','grid_y','grid_z','grid_magnet_layers') else ' mm'
            label = {'rib_foot':'Rippenübergang','metal_diameter':'Metallstift','metal_clearance':'Bohrungsspiel','metal_length':'Scharnierbreite','carry_clearance':'Griffseitenspiel','carry_section':'Griffquerschnitt','carry_snap_arm':'Griffarm','carry_bore':'Griffbohrung','carry_pin_diameter':'Griffpindurchmesser','carry_mount_spacing':'Grifflagerabstand','carry_pin_length':'Griffpinlänge','carry_snap_clearance':'Griffpinspiel','carry_snap_engagement':'Griffpineingriff','latch_flexure_thickness':'Riegelfeder','latch_nozzle':'Riegeldüse','extra_finger_clearance':'Fingerfreiraum am Riegel','latch_tolerance':'Riegelspiel','latch_joint_tolerance':'Riegelgelenkspiel','latch_chamfer':'Riegelfase','latch_length':'Riegellänge','latch_thickness':'Riegelstärke','latch_inset':'Riegeleinzug','latch_back_wall':'Riegelrestwand','latch_gap':'Riegelabstand','latch_width':'Riegelbreite','latch_overlap':'Riegelüberstand','guide_height':'Führungsrandhöhe','guide_play':'Führungsrandspiel','guide_offset':'Führungsrandschräge','divider_bevel':'Trennwandfase','seal_slot':'Nutbreite','seal_height':'Dichtungshöhe','seal_squeeze':'Kompression','seal_play':'Dichtungsspiel','grid_x':'Rasterbreite','grid_y':'Rastertiefe','grid_z':'Höhenraster','grid_magnet_layers':'Bodenschichten unter den Magneten'}.get(name,name)
            raise ValueError(f'{label}: erlaubt sind {low} bis {high}{unit}.')
    if (values['carry_attachment'] not in ('snap','screw') or
        values['carry_position'] not in ('inside','outside') or
        values['carry_span_mode'] not in ('width','spacing')):
        raise ValueError('Griffbefestigung, Position oder Maßbezug ungültig.')
    count=values['latch_amount']
    if type(count) not in (int,float) or not 1<=count<=24 or int(count)!=count:
        raise ValueError('Riegelanzahl muss eine ganze Zahl von 1 bis 24 sein.')
    values['latch_amount']=int(count)
    for switch, label in [('latch_spring','Riegelfeder'),('guide','Führungsrand'),('hinge_compact_clearance','Enge Scharnierausschnitte'),('match_lid','Durchgehendes Muster'),('wrap_corners','Umlaufende Textur'),('turn_pattern','Texturdrehung'),('overlay','Zusatztextur'),('seal','TPU-Dichtung'),('ribs','Rippen'),('lid_ribs','Deckelrippen'),('handle','Griff'),('rim_inverted','Schnapprand umkehren'),('grid_fill','Gridfinity-Bodenfüllung'),('grid_stack','Stapelrand'),('grid_magnets','Basismagnete'),('grid_pry','Entnahmeaussparung')]:
        if type(values[switch]) is not bool:
            raise ValueError(f'{label} muss ein Schalter sein.')
    if values['rib_transition'] not in ('straight','round','bevel'):
        raise ValueError('Unbekannter Übergang der Verstärkungsrippen.')
    if values['finish'] not in ('smooth','emboss','lattice') or values['motif'] not in surface.PATTERNS or values['lattice'] not in surface.LATTICES:
        raise ValueError('Unbekannte Oberfläche oder Musterart.')
    for k in ('detail','cell_quality'):
        if int(values[k])!=values[k]:raise ValueError('Die Musterauflösung muss ganzzahlig sein.')
    if values['partition_mode'] not in ('free', 'regular', 'off'):
        raise ValueError('Fachaufteilung muss frei, regelmäßig oder ausgeschaltet sein.')
    if values['measure_from'] not in ('inside', 'outside'):
        raise ValueError('Maßbezug muss Innenmaß oder Außenmaß sein.')
    for key in ('partition_columns', 'partition_rows'):
        count = values[key]
        if type(count) not in (int, float) or not 0 <= count <= 16 or count != int(count):
            raise ValueError('Je Richtung sind 0 bis 16 Trennwände als ganze Zahl möglich.')
        values[key] = int(count)
    if values['lid_style'] not in ('flat', 'hinged', 'loose', 'open'):
        raise ValueError('Deckelart muss offen, flach, abnehmbar oder mit Scharnier sein.')
    if values['metal_count'] not in ('auto','1','2','3'):
        raise ValueError('Metallscharniere: automatisch oder 1 bis 3 wählen.')
    if values['hinge_pin'] not in ('filament', 'm3', 'metal'):
        raise ValueError('Unbekannter Scharnierstift.')
    if values['closure'] not in ('rim', 'latch', 'magnets', 'none'):
        raise ValueError('Unbekannter Verschluss.')
    if values['magnet_type'] not in ('cylinder','box') or values['Y_magnet_alignment'] not in ('center','outside','inside'):
        raise ValueError('Magnetform oder Ausrichtung ungültig.')
    layers=values['layers_over_magnet']
    if type(layers) not in (int,float) or not 0<=layers<=100 or int(layers)!=layers:
        raise ValueError('Magnetabdeckung braucht 0 bis 100 ganze Schichten.')
    values['layers_over_magnet']=int(layers)
    if any(type(values[k]) is not bool for k in ('magnet_pause_helper','connect_magnets')):
        raise ValueError('Magnetoptionen müssen Schalter sein.')
    if values['rim_construction'] not in ('raised','recessed'):
        raise ValueError('Randbauart muss Deckelzunge oder erhöhte Unterteilzunge sein.')
    if values['rim_height_mode'] not in ('fixed','factor'):
        raise ValueError('Randhöhe muss unabhängig in mm oder mit Höhenfaktor bestimmt werden.')
    if values['hinge_style'] not in ('pin','snap','pip','cone'):
        raise ValueError('Scharnierart muss Stift, Schnappscharnier oder Print-in-Place sein.')
    if values['hinge_mount'] not in ('integrated','offset','legacy'):
        raise ValueError('Scharnieranbindung muss wandintegriert, mit Ausladung oder mit fester Rollengröße sein.')
    if values['height_mode'] not in ('parts','total','rugged'):
        raise ValueError('Unbekannter Höhenbezug.')
    if values['hinge_spacing_mode'] not in ('pitch','length','reference'):
        raise ValueError('Für die Rollenaufteilung Abstand, Länge oder Teilung wählen.')
    if values['base_style'] not in ('plain','gridfinity'):
        raise ValueError('Boxart muss normale Box oder deckelloses Gridfinity sein.')
    if values['grid_pocket_profile'] not in ('slim','round'):
        raise ValueError('Bitte eine schmale oder runde Entnahmekerbe wählen.')
    if values['grid_magnet_layout'] not in ('standard','reference'):
        raise ValueError('Magnetraster muss26mm oder26,5mm betragen.')
    for name in ['grid_x','grid_y','grid_z','grid_magnet_layers']:
        if values[name]!=int(values[name]):raise ValueError('Rastergrößen und Bodenschichten bitte als ganze Zahlen angeben.')
    pct=values['divider_percent']
    if values['divider_mode'] not in ('mm','percent','reference','full') or type(pct) not in (int,float) or not 0 <= pct <= 100:
        raise ValueError('Trennwandhöhe in mm oder zwischen 0 und 100 % wählen.')
    if values['time_limit'] not in ('auto','3','5','10','20'):
        raise ValueError('Berechnungsdauer automatisch oder 3, 5, 10 oder 20 Minuten wählen.')
    if values['open_split_mode'] not in ('level','angle','drop'):
        raise ValueError('Ungültige Form der Vorderkante.')
    if values['split_mode'] not in ('level','angle','drop') or type(values['split_dividers']) is not bool:
        raise ValueError('Ungültige Deckelform.')
    if type(values['finger']) is not bool or values['finger_anchor'] not in ('roof','lip'):
        raise ValueError('Fingermulde: Ungültige Ausrichtung oder Aktivierung.')
    if values['tab_mode'] not in ('auto','off','custom') or values['tab_anchor'] not in ('lip','roof'):
        raise ValueError('Öffnungslasche: Ungültige Ausführung oder Ausrichtung.')
    n=values['resolution']
    if type(n) not in (int,float) or not 8<=n<=128 or n%8:
        raise ValueError('Modellauflösung: 8 bis 128 Segmente in 8er-Schritten wählen.')
    values['resolution']=int(n)
    if values['radius_mode'] not in ('inside','outside','manual'):
        raise ValueError('Ungültige Radienwahl.')
    outer=values['outer_corner']
    if type(outer) not in (int,float) or not 0<=outer<=260:
        raise ValueError('Außenradius: 0 bis 260 mm wählen.')
    stored = Design(**values)
    if type(stored.hinge_closed_rim) is not bool:
        raise ValueError('Der geschlossene Scharnierrand muss ein Schalter sein.')
    if stored.hinge_closed_position not in ('outside', 'joined'):
        raise ValueError('Rollenanschluss muss direkt am Rand oder mit Abstand sein.')
    if stored.base_style=='gridfinity':validate_grid(height_settings(stored))
    d = working_design(stored)
    if d.radius_mode!='inside':
        if d.outer_inset>min(d.width,d.depth)/2+1e-8:
            raise ValueError('Außenradius: höchstens die halbe kurze Außenseite wählen.')
        required=.8
        if d.finish!='smooth' and d.wrap_corners and (d.finish=='emboss' or d.overlay):
            required+=surface.depth(d)
        if d.lid_style in ('hinged','loose') and d.closure=='rim':
            required=max(required,2*(.8+d.rim_clearance)+d.rim_hold if d.rim_construction=='recessed' else 2.4)
        if d.seal:
            required=max(required,d.seal_slot+1.2)
        if d.corner_wall<required-1e-8:
            if d.base_style=='gridfinity':
                minimum=3.75-d.wall+(required-d.wall)/(math.sqrt(2)-1)
                raise ValueError(f'Innenradius: Bei diesem Gridfinity-Fuß mindestens {math.ceil(minimum*100)/100:.2f} mm wählen.')
            limit=d.corner+d.wall+(d.wall-required)/(math.sqrt(2)-1)
            raise ValueError(f'Außenradius: Für {required:.2f} mm Eckstärke höchstens {math.floor(limit*100)/100:.2f} mm wählen oder den Innenradius erhöhen.')
    slope=lid_profile.section(d)
    if d.closure=='latch' and d.lid_style in ('hinged','loose'):
        mounts=latch_geometry(d)
        if d.latch_spring:
            web=mounts['catch_web']
            if web<d.latch_nozzle:
                raise ValueError('Riegelfeder mindestens so breit wie die Düse wählen oder 0 für Automatik eingeben.')
            if d.latch_width<12 or mounts['catch_slot_inner']<3.5-1e-8:
                raise ValueError('Riegelfeder braucht mehr Platz neben dem Rastfenster. Riegel verbreitern (mindestens 12 mm) oder Federstärke reduzieren.')
            if d.latch_chamfer>mounts['catch_slot_edge']-.4:
                raise ValueError('Riegelfase verkleinern, damit am Federschlitz mindestens 0,4 mm Material bleiben.')
        if d.extra_finger_clearance:
            if d.wall-d.latch_back_wall<.4-1e-8:
                raise ValueError('Fingerfreiraum am Riegel braucht mindestens 0,4 mm zusätzlich zur Mindestwand. Wand verstärken oder Mindestwand verkleinern.')
            if mounts['catch_length_limit']-d.latch_length-d.extra_finger_clearance<d.edge_bevel+.8-1e-8:
                raise ValueError('Fingerfreiraum am Riegel reicht in die Dachkante. Freiraum oder Riegellänge verkleinern oder Deckelhöhe erhöhen.')
            if mounts['catch_scoop_depth']<.4-1e-8:
                raise ValueError('Fingerfreiraum am Riegel liegt zu nahe an der Fangnase. Riegel verlängern, Einzug oder Freiraum erhöhen.')
        if d.latch_chamfer>mounts['catch_bevel_limit']+1e-8:
            limit=mounts['catch_bevel_limit']
            raise ValueError(f'Riegelfase auf höchstens {limit:g} mm reduzieren oder das Blatt verstärken. An der Spitze müssen mindestens 0,4 mm stehen bleiben.')
        # From the lower pivot tangent to the front edge of the roof.
        if d.latch_length>20.7 and d.latch_length>mounts['catch_length_limit']+1e-8:
            limit=math.floor(mounts['catch_length_limit']*100+1e-8)/100
            raise ValueError(f'Riegellänge auf höchstens {limit:g} mm verringern oder Deckelhöhe erhöhen. Sonst steht der Riegel über das Dach.')
        groove=seal_geometry(d)['seal_depth'] if d.seal else (d.guide_height+d.guide_play/2 if d.guide else 0)
        if mounts['catch_sink']>0 and mounts['catch_sink']>min(4,4.8-groove)+1e-8:
            limit=max(0,min(4,4.8-groove))+(d.rib_depth if d.ribs else 0)
            raise ValueError(f'Riegeleinzug auf höchstens {math.floor(limit*100+1e-8)/100:g} mm verringern, damit der Rand und die Fangnase frei bleiben.')
        half=d.latch_width/2+mounts['catch_gap']+mounts['catch_ear']
        minimum=mounts['catch_min_spacing']
        if d.latch_amount>1 and d.latch_gap<minimum:
            raise ValueError(f'Riegelabstand für die beiden Lager auf mindestens {minimum:g} mm erhöhen oder Riegelspiel verringern.')
        required=2*(mounts['catch_centres'][-1]+half+d.outer_inset+1)
        if required>d.width+1e-8:
            raise ValueError(f'Riegel brauchen mindestens {math.ceil(required*10)/10:g} mm Innenbreite. Anzahl, Breite oder Abstand verringern.')
        if d.handle:
            grip=handle_geometry(d)
            # The crossbar travels in the outward half-circle only.
            dx=mounts['catch_axis_u']+mounts['catch_face']-grip['grip_stand_off']
            dz=d.latch_length-13
            gap=math.hypot(min(dx,0),max(0,d.handle_reach-math.hypot(max(dx,0),dz)))
            if min(map(abs,mounts['catch_centres']))<grip['grip_width']/2 and gap<grip['grip_section']/2+.3:
                raise ValueError('Riegellänge verkleinern oder Griffausladung erhöhen, damit sich der Griff hochklappen lässt.')
            for x in map(abs,mounts['catch_centres']):
                if x+half+.5>grip['grip_inner'] and x-half-.5<grip['grip_outer']:
                    raise ValueError('Riegel und Griffhalter überlappen. Riegelabstand oder Griffbreite ändern.')
    if d.guide:
        if min(d.corner,d.shell_radius)<.2 or min(d.width,d.depth)-2*max(d.corner,d.outer_inset)<1:
            raise ValueError('Führungsrand benötigt mindestens 0,2 mm Eckradius und 1 mm gerade Wand.')
        if d.guide_height<=d.guide_play/2 or d.guide_height+d.guide_play/2+1>(slope['front_height'] if slope else d.height):
            raise ValueError('Führungsrandhöhe muss größer als das halbe Spiel sein und Platz zum Boden lassen.')
        if (d.wall/2-max(d.guide_offset,-d.guide_offset/2)-d.guide_play/2)*min(1,d.corner_wall/d.wall)<.6:
            raise ValueError('Führungsrand zu dünn. Schräge oder Spiel verkleinern oder Wand verstärken.')
    surface.thumb(d,slope)
    surface.finger_pocket(d,slope)
    if d.finish=='lattice' and d.lattice=='gyro3':
        if d.lining>=1:
            raise ValueError('Für das Gyroid muss Platz vor der Innenwand bleiben. Innenwandanteil verringern.')
        if d.strut<.18 or d.strut>.8:
            raise ValueError('3D-Gyroid benötigt eine relative Stegstärke von 0,18 bis 0,8.')
        if d.cell_quality<4:
            raise ValueError('3D-Gyroid benötigt mindestens Auflösung 4.')
        if d.lining*d.wall<.4:
            raise ValueError('3D-Gyroid benötigt mindestens 0,4 mm geschlossene Innenwand, damit einzelne Stege verbunden bleiben.')
    if d.finish!='smooth':
        skin=d.wall-surface.depth(d)
        if skin<(.8 if not d.seal else d.seal_slot+1.2)-1e-8:
            raise ValueError('Für die Texturtiefe bleibt zu wenig Wand. Tiefe reduzieren oder Wandstärke erhöhen.')
        if d.finish=='lattice' and d.seal and d.lining*d.wall<.8:
            raise ValueError('Für die Dichtung eine geschlossene Innenwand mit mindestens 0,8 mm wählen.')
        if d.finish=='lattice' and 0<d.lining*d.wall<.4-1e-8:
            raise ValueError('Gerüst mit Innenwand benötigt mindestens 0,4 mm Reststärke. Für offene Zellen den Anteil auf 0 setzen.')
        if d.wrap_corners:
            minimum=surface.minimum_corner(d)
            if d.finish=='lattice' and d.corner<minimum-1e-8 and d.radius_mode=='manual':
                raise ValueError(f'Umlaufendes Gitter braucht mindestens {minimum:.2f} mm Innenradius. Zellgröße verringern oder Ecken glatt lassen.')
            if d.outer_inset<minimum-1e-8:
                if d.radius_mode!='inside':
                    raise ValueError(f'Umlaufendes Muster braucht mindestens {minimum+d.wall:.2f} mm Außenradius. Muster verkleinern oder Ecken glatt lassen.')
                mm=f'{minimum:.1f}'.replace('.',',')
                hint=('Muster verkleinern oder Ecken glatt lassen.' if minimum<=min(40,d.width/2,d.depth/2)
                      else 'Das passt bei diesen Maßen nicht. Muster verkleinern oder Ecken glatt lassen.')
                raise ValueError(f'Umlaufendes Muster braucht mindestens {mm} mm Innenradius. {hint}')
    if stored.measure_from == 'inside' and max(stored.width, stored.depth) > 500:
        raise ValueError('Innenbreite und Innentiefe dürfen höchstens 500 mm betragen.')
    if d.base_style == 'plain' and (
        min(d.width, d.depth) < 20 - 1e-8 or max(d.width, d.depth) > 500 + 1e-8
    ):
        raise ValueError('Mit dieser Wandstärke müssen innen 20 bis 500 mm Breite und Tiefe bleiben.')
    joint=d.rim_joint_gap if d.lid_style=='hinged' and (d.height_mode!='parts' or d.closure=='rim' or d.split_mode!='level') else .6
    if d.lid_style in ('hinged','loose') and d.closure=='rim' and d.rim_construction=='raised':
        rg=rim_geometry(d);rh=rg['rim_profile_height'];ratio=rg['rim_profile_scale']
        gap=d.rim_joint_gap if d.lid_style=='hinged' else 0
        if not .6<=rh<=20 or 1.05*ratio<gap+.05:
            raise ValueError('Für diese Deckelfuge ist das Schnapprandprofil zu niedrig oder außerhalb 0,6–20 mm. Profilhöhe bzw. Höhenfaktor vergrößern oder die Deckelfuge verkleinern.')
        custom=d.rim_construction=='recessed' or d.rim_height_mode!='fixed' or d.rim_height!=3.2 or d.rim_clearance!=.18 or d.rim_inverted or (d.lid_style=='hinged' and d.rim_joint_gap!=.6)
        if custom and 5*ratio+.8>d.lid_height+gap:
            raise ValueError('Für diesen hohen Schnapprand fehlt Platz über dem Deckeldach. Profilhöhe verringern oder Deckel-Innenhöhe vergrößern; mindestens 0,8 mm Wandsteg müssen bleiben.')
        if rg['rim_retention']<.05-1e-9:
            raise ValueError('Dieses Passungsspiel lässt zu wenig Rastüberdeckung. Spiel verkleinern oder Rasttiefe vergrößern; mindestens 0,05 mm Überdeckung müssen bleiben.')
        if 1.38-d.rim_hold-d.rim_clearance<.8-1e-9:
            raise ValueError('Hinter der Rastausnehmung bleibt zu wenig Wand. Passungsspiel oder Rasttiefe verringern; mindestens 0,8 mm Restwand müssen bleiben.')
        if d.lid_style=='hinged' and ratio>1:
            rear=min(d.depth/2-max(d.corner,d.outer_inset)-5,d.depth/2+d.wall+(d.hinge_outset if d.hinge_mount=='offset' else 0)-d.hinge_diameter-5) if d.hinge_style in ('pin','cone') and d.hinge_mount!='legacy' else d.depth/2-max(d.corner,d.outer_inset)-5
            if rear-4*ratio<=-d.depth/2+d.corner+1:
                raise ValueError('Für den hohen Schnapprand fehlt vor dem Scharnier Platz. Randhöhe oder Innenradius verkleinern oder die Box tiefer machen.')
    if d.lid_style in ('hinged','loose') and d.closure=='rim' and d.rim_construction=='recessed':
        rg=rim_geometry(d);rh=rg['rim_profile_height'];gap=d.rim_joint_gap if d.lid_style=='hinged' else 0
        if not .6<=rh<=20 or rh-gap/2<.2:
            raise ValueError('Die Deckelzunge braucht 0,6–20 mm Profilhöhe und mindestens 0,2 mm Eingriff unter den Boxrand. Höhe erhöhen oder Fuge verringern.')
        if rh+.8>d.height:
            raise ValueError('Für diese Deckelzunge bleibt zu wenig Wand über dem Boxboden. Profilhöhe verringern oder Unterteil-Innenhöhe vergrößern; mindestens 0,8 mm Steg müssen bleiben.')
        if d.handle and rh>4+gap/2-.02:
            raise ValueError(f'Die Deckelzunge trifft bei dieser Höhe auf die Griffhalterung. Mit Griff höchstens {4+gap/2-.02:.2f} mm Profilhöhe wählen oder den Griff ausschalten.')
        if rg['rim_retention']<.025-1e-9:
            raise ValueError('Für die Deckelzunge weniger Passungsspiel oder mehr Rastüberstand wählen; mindestens 0,025 mm Rastüberdeckung müssen bleiben.')
        if d.wall/2-d.rim_hold/2-d.rim_clearance<.8-1e-9:
            raise ValueError('Für die Deckelzunge mindestens 0,8 mm Material stehen lassen. Wandstärke erhöhen oder Rastüberstand bzw. Spiel verringern.')
        if d.lid_style=='hinged' and rg['rim_rear_end']-rh<=-d.depth/2+d.corner+1:
            raise ValueError('Für den Rand-Auslauf vor dem Scharnier fehlt Platz. Profilhöhe oder Rollen verkleinern oder Box tiefer machen.')
    if d.lid_style=='hinged' and d.hinge_style in ('pin','cone') and d.hinge_mount!='legacy':
        bore=pin_bore(d) if d.hinge_style=='pin' else 1.8
        if d.hinge_style=='cone':
            if not 4.2<=d.hinge_diameter<=8:
                raise ValueError('Konusscharnier benötigt Rollen von 4,2 bis 8 mm.')
            if d.hinge_relief_gap+d.hinge_fit_extra<.12:
                raise ValueError('Konusscharnier benötigt mindestens 0,12 mm Drehspiel.')
            if min(s[1] for s in hinge_geometry(d)['hinge_segments'])<3.2:
                raise ValueError('Konusscharnier braucht mindestens 3,2 mm lange Rollen. Teilung erhöhen oder Spiel reduzieren.')
        needed=max(bore+1.2,bore*math.sqrt(2)+1)
        if d.hinge_diameter < needed:
            raise ValueError(f'Für diesen Kanal und sein Druckdach mindestens {math.ceil(needed*10)/10:.1f} mm Rollendurchmesser wählen oder den Kanal verkleinern.')
        actual_out=d.hinge_outset if d.hinge_mount=='offset' else 0
        if d.depth+d.wall+actual_out-d.hinge_diameter<1:
            raise ValueError('Für diese großen Rollen die Box tiefer machen oder mehr Ausladung wählen.')
        rear_clear=min(d.depth/2-max(d.corner,d.outer_inset)-5,d.depth/2+d.wall+actual_out-d.hinge_diameter-5)
        if d.closure=='rim' and rear_clear<=-d.depth/2+d.corner+2:
            raise ValueError('Für große Rollen und Schnapprand bleibt zu wenig Platz: Box tiefer machen, Rollen verkleinern oder mehr Ausladung wählen.')
        root_drop=max(d.hinge_diameter/2+.9,d.hinge_diameter/2*math.tan(math.radians(50))+.55,(d.hinge_outset if d.hinge_mount=='offset' else 0)-d.hinge_diameter/2+.9)
        if d.hinge_closed_rim:
            root_drop = max(root_drop, d.hinge_diameter/2 + rim_geometry(d)['rim_profile_height'] + 1)
        if d.lid_height < d.hinge_diameter/2+root_drop-joint/2-.2:
            raise ValueError('Für eine mitgetragene schräge Scharnierwurzel die Deckel-Innenhöhe vergrößern oder die Ausladung verringern.')
        if d.lid_height+d.lid_thickness < d.hinge_diameter+2:
            raise ValueError('Für diese Rollen den hohen Deckel vergrößern: Dach und Innenhöhe zusammen mindestens Rollendurchmesser + 2 mm.')
        # Outer edge slopes inward while the circular entry opens outward.
        # Preserve a collar at the circle and at the unchanged teardrop roof.
        r=d.hinge_diameter/2
        h=hinge_geometry(d)
        shortest=min(s[1] for s in h['hinge_segments'])
        if shortest < .8-1e-9:
            raise ValueError('Die Rollen werden mit dieser Lücke und Spielzugabe zu kurz. Größere Rollen-Ziellänge bzw. größeren Abstand oder weniger Spiel wählen; mindestens 0,8 mm Rollenlänge müssen bleiben.')
        limit=min(5,(r-bore/2-.4)/2,r-bore/math.sqrt(2)-.4,
                  shortest/2-.2,d.wall/2-.4,
                  .8 if d.hinge_pin=='filament' else 5)
        if d.hinge_end_bevel>limit+1e-9:
            shown_limit=math.floor(max(0,limit)*100)/100
            raise ValueError(f'Die Rollenfase darf bei diesen Maßen höchstens {shown_limit:.2f} mm betragen. Größere Rollen, längere Rollen oder mehr Wandstärke wählen; um die Bohrung müssen mindestens 0,4 mm Stirnmaterial bleiben.')
        base_relief=(r+1.1 if d.hinge_mount=='offset' else math.hypot(r,root_drop)+.25)
        relief_extent=base_relief/math.cos(math.radians(d.hinge_relief_angle))
        if d.closure=='rim' and d.rim_construction=='recessed':relief_extent=max(relief_extent,root_drop)
        relief=relief_extent+h['hinge_effective_relief']
        # The established zero-angle relief is kept exactly. Enlarging it must
        # leave a continuous bed-side strip beneath the opposing bearing cells.
        bed_room=min(d.height+joint/2+r,d.lid_height+joint/2-r)-.8
        # A protected rim masks the relief cutter along the inside wall.
        # The additional base mask protects the first 0.8 mm of the wall.
        if d.hinge_closed_rim and d.hinge_closed_position=='joined':
            bed_room+=.8
        if d.height_mode=='total' and d.hinge_mount=='integrated' and d.hinge_compact_clearance:
            # At the outer wall the swept tangent bounds the actual cutter.
            # Expand perpendicular to that plane by the radial clearance.
            angle=math.radians(10+d.hinge_relief_angle/2)
            scale=1/math.cos(math.radians(d.hinge_relief_angle))
            gradient=scale*math.tan(angle)
            clearance=h['hinge_effective_relief']
            reach=(r+max(0,.01-clearance))*scale/math.cos(angle)+r*gradient
            relief=min(relief,reach+clearance*math.hypot(1,gradient))
        if relief>base_relief+.25+1e-9 and relief>bed_room:
            raise ValueError('Für diese Drehfreistellung bleibt zu wenig Material über Boden oder Deckeldach. Freistellwinkel oder Drehspiel verringern, die Innenhöhe vergrößern oder kleinere Rollen wählen; mindestens 0,8 mm Wandsteg müssen bleiben.')
    material=min(d.wall,d.floor,d.lid_thickness) if d.lid_style!='open' else min(d.wall,d.floor)
    if d.edge_bevel>material:
        raise ValueError(f'Die Außenfase darf hier höchstens {material:g} mm betragen (Wand, Boden bzw. Deckeldach).')
    if d.lid_style == 'hinged':
        if min(d.wall, d.floor, d.lid_thickness) < 2.4:
            raise ValueError('Scharnier und Schnappriegel benötigen mindestens 2,4 mm Wand-, Boden- und Deckelstärke.')
        compact=(slope or d.height_mode=='total') and d.hinge_style in ('pin','cone') and d.hinge_mount!='legacy'
        if d.width < 44 or d.depth < 24 or d.height < (15 if d.height_mode=='total' and (compact or is_pip(d)) and d.closure in ('none','rim','magnets') else 26) or (d.lid_height < 10 and not compact):
            raise ValueError('Deckelform: Höhenversatz für mindestens 10 mm Deckelinnenhöhe erhöhen.' if slope and d.lid_height<10 else 'Klappdeckel: mindestens 44 × 24 mm innen, Unterteilhöhe 26 mm und Deckelhöhe 10 mm.')
        needed = d.hinge_diameter+2 if compact else (d.rib_depth if d.ribs else 0) + 15
        if min(d.height + d.floor, d.lid_height + d.lid_thickness) < needed:
            raise ValueError(f'Die Scharnieranschlüsse benötigen einschließlich Boden bzw. Dach mindestens {needed:g} mm Höhe; Rippen verkleinern oder Höhe erhöhen.')
        if d.outer_inset > d.width/2 - 16:
            raise ValueError('Für die Mechanik fehlt eine gerade Wandfläche: Rundung außen verkleinern.')
    if d.lid_style == 'loose':
        if d.closure == 'rim' and d.wall < 2.4:
            raise ValueError('Der Schnapprand benötigt mindestens 2,4 mm Wandstärke.')
        if d.closure == 'latch':
            if min(d.wall,d.floor,d.lid_thickness) < 2.4:
                raise ValueError('Der Klappriegel benötigt mindestens 2,4 mm Wand-, Boden- und Deckelstärke.')
            if d.width < 44 or d.depth < 24 or d.height < 26 or d.lid_height < 10 or d.outer_inset > d.width/2-16:
                raise ValueError('Für den Klappriegel fehlt Platz: mindestens 44 × 24 mm, Höhen 26/10 mm und ausreichend gerade Vorderwand.')
    if d.corner > min(d.width, d.depth)/2:
        raise ValueError('Der Innenradius ist für diese Box zu groß.')
    if d.lid_style == 'flat' and d.lip_depth + d.lid_clearance >= d.height:
        raise ValueError('Die Deckelführung ist für diese Innenhöhe zu tief.')
    if d.handle:
        if min(d.wall, d.floor) < 2.4:
            raise ValueError('Der Griff benötigt mindestens 2,4 mm Wand- und Bodenstärke.')
        grip=handle_geometry(d)
        check_grip(d,grip)
        required_height=max(d.handle_reach+10+d.carry_section/2,grip['grip_stand_off']+14)-d.floor
        if (slope['front_height'] if slope else d.height) < required_height:
            raise ValueError(f'Der eingeklappte Griff braucht mindestens {required_height:g} mm Unterteil-Innenhöhe für 2 mm Abstand zum Boden.')
    if d.seal:
        seal_geometry(d)
    if is_pip(d):
        pip_geometry(d)
    if d.lid_style == 'hinged' and d.hinge_style == 'snap':
        if hinge_geometry(d)['snap_pin_length'] < d.hinge_axial_gap + .4:
            raise ValueError('Für sicheren Zapfeneingriff die Rollenlücke verkleinern oder den ungefähren Rollenabstand vergrößern.')
    walls, leaves = partitions(d)
    if walls and d.divider_radius:
        limit = min(min(c['width'],c['depth']) for c in leaves)/2
        if d.divider_radius > limit + 1e-8:
            raise ValueError(f'Trennwandradius: maximal {math.floor(limit*100)/100:.2f} mm für das kleinste Fach.')
    if walls and d.divider_bevel:
        levels = [w[4] if len(w)==5 else d.divider_height for w in walls]
        if any(levels):
            limit = min(min(c['width'],c['depth'])/2-.25 for c in leaves)
            limit = min(limit,min(h-(d.divider/3 if h<d.height-.02 else 0)-.1
                                  for h in levels if h>0))
            if slope:
                limit=min(limit,slope['front_height']-.2)
                if d.split_dividers and max(levels)>=d.height-.02:
                    limit=min(limit,d.lid_height-.2)
            if d.divider_bevel>limit+1e-8:
                raise ValueError(f'Trennwandfase: Für diese Fachmaße höchstens {max(0,math.floor(limit*100)/100):.2f} mm wählen.')
            if not all(levels):
                raise ValueError('Trennwandfase: Bei Einzelhöhen die Standardhöhe über 0 % setzen.')
    uses_default = any(len(wall)==4 for wall in walls)
    if d.divider_height > d.height and (uses_default or (not walls and d.base_style == 'plain' and d.partition_mode == 'free')):
        raise ValueError('Trennwände dürfen nicht höher als der Innenraum sein.')
    if d.lid_style == 'flat' and uses_default and d.divider_height + d.lip_depth + d.lid_clearance > d.height+1e-8:
        raise ValueError('Über den Trennwänden fehlt Platz für die Deckelführung.')
    magnet_geometry(d)
    return stored


def divider_joints(d, walls, leaves):
    """Each inside corner belongs to one cell and ends at its lower wall."""
    if not walls or not d.divider_radius:
        return []
    def adjacent(axis, edge, sign, sample):
        if abs(edge + sign*(d.width,d.depth)[axis]/2)<1e-7:
            return None
        other = 1-axis
        for w in walls:
            face = w[axis] + (w[axis+2] if sign>0 else 0)
            if abs(edge-face)<1e-7 and w[other]<sample<w[other]+w[other+2]:
                return w[4] if len(w)==5 else d.divider_height
        return 0
    joints = []
    for c in leaves:
        for sx in (1,-1):
            for sy in (1,-1):
                x = c['x'] + (c['width'] if sx<0 else 0)
                y = c['y'] + (c['depth'] if sy<0 else 0)
                heights = [h for h in (adjacent(0,x,sx,y+sy*.001),
                                        adjacent(1,y,sy,x+sx*.001)) if h is not None]
                if heights and min(heights)>0:
                    joints.append([x,y,sx,sy,min(heights)])
    return joints


def regular_partitions(d):
    """Return full-span walls on even axes and their clear compartments."""
    walls = []
    starts = (-d.width / 2, -d.depth / 2)
    lengths = (d.width, d.depth)
    slots = []
    for axis, count in enumerate((d.partition_columns, d.partition_rows)):
        start, length = starts[axis], lengths[axis]
        pitch = length / (count + 1)
        if count and pitch - d.divider < .05:
            raise ValueError('Das Raster lässt zu wenig Platz zwischen den Trennwänden. Anzahl oder Wandstärke verringern.')
        intervals = []
        cursor = start
        for index in range(count):
            edge = start + pitch * (index + 1) - d.divider / 2
            intervals.append((cursor, edge - cursor))
            wall = [*starts, *lengths]
            wall[axis], wall[axis + 2] = edge, d.divider
            walls.append(wall)
            cursor = edge + d.divider
        intervals.append((cursor, start + length - cursor))
        slots.append(intervals)
    columns, rows = slots
    leaves = [
        {'path': f'{row + 1}/{column + 1}', 'x': x, 'y': y, 'width': w, 'depth': h}
        for row, (y, h) in enumerate(rows)
        for column, (x, w) in enumerate(columns)
    ]
    return walls, leaves


def partitions(d):
    """Return the active walls and clear compartments."""
    d = working_design(d)
    if d.partition_mode == 'regular':
        return regular_partitions(d)
    walls, leaves = [], []
    visits = 0

    def walk(node, rect, path, level):
        nonlocal visits
        visits += 1
        if visits > 63 or level > 12:
            raise ValueError('Maximal 32 Fächer und 12 Teilungsebenen sind möglich.')
        x, y, w, h = rect
        if min(w, h) < 5 - 1e-8:
            raise ValueError('Jedes Fach benötigt mindestens 5 mm freie Breite und Tiefe.')
        if node is None:
            leaves.append({'path': path, 'x': x, 'y': y, 'width': w, 'depth': h})
            return
        if not isinstance(node, dict) or set(node)-{'height'} != {'axis', 'ratio', 'first', 'second'}:
            raise ValueError('Ungültige Fachaufteilung.')
        axis, ratio = node['axis'], node['ratio']
        if axis not in ('x', 'y') or type(ratio) not in (int, float) or not math.isfinite(ratio) or not 0 < ratio < 1:
            raise ValueError('Teilungsverhältnis und Richtung sind ungültig.')
        if 'height' in node:
            limit = d.height - (d.lip_depth+d.lid_clearance if d.lid_style=='flat' else 0)
            if type(node['height']) not in (int,float) or not .1 <= node['height'] <= limit:
                raise ValueError(f'Individuelle Trennwandhöhe zwischen 0,1 und {limit:g} mm wählen.')
        length = (w if axis == 'x' else h) - d.divider
        split = length * ratio
        if axis == 'x':
            walls.append([x + split, y, d.divider, h])
            a, b = [x, y, split, h], [x+split+d.divider, y, length-split, h]
        else:
            walls.append([x, y + split, w, d.divider])
            a, b = [x, y, w, split], [x, y+split+d.divider, w, length-split]
        if 'height' in node:
            walls[-1].append(node['height'])
        walk(node['first'], a, path+'a', level+1)
        walk(node['second'], b, path+'b', level+1)

    tree = d.tree if d.partition_mode == 'free' else None
    walk(tree, [-d.width/2, -d.depth/2, d.width, d.depth], '', 0)
    return walls, leaves



def handle_geometry(d):
    """Solve the two bearing and arm centre lines from either width or spacing."""
    inside=d.carry_position=='inside'
    snap=d.carry_attachment=='snap'
    gap=d.carry_clearance
    section=d.carry_section
    arm=d.carry_snap_arm if snap else section
    pin=d.carry_pin_diameter if inside else round(d.carry_bore-d.carry_snap_clearance,8)
    length=d.carry_pin_length if inside else round(gap+d.carry_snap_engagement,8)
    mount=max(4,length-gap+.25) if snap else 4
    eye=arm
    if d.carry_span_mode=='spacing':
        mount=8
        eye=section
    separation=(mount+2*gap)*(1 if inside else -1)
    if d.carry_span_mode=='width':
        width=d.handle_width
        span=width+separation-(0 if inside else 2*eye)
    else:
        span=d.carry_mount_spacing or min(.65*d.width,d.width-2*d.outer_inset-mount-4-(0 if inside else 2*(eye+gap)))
        width=span-separation+(0 if inside else 2*eye)
    stand=(d.rib_depth if d.ribs else 0)+9.5
    rim=max(3,d.carry_bore/2+1)
    return dict(grip_span=round(span,8),grip_width=round(width,8),
                grip_eye=eye,grip_inner=min(width/2-eye,(span-mount)/2),
                grip_outer=max(width/2,(span+mount)/2),
                grip_pin_d=pin if snap else 0,grip_pin_length=length if snap else 0,
                grip_bore=d.carry_bore,grip_arm=arm,grip_gap=gap,grip_mount=mount,
                grip_section=section,grip_stand_off=stand,grip_rim=rim,
                grip_axis_y=-(d.depth/2+d.wall+stand),grip_axis_z=d.floor+d.height-8)


def check_grip(d,g):
    if g['grip_span']<24 or g['grip_width']-2*g['grip_eye']<20:
        raise ValueError('Griff braucht mindestens 24 mm Lagerabstand und 20 mm freie Griffweite. Griffbreite oder Lagerabstand erhöhen.')
    if d.carry_bore>d.carry_section-2.4+1e-8:
        raise ValueError('Griffbohrung verkleinern oder Griffquerschnitt erhöhen. Mindestens 1,2 mm Wand je Seite vorsehen.')
    if d.carry_attachment=='snap':
        if d.carry_snap_arm>d.carry_section-1+1e-8:
            raise ValueError('Griffarm zu dick. Mindestens 1 mm unter dem Griffquerschnitt bleiben.')
        if g['grip_pin_d']>d.carry_bore-.15+1e-8:
            raise ValueError('Griffpin zu groß. Die Bohrung braucht mindestens 0,15 mm mehr Durchmesser.')
        if g['grip_pin_length']-d.carry_clearance<.8-1e-8:
            raise ValueError('Griffpin zu kurz. Nach Abzug des Seitenspiels müssen mindestens 0,8 mm eingreifen.')
    needed=2*(g['grip_outer']+d.outer_inset+2)
    if d.width<needed-1e-8:
        raise ValueError(f'Für diesen Griff sind mindestens {needed:.2f} mm Innenbreite nötig. Griffbreite, Lagerabstand oder äußere Rundung verkleinern.')


def magnet_geometry(d):
    """Paired pocket centres in the XY plane and local print Z for each row."""
    if d.closure!='magnets' or d.lid_style not in ('loose','hinged'):
        return None
    disk=d.magnet_type=='cylinder'
    w,y,h=(d.cylinder_diameter,d.cylinder_diameter,d.cylinder_height) if disk else (d.box_length,d.box_depth,d.box_height)
    w,y,h=[round(v+2*d.magnet_tolerance,8) for v in (w,y,h)]
    skin=max(.8,2*d.pip_nozzle) if is_pip(d) else .8
    ow,oy=w+2*skin,y+2*skin
    if d.magnet_chamfer>skin-.15+1e-8:
        raise ValueError(f'Magnetfase auf höchstens {skin-.15:g} mm verringern, damit der Taschenrand stehen bleibt.')
    land=d.width-2*max(d.corner,d.outer_inset)
    if ow>land+1e-8:
        raise ValueError('Magnetfeld zu breit für die gerade Wand. Magnetgröße oder Eckradius verkleinern.')
    span=max(0,land-ow-.4)*d.magnet_array_width_factor
    count=max(1,math.ceil(span/(ow+d.minimum_magnet_gap)-1e-9))
    xs=[0] if count==1 else [round(span*(i/(count-1)-.5),7) for i in range(count)]
    offset={'inside':-1,'outside':1,'center':0}[d.Y_magnet_alignment]*max(0,oy-d.wall)/2
    inward=max(0,(oy-d.wall)/2-offset)
    outward=max(0,(oy-d.wall)/2+offset)
    if inward*2+2>d.depth:
        raise ValueError('Magnettaschen zu tief für die Box. Magnete mittig oder außen ausrichten.')
    if d.handle and outward>handle_geometry(d)['grip_stand_off']-d.carry_section/2-.5:
        raise ValueError('Magnetfeld ragt in den Griffbereich. Magnete weiter nach innen ausrichten.')
    slope=lid_profile.section(d)
    if slope and inward>0:
        margin=min(d.front_land,d.rear_land if d.lid_style=='loose' else 1)*d.depth
        if inward+.2>margin:
            raise ValueError('Magnetfeld reicht in die Deckelschräge. Einzug erhöhen oder Magnete außen ausrichten.')
    cover=round(d.layers_over_magnet*d.magnet_layer_height,7)
    shell=round(h+cover+max(.8,cover),7)
    ramp=max(inward,outward)
    rows=[]
    for side in ([-1,1] if d.lid_style=='loose' else [-1]):
        drop=slope['drop'] if slope and side<0 else 0
        body=d.floor+d.height-drop
        lid=d.lid_thickness+d.lid_height+drop
        if min(body-d.floor,lid-d.lid_thickness)<shell-1e-7:
            raise ValueError('Magnettasche zu hoch. Box oder Deckel erhöhen, niedrigere Magnete oder weniger Deckschichten wählen.')
        run=min(ramp,min(body,lid)-shell-d.edge_bevel-.2)
        if run<ramp-1e-7:
            raise ValueError('Magnetträger braucht mehr Höhe für seine Schräge. Magnete mittig anordnen oder die Box und den Deckel erhöhen.')
        if side<0:
            pocket=surface.finger_pocket(d,slope)
            if pocket and pocket['pocket_end']+d.finger_bevel>lid-shell-ramp:
                raise ValueError('Magnetfeld und Fingermulde überlappen. Mulde zum Dach verschieben oder ausschalten.')
        rows.append([side,round(body,7),round(lid,7)])
    return dict(mag_centres=xs,mag_rows=rows,mag_y=round((d.depth+d.wall)/2+offset,7),
                mag_w=w,mag_d=y,mag_h=h,mag_skin=skin,mag_cover=cover,mag_shell=shell,
                mag_ramp=round(ramp,7),mag_inner=round(inward,7),mag_outer=round(outward,7),
                mag_count=count*len(rows)*2)


def latch_geometry(d):
    rib = d.rib_depth if d.ribs else 0
    pitch=d.latch_width+d.latch_gap
    centres=[round((i-(d.latch_amount-1)/2)*pitch,8) for i in range(d.latch_amount)]
    # Take up the rib stand-off before cutting into the shell.
    reach=round(rib-d.latch_inset,8)
    sink=max(0,-reach)
    pad=max(0,round(d.latch_back_wall+sink-d.wall,8)) if d.latch_inset else 0
    slope=lid_profile.section(d) if d.closure=='latch' and d.lid_style in ('hinged','loose') else None
    joint=slope['gap'] if slope else ((d.rim_joint_gap if d.height_mode!='parts' else .6) if d.lid_style=='hinged' else 0)
    front=d.lid_height+d.lid_thickness+joint+(slope['drop'] if slope else 0)
    # In lid print coordinates the roof is at Z=0. Extend the flat
    # floor past the lever tip, then return to the wall at 45 degrees.
    tip=front+12-d.latch_length
    end=tip-d.extra_finger_clearance
    keeper_top=front-(4+reach+5.2+d.latch_overlap-1.2)
    shoulder=min(keeper_top-.25,tip+5)
    depth=max(0,min(2,d.wall-d.latch_back_wall,shoulder-end-.25, end-d.edge_bevel-.4))
    # Four parallel-sided diagonal webs. Reserve the central detent window.
    web=d.latch_flexure_thickness or round(2*d.latch_nozzle,8)
    run=min(5,d.latch_width/2-4.4)
    dx=(web+.4)*5/math.hypot(run,5)
    return {'catch_web':web if d.latch_spring else 0,'catch_run':round(run,8),
            'catch_slot_inner':d.latch_width/2-.58*run-dx-.4,
            'catch_slot_edge':.22*run+dx-.4,
            'catch_scoop_depth':round(depth,7),
            'catch_scoop_start':round(end-depth,7),
            'catch_scoop_stop':round(shoulder,7),
            'catch_bevel_limit':min(1,round((d.latch_thickness-.4)/2,8)),
            'catch_tip':round(d.latch_length-3,8),'catch_face':round(3.3+d.latch_thickness,8),
            'catch_length_limit':round(front+12,7),'catch_sink':sink,'catch_pad':pad,'catch_centres':centres,'catch_axis_u':round(reach+3.5,8), 'catch_axis_z':d.floor+d.height-9,
            'catch_keeper_u':round(reach+5.2+d.latch_overlap,8), 'catch_width':d.latch_width, 'catch_pin_d':3,
            'catch_pin_length':3, 'catch_ear':3.2, 'catch_gap':d.latch_tolerance,
            # Keep the front snap throat independent of bearing clearance.
            'catch_bore':round(3.5+d.latch_joint_tolerance,8),
            'catch_min_spacing':round(2*(3.2+d.latch_tolerance)+.9,8)}


def pin_section(d):
    """Own convex root outline and inset, for a seam-free four-plane bevel."""
    r=d.hinge_diameter/2
    axis=d.depth/2+d.wall+(d.hinge_outset if d.hinge_mount=='offset' else 0)-r
    drop=max(r+.9,r*math.tan(math.radians(50))+.55,
             (d.hinge_outset if d.hinge_mount=='offset' else 0)-r+.9)
    if d.hinge_closed_rim:
        drop = max(drop, r + rim_geometry(d)['rim_profile_height'] + 1)
    segments=max(64,d.resolution)
    points=[(axis+r*math.cos(i*math.tau/segments),r*math.sin(i*math.tau/segments)) for i in range(segments)]
    # Recess the lower root face slightly into the shell: a coincident long
    # vertical face otherwise leaves export seams at the shell/roller union.
    points += [(d.depth/2+.15,-drop),(d.depth/2+d.wall-.02,-drop),(axis+r,0),(axis-r,0)]
    if d.hinge_closed_rim:
        points.append((d.depth/2+d.wall+.4, -drop))
    def cross(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    lower=[];upper=[]
    for sequence,chain in [(sorted(set(points)),lower),(sorted(set(points),reverse=True),upper)]:
        for p in sequence:
            while len(chain)>1 and cross(chain[-2],chain[-1],p)<=1e-10:chain.pop()
            chain.append(p)
    outer=lower[:-1]+upper[:-1]
    if d.hinge_end_bevel==0:return outer,outer
    lines=[]
    for a,b in zip(outer,outer[1:]+outer[:1]):
        dx,dy=b[0]-a[0],b[1]-a[1];length=math.hypot(dx,dy)
        nx,ny=-dy/length,dx/length
        lines.append((nx,ny,nx*a[0]+ny*a[1]+d.hinge_end_bevel))
    inset=[]
    for previous,current in zip(lines[-1:]+lines[:-1],lines):
        a,b,h=previous;c,e,k=current;det=a*e-b*c
        inset.append(((h*e-b*k)/det,(a*k-h*c)/det))
    if any(nx*x+ny*y<h-1e-7 for x,y in inset for nx,ny,h in lines):
        raise ValueError('Die Rollenfase ist für diese Wurzelkontur zu groß. Fase verkleinern oder Rollendurchmesser bzw. Wandstärke erhöhen.')
    return outer,inset


def is_pip(d):
    return (d.base_style=='plain' or d.height_mode=='total') and d.lid_style=='hinged' and d.hinge_style=='pip'


def reference_count(span, target):
    # Largest odd count whose centre spacing still reaches the requested pitch.
    pairs = math.floor((span/target-1)/2+1e-10)
    return max(3, 2*pairs+1)


def pip_geometry(d):
    """Common axis and print clearances for a captive pair, in mm."""
    radius=d.hinge_diameter/2
    extra=d.hinge_fit_extra
    free=d.hinge_relief_gap+extra
    gap=d.hinge_axial_gap+2*extra
    if free<.15:
        raise ValueError('Print-in-Place benötigt mindestens 0,15 mm Drehspiel.')
    # Thin walls need additional projection to keep an inner web.
    axis=max(radius*d.pip_outset+d.pip_separation/2,
             radius+free+.85-d.wall, d.pip_separation/2+.15)
    if d.hinge_closed_rim:
        # Preserve the entire wall up to the tongue. Only the supporting
        # wedges cross this plane, never the opposite rotating barrel.
        minimum=radius+max(free,d.pip_separation/2)
        axis=minimum if d.hinge_closed_position=='joined' else max(minimum+.15,axis)
    if axis+math.sqrt(2)*(radius+free)+1>min(d.height,d.lid_height):
        raise ValueError('Für diese Rollen die Ausladung oder den Durchmesser verkleinern.')
    tip=d.pip_nozzle/2
    socket=radius-d.hinge_end_bevel-max(.45,d.pip_nozzle)
    stud=socket-.1
    engagement=stud-tip-gap
    if engagement<max(.5,d.pip_nozzle,gap+.1):
        raise ValueError('Zu wenig Zapfeneingriff. Größere Rollen oder weniger Fase und Rollenspiel wählen.')
    span=d.width-2*d.outer_inset
    target=d.hinge_length_target if d.hinge_spacing_mode=='length' else d.hinge_segment_size
    count=max(3,round((span/target-1)/2)*2+1)
    if d.hinge_spacing_mode=='reference':
        count=reference_count(span,d.hinge_length_target)
    while count>=3 and span/count-gap<2*socket+.8:
        count-=2
    if count<3:
        raise ValueError('Die gerundete Rückwand ist für drei Print-in-Place-Rollen zu kurz.')
    pitch=span/count
    return dict(pip_axis=axis,pip_span=span,pip_socket=socket,pip_stud=stud,pip_tip=tip,
                pip_free=free,pip_count=count,pip_pitch=pitch,pip_gap=gap,
                pip_engagement=engagement,pip_lid_height=d.lid_height,
                pip_joint=d.rim_joint_gap if d.height_mode!='parts' or d.closure=='rim' or d.split_mode!='level' else .6)


def metal_pin(d):
    return d.lid_style=='hinged' and d.hinge_style=='pin' and d.hinge_pin=='metal'


def metal_layout(d):
    """Independent, coaxial bearings. Gaps are internal to each cut length."""
    length=d.metal_length
    usable=d.width-2*d.outer_inset-4
    space=max(8,2*pin_bore(d))
    capacity=min(3,math.floor((usable+space+1e-8)/(length+space)))
    count=max(1,capacity) if d.metal_count=='auto' else int(d.metal_count)
    gap=d.hinge_axial_gap+2*d.hinge_fit_extra
    minimum=max(3,1.25*pin_bore(d),2*d.hinge_end_bevel+1)
    shortest=3*minimum+2*gap
    longest=(usable-(count-1)*space)/count
    if longest<shortest-1e-8:
        raise ValueError('Metallscharnier: Zu wenig gerade Rückwand. Weniger Scharniere, dünnere Stifte oder eine breitere Box wählen.')
    if length>longest+1e-8:
        raise ValueError(f'Metallscharnier: Bei dieser Aufteilung höchstens {math.floor(longest*10+1e-7)/10:g} mm Stiftlänge wählen oder die Box verbreitern.')
    if length<shortest-1e-8:
        raise ValueError(f'Metallscharnier: Für drei tragende Rollen mindestens {math.ceil(shortest*10-1e-7)/10:g} mm Stiftlänge wählen.')
    # An odd number leaves both outer bearings on the lid.
    cells=3
    target=max(d.hinge_diameter,minimum+gap)
    while (length+gap)/(cells+2)>=target:
        cells+=2
    pitch=(length+gap)/cells
    first=-length/2 if count==1 else -usable/2
    step=0 if count==1 else (usable-length)/(count-1)
    segments=[[first+k*step+j*pitch,pitch-gap,1-j%2]
              for k in range(count) for j in range(cells)]
    return count,segments


def hinge_geometry(d):
    """Own full-back layout with special filament end bearings.

    Keep brackets on the straight wall. Adjustable target cell pitch, not an
    original parameter/formula. New pin styles have extended lid end bearings;
    the legacy layout is retained for existing saved print configurations.
    Filament has a left lid stop and a curved inlet in the closed right lid end.
    """
    if is_pip(d):
        g=pip_geometry(d)
        pitch=g['pip_pitch']
        gap=g['pip_gap']
        count=g['pip_count']
        segments=[[(i-count/2)*pitch+gap/2,pitch-gap,1-i%2] for i in range(count)]
        return g | dict(hinge_segments=segments,hinge_cells=count)
    span = d.width - 2*d.corner - 4
    count = 3
    while span/count > d.hinge_segment_size:
        count += 2
    pitch = span/count
    segments=[[i*pitch-span/2, pitch-d.hinge_axial_gap, i%2] for i in range(count)]
    if d.hinge_style == 'pin' and d.hinge_pin == 'filament':
        # Own special closed lid end bearings, regular shorter middle cells.
        end_length=min(14,span*.42)
        while count>3 and (span-2*end_length-(count-1)*d.hinge_axial_gap)/(count-2)<2:
            count-=2
        middle=(span-2*end_length-(count-1)*d.hinge_axial_gap)/(count-2)
        segments=[]
        x=-span/2
        for i in range(count):
            length=end_length if i in (0,count-1) else middle
            segments.append([x,length,1-i%2])
            x+=length+d.hinge_axial_gap
    terminal=span/2
    pin_length=span-d.hinge_axial_gap-1.2
    if d.hinge_style == 'pin' and d.hinge_pin == 'filament':
        angle=math.radians(75*d.filament_bend)
        radius=min(18,(segments[-1][1]-2.6)/math.sin(angle)) if angle else 0
        pin_length=span-2.6-radius*math.sin(angle)+radius*angle+4
    if d.hinge_style in ('pin','cone') and d.hinge_mount!='legacy':
        usable=d.width-2*d.outer_inset
        count=max(3,2*round((usable/d.hinge_segment_size-1)/2)+1)
        if d.hinge_spacing_mode=='reference':
            count=reference_count(usable,d.hinge_length_target)
        while count>3 and usable/count-d.hinge_axial_gap<2:
            count-=2
        if d.hinge_spacing_mode=='length':
            # Search the admissible discrete layouts by error in actual regular
            # length BEFORE additional fit allowance; do not reuse the reference
            # model's length-to-count formula. The allowance never changes count.
            candidates=range(3,max(3,math.floor(usable/(.8+d.hinge_axial_gap)))+1,2)
            count=min(candidates,key=lambda n:(abs(usable/n-d.hinge_axial_gap-d.hinge_length_target),n))
        pitch=usable/count
        gap=d.hinge_axial_gap+2*d.hinge_fit_extra
        segments=[]
        for i in range(count):
            left=-usable/2+i*pitch+gap/2
            length=pitch-gap
            if i==0:
                left-=d.shell_radius
                length+=d.shell_radius
            if i==count-1:length+=d.shell_radius
            segments.append([left,length,1-i%2])
        span=segments[-1][0]+segments[-1][1]-segments[0][0]
        r=d.hinge_diameter/2;corner_radius=d.shell_radius
        terminal=min(span/2,d.width/2+d.wall if r>=corner_radius else d.width/2-d.outer_inset+math.sqrt(corner_radius**2-(corner_radius-r)**2))
        pin_length=2*terminal-2.6
        if d.hinge_pin=='filament':
            angle=math.radians(75*d.filament_bend)
            radius=min(18,(terminal-segments[-1][0]-2.6)/math.sin(angle)) if angle else 0
            pin_length+=radius*angle-radius*math.sin(angle)+4
    active=d.lid_style=='hinged' and d.hinge_style in ('pin','cone') and d.hinge_mount!='legacy'
    if metal_pin(d):
        _,segments=metal_layout(d)
        count=len(segments)
        span=segments[-1][0]+segments[-1][1]-segments[0][0]
        terminal=span/2
        pin_length=d.metal_length
    solid_profile=active and (metal_pin(d) or d.hinge_style=='cone' or d.hinge_spacing_mode!='pitch' or (d.closure=='rim' and (d.rim_construction=='recessed' or d.rim_height_mode!='fixed' or d.rim_height!=3.2 or d.rim_clearance!=.18 or d.rim_inverted or d.rim_joint_gap!=.6)))
    outer,inset=pin_section(d) if solid_profile else ([],[])
    return {'hinge_terminal':terminal, 'hinge_cells':count, 'hinge_span':span,
            'hinge_solid_profile':solid_profile,'hinge_section_outer':outer,'hinge_section_inset':inset,
            'hinge_effective_gap':d.hinge_axial_gap+(2*d.hinge_fit_extra if active else 0),
            'hinge_effective_relief':d.hinge_relief_gap+(d.hinge_fit_extra if active else 0),
            'hinge_segments':segments,
            'snap_pin_length':min(1.6,(pitch-d.hinge_axial_gap-.6)/2),
            'hinge_bore_d':pin_bore(d),
            'hinge_stop':1.2 if d.hinge_pin == 'filament' else 0,
            'hinge_pin_length':pin_length if metal_pin(d) else round(pin_length, 1)}


def hinge_summary(d):
    """User-visible measured design values; never part of the saved file schema."""
    if d.lid_style!='hinged' or d.hinge_style not in ('pin','cone') or d.hinge_mount=='legacy':
        return None
    h=hinge_geometry(d)
    if metal_pin(d):
        n,_=metal_layout(d)
        return dict(metal_count=n,roller_diameter=d.hinge_diameter,outset=d.hinge_outset,
                    count=h['hinge_cells'],regular_length=h['hinge_segments'][0][1],
                    axial_gap=h['hinge_effective_gap'],relief_gap=h['hinge_effective_relief'])
    return {'count':h['hinge_cells'],
            'regular_length':min(s[1] for s in h['hinge_segments'][1:-1]),
            'axial_gap':h['hinge_effective_gap'],
            'relief_gap':h['hinge_effective_relief']}


def rim_geometry(d):
    height=d.rim_height if d.rim_height_mode=='fixed' else d.rim_hold*d.rim_height_factor
    rear=d.depth/2-max(d.corner,d.outer_inset)
    if d.hinge_style in ('pin','cone') and d.hinge_mount!='legacy':
        axis=d.depth/2+d.wall+(d.hinge_outset if d.hinge_mount=='offset' else 0)-d.hinge_diameter/2
        rear=min(rear,axis-d.hinge_diameter/2-.6)
    return {'rim_profile_height':height,'rim_profile_scale':height/3.2,
            'rim_rear_end':rear,
            'rim_retention':d.rim_hold-d.rim_clearance if d.rim_construction=='recessed' else d.rim_hold+.18-d.rim_clearance}


def new_design():
    """New app defaults; plain historical parameter dictionaries stay reproducible."""
    return parse({'divider_mode':'full','divider_percent':100,'hinge_closed_rim':True,'hinge_closed_position':'joined','rim_construction':'recessed','rim_height_mode':'factor',
                  'rim_clearance':.03,'rim_joint_gap':.1,'rim_inverted':True})


def rim_summary(d):
    return rim_geometry(d) if d.lid_style in ('hinged','loose') and d.closure=='rim' else None



def grid_geometry(d):
    floor=4.75+d.grid_bridge if d.grid_fill else d.wall
    return {'grid_outer_x':42*d.grid_x-.5,'grid_outer_y':42*d.grid_y-.5,
            'grid_body_height':(envelope(d) if d.height_mode=='total' and d.base_style=='gridfinity' else 7*d.grid_z),'grid_floor_z':floor,
            'grid_hole_d':d.grid_magnet_diameter+2*d.grid_magnet_clearance,
            'grid_hole_depth':d.grid_magnet_height+2*d.grid_magnet_clearance,
            'grid_notch_width':(min(4,.75*(d.grid_magnet_diameter+2*d.grid_magnet_clearance))
                                if d.grid_pocket_profile=='round' else 2) if d.grid_pry else 0,
            'grid_cover':d.grid_magnet_layers*d.grid_layer_height,
            'grid_hole_pitch':26 if d.grid_magnet_layout=='standard' else 26.5,
            'grid_roof':max(.6,2*d.grid_layer_height),
            'grid_boss_wall':max(.6,2*d.grid_line_width)}


def seal_geometry(d):
    """Dimensions at the middle of the effective wall, in millimetres."""
    web=(d.wall-d.seal_slot)/2
    strip=round(d.seal_slot-2*d.seal_play,8)
    compressed=d.seal_height*(100-d.seal_squeeze)/100
    # Use the effective joint after layer rounding. Separate part heights
    # retain the fixed clearance, even with a stored custom rim setting.
    slope=lid_profile.section(d)
    gap=slope['gap'] if slope else (0 if d.lid_style=='loose' else (.6 if d.height_mode=='parts' else d.rim_joint_gap))
    groove=round(compressed-gap,8)
    if web<.6-1e-8:
        raise ValueError(f'Für die Dichtungsnut mindestens {d.seal_slot+1.2:g} mm Wandstärke wählen oder die Nut verkleinern.')
    if strip<.8:
        raise ValueError('Die TPU-Dichtung braucht mindestens 0,8 mm Breite. Seitliches Spiel verringern oder Nut verbreitern.')
    if groove<.5 or groove>d.height/3:
        raise ValueError('Die Nuttiefe muss zwischen 0,5 mm und einem Drittel der Innenhöhe liegen. Dichtungshöhe oder Kompression ändern.')
    return dict(seal_snap_axis=3.55,seal_width=strip,seal_depth=groove,seal_web=round(web,8),
                seal_pressed=round(compressed,8),
                **(lid_profile.seal_path(slope['points'],compressed,gap) if slope and slope['drop'] else {}))


def layer_size(mm, layer):
    return round(math.floor(mm/layer+.5)*layer,8)


def envelope(d):
    dimension=7*d.grid_z if d.base_style=='gridfinity' else d.total_height+(2*d.wall if d.measure_from=='inside' else 0)
    remainder=0 if is_pip(d) else round(d.rim_joint_gap-math.floor(d.rim_joint_gap/d.build_layer+1e-9)*d.build_layer,8)
    return round(layer_size(dimension,d.build_layer)+remainder,8)


def height_settings(d):
    if d.height_mode!='total':
        return d
    if d.base_style=='gridfinity':
        if d.lid_style!='open':
            if d.grid_stack and d.wall<max(.8,2*d.build_layer):
                raise ValueError('Für das Stapeldach mindestens zwei Schichten Wandstärke wählen.')
            if d.lid_style=='hinged' and d.hinge_style=='pin' and d.hinge_mount=='legacy':
                raise ValueError('Gridfinity mit Stift benötigt eine aktuelle Scharnieranbindung.')
        d=replace(d,grid_layer_height=d.build_layer,grid_line_width=d.build_nozzle,
                  grid_stack_height=round(4.4-2*d.build_nozzle,8),ribs=False,lid_ribs=False,handle=False,split_mode='level')
    if is_pip(d) and not (.2<=d.build_nozzle<=1 and d.build_layer<=.5):
        raise ValueError('Print-in-Place benötigt 0,2 bis 1 mm Düsenbreite und höchstens 0,5 mm Schichthöhe.')
    if d.lid_style in ('hinged','loose') and d.closure=='magnets' and d.build_layer>.5:
        raise ValueError('Magnetverschluss benötigt höchstens 0,5 mm Schichthöhe.')
    if d.latch_spring and d.lid_style in ('hinged','loose') and d.closure=='latch' and not .2<=d.build_nozzle<=1:
        raise ValueError('Riegelfeder benötigt 0,2 bis 1 mm Düsenbreite.')
    return replace(d,floor=d.wall,lid_thickness=d.wall,pip_layer=d.build_layer,
                   pip_nozzle=d.build_nozzle,magnet_layer_height=d.build_layer,latch_nozzle=d.build_nozzle)


def split_height(d):
    rim=d.grid_stack_height if d.base_style=='gridfinity' and d.grid_stack and d.lid_style!='open' else 0
    outer=envelope(d)+rim
    # In print coordinates the cavity starts above the recessed seat and roof.
    # The stacking datum stays at the nominal raster height.
    d=replace(d,lid_thickness=round(d.wall+rim+(.8 if rim else 0),8))
    roof=0
    gap=0
    if d.lid_style=='flat':
        roof=d.lid_thickness
    elif d.lid_style!='open':
        if is_pip(d):
            gap=max(d.build_layer,layer_size(d.rim_joint_gap,d.build_layer))
            roof=(outer-gap)/2
        else:
            hinged=d.lid_style=='hinged'
            gap=d.rim_joint_gap if hinged or d.split_mode!='level' else 0
            offset=d.hinge_diameter if hinged else d.wall
            roof=layer_size(d.rear_offset+offset,d.build_layer)+rim
            if hinged and (d.hinge_style=='snap' or d.hinge_mount=='legacy'):
                roof=max(roof,15+rim+(d.rib_depth if d.ribs else 0),10+d.lid_thickness)
        lid=round(roof-d.lid_thickness,8)
        if not 5<=lid<=80:
            raise ValueError('Gesamthöhe oder Höhenversatz anpassen. Hinten sind 5 bis 80 mm Deckelinnenhöhe möglich.')
        d=replace(d,lid_height=lid,rim_joint_gap=gap if gap else d.rim_joint_gap)
    floor=grid_geometry(d)['grid_floor_z'] if d.base_style=='gridfinity' else d.floor
    body=round(outer-floor-roof-gap,8)
    if not (.8 if d.base_style=='gridfinity' else 5)<=body<=300:
        raise ValueError('Gesamthöhe oder Deckelversatz anpassen. Für das Unterteil bleibt keine zulässige Innenhöhe.')
    return replace(d,height=body,floor=floor)


def working_design(d):
    if metal_pin(d):
        # A horizontal print needs material above the peaked bore, even for
        # designs saved with the small filament rollers or the legacy mount.
        diameter=max(d.hinge_diameter,math.ceil((pin_bore(d)*math.sqrt(2)+1.6)*10)/10)
        d=replace(d,hinge_diameter=diameter,hinge_mount='offset',
                  hinge_outset=diameter+d.hinge_relief_gap+d.hinge_fit_extra+.15)
    if d.lid_style=='hinged' and d.hinge_style=='cone':
        if d.seal and d.closure=='latch' and d.base_style=='plain':
            raise ValueError('Für die Dichtung das randnahe Schnappscharnier oder ein Stiftscharnier wählen.')
        d=replace(d,hinge_mount='integrated',hinge_closed_rim=False,hinge_compact_clearance=True)
    d=height_settings(d)
    if d.height_mode=='total':
        if d.base_style=='gridfinity':
            d=replace(d,split_mode='level')
        d=split_height(d)
    if d.base_style=='plain' and d.lid_style=='open':
        # Keep inactive lid settings in the saved design only.
        d=replace(d,split_mode=d.open_split_mode,closure='none',guide=False,seal=False,
                  split_dividers=False)
    elif d.base_style!='plain' or d.lid_style not in ('hinged','loose'):
        d=replace(d,split_mode='level')
    elif d.height_mode!='total' and d.split_mode!='level' and not is_pip(d):
        rear=d.rear_offset
        if d.lid_style=='hinged':
            barrel=d.hinge_diameter if d.hinge_style in ('pin','cone') and d.hinge_mount!='legacy' else 8
            rear+=barrel-d.lid_thickness
        if not 5<=rear<=80:
            raise ValueError('Deckelform: Höhenversatz so wählen, dass hinten 5 bis 80 mm Deckelinnenhöhe bleiben.')
        d=replace(d,lid_height=round(rear,8))
    if d.base_style=='gridfinity':
        d=replace(d,finish='smooth')
    elif d.finish!='smooth':
        d=replace(d,wall=round(d.wall+surface.adjustment(d),8))
        if d.finish=='emboss' and surface.depth(d)==0:
            d=replace(d,finish='smooth')
    if d.radius_mode=='outside':
        d=replace(d,corner=max(1.6,d.outer_inset))
    active=d.seal and d.base_style=='plain' and d.lid_style in ('hinged','loose') and d.closure=='latch'
    if active and d.lid_style=='hinged':
        if d.hinge_style=='pin' and d.hinge_mount=='legacy':
            raise ValueError('Für die Dichtung bitte eine bündige oder ausladende Anbindung wählen. Feste Rollen unterbrechen die Nut.')
        # Keep the old rim settings in the saved design. Only the effective
        # geometry borrows the protected wall of the continuous hinge.
        d=replace(d,hinge_closed_rim=True,hinge_closed_position='joined' if is_pip(d) else 'outside',
                  rim_height_mode='fixed',rim_height=1.2)
    elif d.seal:
        d=replace(d,seal=active)
    if d.guide and (d.lid_style not in ('loose','hinged') or d.base_style!='plain' or d.closure=='rim' or d.seal):
        d=replace(d,guide=False)
    if is_pip(d):
        lid=round(d.height+d.floor-d.lid_thickness,8)
        if not 10<=lid<=80:
            raise ValueError('Print-in-Place benötigt 10 bis 80 mm Deckelinnenhöhe. Unterteilhöhe oder Dachstärke ändern.')
        # Both print faces sit on Z=0. Store the user's independent lid unchanged.
        gap=d.rim_joint_gap
        if d.height_mode!='parts' or d.closure=='rim' or d.split_mode!='level':
            gap=round(max(1,math.floor(gap/d.pip_layer+.5))*d.pip_layer,8)
        d=replace(d,lid_height=lid,rim_joint_gap=gap)
    closed = (d.hinge_closed_rim and d.base_style == 'plain' and d.lid_style == 'hinged'
              and (is_pip(d) or (d.hinge_style == 'pin' and d.hinge_mount != 'legacy'))
              and (d.seal or (d.closure == 'rim' and d.rim_construction == 'recessed')))
    if closed and is_pip(d):
        d=replace(d,hinge_outset=pip_geometry(d)['pip_axis']+d.hinge_diameter/2)
    elif closed:
        clearance = d.hinge_relief_gap + d.hinge_fit_extra
        # Keep the bearing circle and its running clearance outside the shell.
        # The root's movement relief is clipped against the protected rim.
        if d.hinge_closed_position == 'joined':
            bore = pin_bore(d)
            outset = d.hinge_diameter/2 + bore/2 + .6 + .15
        else:
            outset = d.hinge_diameter + clearance + .15
        d = replace(d, hinge_mount='offset', hinge_outset=outset)
    elif d.hinge_closed_rim:
        d = replace(d, hinge_closed_rim=False)
    if d.divider_mode=='full':
        available = d.height
        if d.base_style=='gridfinity' and d.height_mode!='total':
            grid = grid_geometry(d)
            available = grid['grid_body_height']-grid['grid_floor_z']
        elif d.lid_style=='flat':
            available -= d.lip_depth+d.lid_clearance
        d = replace(d, divider_height=round(max(0,available),8))
    elif d.divider_mode=='reference':
        # Work in print coordinates. A raised floor consumes part of the wall.
        grid_base = d.base_style=='gridfinity'
        floor = grid_geometry(d)['grid_floor_z'] if grid_base else d.floor
        available = d.height
        if grid_base and d.height_mode!='total':
            available = 7*d.grid_z-floor
        if grid_base or d.height_mode=='total':
            nominal = d.wall if grid_base else d.floor
            top = envelope(d) if d.height_mode=='total' else 7*d.grid_z
            target = nominal + (top-2*nominal)*d.divider_percent/100 - floor
        else:
            target = available*d.divider_percent/100
        if d.lid_style=='flat' and (not grid_base or d.height_mode=='total'):
            available -= d.lip_depth+d.lid_clearance
        d = replace(d, divider_height=round(max(0,min(available,target)),8) if d.divider_percent else 0)
    elif d.divider_mode=='percent':
        available = d.height
        if d.base_style=='gridfinity' and d.height_mode!='total':
            grid = grid_geometry(d)
            available = grid['grid_body_height']-grid['grid_floor_z']
        d = replace(d, divider_height=round(available*d.divider_percent/100, 8))
    if d.base_style != 'gridfinity':
        if d.measure_from == 'inside':
            return d
        return replace(d, measure_from='inside', width=round(d.width - 2*d.wall, 10),
                       depth=round(d.depth - 2*d.wall, 10))
    g=grid_geometry(d)
    return replace(d,width=g['grid_outer_x']-2*d.wall,depth=g['grid_outer_y']-2*d.wall,
                   height=d.height if d.height_mode=='total' else g['grid_body_height']-g['grid_floor_z'],floor=g['grid_floor_z'],
                   corner=max(.05,3.75-d.wall) if d.radius_mode=='inside' else max(.05,d.corner),edge_bevel=0,ribs=False,lid_ribs=False,
                   lid_style=d.lid_style if d.height_mode=='total' else 'open',handle=False)


def validate_grid(d):
    g=grid_geometry(d);height=g['grid_body_height']
    if d.height_mode=='total':
        height=split_height(d).height+g['grid_floor_z']
        if not d.grid_fill and d.lid_style!='open' and height<6:
            raise ValueError('Für den Deckel muss die Wand über die Rasterfüße hinausreichen. Höhenraster erhöhen.')
    if height-g['grid_floor_z']<.8:
        raise ValueError('Für Gridfinity mehr Höhenraster oder einen dünneren Boden wählen; mindestens0,8mm Innenhöhe müssen bleiben.')
    if d.grid_fill and d.grid_bridge<max(.4,2*d.grid_layer_height):
        raise ValueError('Der ebene Boden braucht mindestens zwei Druckschichten und0,4mm Brückendicke. Boden verstärken oder Schichthöhe verringern.')
    if d.grid_stack:
        minimum=max(.4,2*d.grid_line_width)
        if d.grid_stack_height>4.5-minimum+1e-9:
            raise ValueError('Der Stapelrand wird oben zu dünn. Randhöhe oder Linienbreite verringern; mindestens zwei Linien müssen stehen bleiben.')
        if height-g['grid_floor_z']<.4+max(0,3.05-d.wall):
            raise ValueError('Für die innere Stapelauflage mehr Höhenraster oder weniger Bodendicke wählen.')
    if d.grid_magnets:
        top=g['grid_cover']+g['grid_hole_depth']
        if top+g['grid_roof']>min(height-.8,g['grid_floor_z'] if d.grid_fill else height-.8):
            raise ValueError('Über den Magnettaschen fehlt Material. Boden bzw. Box höher machen, Magnete verkleinern oder weniger Bodenschichten wählen.')
        z=min(g['grid_cover'],4.75)
        half=17.8+min(z,.8)+max(0,z-2.6)
        if g['grid_hole_pitch']/2+g['grid_hole_d']/2+g['grid_boss_wall']>half:
            raise ValueError('Die Magnettaschen kommen dem Fußrand zu nahe. Kleinere Magnete oder weniger Passungsspiel wählen.')
        if g['grid_hole_pitch']-g['grid_hole_d']<g['grid_boss_wall']:
            raise ValueError('Zwischen den Magnettaschen bleibt zu wenig Material.')


def design_summary(d):
    e=working_design(d)
    size={k:getattr(e,k) for k in ['width','depth','height','floor','corner']}
    if e.handle:size['grip']=handle_geometry(e)
    size.update(outer_corner=e.shell_radius,corner_wall=e.corner_wall)
    if e.closure=='latch' and e.lid_style in ('hinged','loose'):
        mounting=latch_geometry(e)
        size['latch_centres']=mounting['catch_centres']
        if e.extra_finger_clearance:
            size['scoop_depth']=mounting['catch_scoop_depth']
            size['scoop_skin']=round(e.wall-mounting['catch_scoop_depth'],7)
        size['latch_bore']=mounting['catch_bore']
        size['latch_radial']=round((mounting['catch_bore']-mounting['catch_pin_d'])/2,8)
        size['latch_engagement']=round(mounting['catch_pin_length']-mounting['catch_gap'],8)
        size['latch_web']=mounting['catch_web']
        size['latch_bevel_limit']=mounting['catch_bevel_limit']
        size['latch_tip_skin']=round(e.latch_thickness-2*e.latch_chamfer,8)
        size['latch_face']=mounting['catch_face']
        size['latch_print_height']=round(mounting['catch_face']+3,8)
        size['latch_free_end']=round(d.latch_length-17.7,8)
        size['latch_roof_gap']=round(mounting['catch_length_limit']-d.latch_length,7)
        size['latch_sink']=mounting['catch_sink']
        size['latch_pad']=mounting['catch_pad']
        size['latch_skin']=round(e.wall+mounting['catch_pad']-mounting['catch_sink'],8)
    magnets=magnet_geometry(e)
    if magnets:size['magnets']=magnets
    size['wall']=e.wall
    slope=lid_profile.section(e)
    if slope:size['slope']=slope
    tab=surface.thumb(e,slope)
    if tab:size['tab']=tab
    pocket=surface.finger_pocket(e,slope)
    if pocket:size['pocket']=pocket
    if e.wrap_corners and e.finish!='smooth':size['minimum_corner']=surface.minimum_corner(e)
    size['divider_height']=e.divider_height
    size['shell_width'] = e.width + 2*e.wall
    size['shell_depth'] = e.depth + 2*e.wall
    if d.height_mode=='rugged' and e.lid_style=='hinged':
        size['joint']=e.rim_joint_gap
    if d.height_mode=='total':
        size.update(total= envelope(d),roof=e.lid_thickness,rear_lid=e.lid_height,
                    joint=e.rim_joint_gap if e.lid_style!='open' and (e.lid_style=='hinged' or e.split_mode!='level') else 0)
    g=grid_geometry(e) if d.base_style=='gridfinity' else None
    if g:
        g.update(overall_height=round(g['grid_body_height']+(e.grid_stack_height if d.grid_stack else 0),8),
                 magnet_count=4*d.grid_x*d.grid_y if d.grid_magnets else 0)
        if d.grid_stack and e.lid_style!='open':
            g.update(lid_stack=e.grid_stack_height,seat_depth=round(e.grid_stack_height+.8,8))
    return {'size':size,'grid':g,'hinge':hinge_summary(e),'rim':rim_summary(e),
            'seal': seal_geometry(e) if e.seal else None,
            'pip': pip_geometry(e) if is_pip(e) else None,
            'pin_bore': pin_bore(e) if e.lid_style=='hinged' and e.hinge_style=='pin' else None,
            'pin_length': hinge_geometry(e)['hinge_pin_length'] if e.lid_style=='hinged' and e.hinge_style=='pin' else None,
            'closed_hinge': {'outset': e.hinge_outset,
                             'axis_outside': e.hinge_outset-e.hinge_diameter/2}
                            if e.hinge_closed_rim else None}
