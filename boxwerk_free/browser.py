# SPDX-License-Identifier: AGPL-3.0-only
"""Only JSON data passes from the editor into the generator."""
import json
from .design_file import unpack_design
from .model import new_design, parse, partitions, design_summary
from .generator import generate

def dispatch(action, payload):
    data=json.loads(payload)
    try:
        if action=='defaults':
            result=new_design().data()
        elif action=='layout':
            d=parse(data)
            walls,leaves=partitions(d)
            result=dict(design=d.data(),walls=walls,leaves=leaves,**design_summary(d))
        elif action=='validate':
            result=unpack_design(data)
        elif action in ('body','lid','handle','handle_mounts','pip','latch','seal'):
            return generate(data,action)[0]
        else:
            raise ValueError('Unbekanntes Bauteil.')
        return json.dumps(result,allow_nan=False)
    except ValueError as err:
        return json.dumps({'error':str(err)})
