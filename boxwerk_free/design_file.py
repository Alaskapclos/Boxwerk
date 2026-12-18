# SPDX-License-Identifier: AGPL-3.0-only
"""Own versioned design exchange, separate from private Boxwerk files."""
from .model import parse, partitions, hinge_summary, rim_summary, design_summary


def validate_project(project):
    if not isinstance(project,dict) or set(project)!={'name','bedX','bedY'}:
        raise ValueError('Unvollständige Projektangaben.')
    name=project['name']
    if not isinstance(name,str) or not name.strip() or len(name)>60 or not name.isprintable():
        raise ValueError('Ungültiger Projektname.')
    if any(type(project[k]) is not int or not 1<=project[k]<=9007199254740991 for k in ('bedX','bedY')):
        raise ValueError('Ungültige Druckbettmaße.')
    return project


def unpack_design(value):
    extra={}
    if not isinstance(value,dict) or not value:
        raise ValueError('Bitte eine Boxwerk-Free-Entwurfsdatei wählen.')
    if 'format' in value or 'version' in value or 'design' in value:
        if value.get('format')!='boxwerk-free':
            raise ValueError('Diese Datei gehört nicht zum freien Boxwerk-Format. Alte Boxwerk-Dateien benötigen eine gesonderte Übertragung.')
        if type(value.get('version')) is not int or value['version']!=1:
            raise ValueError('Diese Entwurfsdateiversion wird noch nicht unterstützt.')
        if 'project' in value:
            extra['project']=validate_project(value['project'])
        if set(value)-{'project'}!={'format','version','design'}:
            raise ValueError('Die Entwurfsdatei enthält unbekannte Angaben; sie wird nicht unvollständig geladen.')
        value=value['design']
    if isinstance(value,dict) and 'hinge_mount' not in value:
        # Existing files must reproduce their validated hardware, not silently
        # switch to the new default hinge. Inactive numeric choices are retained.
        value={'hinge_mount':'legacy','hinge_segment_size':6,'hinge_axial_gap':.5}|value
    d=parse(value)
    walls,leaves=partitions(d)
    return {'design':d.data(),'walls':walls,'leaves':leaves,**design_summary(d),
            'file':{'format':'boxwerk-free','version':1,'design':d.data(),**extra}}
