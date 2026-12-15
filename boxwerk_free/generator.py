# SPDX-License-Identifier: AGPL-3.0-only
"""Fixed SCAD kernel and numeric parameters only; no client-supplied source."""
from pathlib import Path
import json
from .surface import cutters, thumb, finger_pocket
from .lid_profile import section, rail, guide_track
import math
from .model import magnet_geometry, parse, partitions, divider_joints, handle_geometry, latch_geometry, hinge_geometry, rim_geometry, working_design, grid_geometry, is_pip, seal_geometry

ROOT = Path(__file__).resolve().parent


def generate(data, part='body', *, collision_angle=None, handle_angle=0, latch_angle=110, latch_flex=0, snap_mount_shift=0, lid_lift=0):
    d = working_design(parse(data))
    parts = {'body':0, 'lid':1, 'collision':2, 'handle':3, 'handle_mounts':4,
             'handle_collision':5, 'lid_handle_collision':6, 'latch':7,
             'latch_collision':8, 'lid_latch_collision':9, 'assembly':10, 'rim_core_collision':11, 'snap_mount_collision':12, 'lift_collision':13, 'pip':14, 'seal':15}
    collision = part in ('collision','handle_collision','lid_handle_collision','latch_collision','lid_latch_collision','rim_core_collision','snap_mount_collision','lift_collision')
    if part not in parts or (collision and part != 'lift_collision' and collision_angle is None):
        raise ValueError('Unbekanntes Bauteil oder fehlender Prüfwinkel.')
    if part=='seal' and not d.seal:
        raise ValueError('TPU-Dichtung mit hohem Deckel und Klappriegel aktivieren.')
    if part=='pip' and not is_pip(d):
        raise ValueError('Bitte den Klappdeckel mit Print-in-Place-Scharnier wählen.')
    if d.lid_style == 'open' and part in ('lid','collision','lid_handle_collision','latch','latch_collision','lid_latch_collision','rim_core_collision','snap_mount_collision','lift_collision'):
        raise ValueError('Die offene Box hat keinen Deckel oder Verschluss zum Exportieren oder Prüfen.')
    if part in ('collision','lid_handle_collision','lid_latch_collision','rim_core_collision','snap_mount_collision') and d.lid_style != 'hinged':
        raise ValueError('Eine Drehprüfung gehört zum Klappdeckel; abnehmbare Deckel werden senkrecht angehoben.')
    if part == 'lift_collision' and d.lid_style not in ('flat','loose'):
        raise ValueError('Die Abhebeprüfung benötigt einen abnehmbaren oder flachen Deckel.')
    if part == 'snap_mount_collision' and d.hinge_style not in ('snap','cone'):
        raise ValueError('Die Einklipsprüfung benötigt ein Schnappscharnier.')
    if part in ('handle','handle_mounts','handle_collision','lid_handle_collision') and not d.handle:
        raise ValueError('Bitte zuerst den klappbaren Griff einschalten.')
    if part == 'lid_handle_collision' and d.lid_style != 'hinged':
        raise ValueError('Der flache Auflegedeckel hat kein Scharnier.')
    if part in ('latch','latch_collision','lid_latch_collision') and (d.lid_style not in ('hinged','loose') or d.closure != 'latch'):
        raise ValueError('Bitte hohen Klappdeckel und Klappriegel als Verschluss wählen.')
    seconds = (600 if d.base_style=='gridfinity' else 120) if d.time_limit=='auto' else int(d.time_limit)*60
    values = d.data()
    values.update(shell_radius=d.shell_radius,outer_inset=d.outer_inset)
    values.pop('time_limit')
    values.pop('tree')
    walls, leaves = partitions(d)
    values['joints'] = divider_joints(d,walls,leaves)
    values['walls'] = [w for w in walls if len(w)==4 and d.divider_height>0]
    values['individual_walls'] = [w for w in walls if len(w)==5]
    values['wall_levels'] = sorted({w[4] for w in values['individual_walls']} |
                                   ({d.divider_height} if values['walls'] else set()))
    values['bevel_cells'] = [[c['x'],c['y'],c['width'],c['depth']] for c in leaves] if values['wall_levels'] and (d.divider_bevel or d.divider_mode=='reference') else []
    values['part'] = parts[part]
    if d.seal:
        values.update(seal_geometry(d))
    values.update(handle_geometry(d))
    magnets=magnet_geometry(d)
    values['mag_active']=bool(magnets)
    if magnets:values.update(magnets)
    values.update(latch_geometry(d))
    values.update(hinge_geometry(d))
    values.update(rim_geometry(d))
    values.update(grid_geometry(d))
    if d.base_style=='gridfinity' and d.height_mode=='total':
        values['grid_body_height']=round(d.floor+d.height,8)
    slope=section(d)
    values.update(inclined=bool(slope),split_drop=0)
    tab=thumb(d,slope)
    if tab:values.update(tab)
    pocket=finger_pocket(d,slope)
    values['pocket_active']=bool(pocket)
    if pocket:values.update(pocket)
    if slope:
        values.update(split_drop=slope['drop'],split_path=slope['points'],split_end=slope['wall_end'])
        values['grip_axis_z']-=slope['drop']
        values['catch_axis_z']-=slope['drop']
    for label,value,upper in [("Riegelwinkel",latch_angle,180),("Federweg",latch_flex,4)]:
        if type(value) not in (int,float) or not math.isfinite(value) or not 0 <= value <= upper:
            raise ValueError(f"{label} ist für die Geometrieprüfung ungültig.")
    if type(snap_mount_shift) not in (int,float) or not math.isfinite(snap_mount_shift) or not 0 <= snap_mount_shift <= 8:
        raise ValueError('Montageversatz muss zwischen 0 und 8 mm liegen.')
    if type(lid_lift) not in (int,float) or not math.isfinite(lid_lift) or not 0 <= lid_lift <= 500:
        raise ValueError('Abhebehöhe muss zwischen 0 und 500 mm liegen.')
    values['lid_lift'] = lid_lift
    values['snap_mount_shift'] = snap_mount_shift
    values["latch_angle"] = latch_angle
    values["latch_flex"] = latch_flex
    if type(handle_angle) not in (int,float) or not math.isfinite(handle_angle) or not 0 <= handle_angle <= 180:
        raise ValueError('Griffwinkel muss zwischen 0 und 180 Grad liegen.')
    values['handle_angle'] = handle_angle
    if collision_angle is not None:
        if type(collision_angle) not in (int,float) or not math.isfinite(collision_angle) or not 0 <= collision_angle <= 180:
            raise ValueError('Öffnungswinkel muss zwischen 0 und 180 Grad liegen.')
        values['open_angle'] = collision_angle
    source = '\n'.join(f'{key}={json.dumps(value)};' for key,value in values.items())
    source += '\n'+(ROOT/'kernel.scad').read_text() + '\n'+(ROOT/'handle.scad').read_text() + '\n'+(ROOT/'latch.scad').read_text() + '\n'+(ROOT/'snaprim.scad').read_text() + '\n'+(ROOT/'snap_hinge.scad').read_text() + '\n'+(ROOT/'gridfinity.scad').read_text()
    source += '\n'+(ROOT/'magnets.scad').read_text()+'\n'+(ROOT/'lid_profile.scad').read_text()
    if d.guide or (slope and d.closure=='rim'):
        for cover,mod in ((False,'base_track'),(True,'cover_track')):
            points,faces=guide_track(d,slope,cover) if d.guide else rail(d,slope,cover,values['rim_profile_height'])
            source+=f'\nmodule {mod}(){{polyhedron({json.dumps(points)},{json.dumps(faces)},convexity=12);}}'
    source += cutters(d,part)
    if is_pip(d):
        source += '\n'+(ROOT/'pip.scad').read_text()
    return source, seconds, collision
