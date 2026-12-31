# SPDX-License-Identifier: AGPL-3.0-only
"""Vertical section in assembly coordinates. Positive y points at the hinge."""
from math import atan2, degrees, radians, tan, sin, cos, pi


def section(d):
    if d.split_mode=='level' or d.lid_style not in ('loose','hinged','open'):
        return None
    front=d.depth*d.front_land
    rear=d.depth*d.rear_land
    run=d.depth-front-rear
    if run<.5:
        raise ValueError('Deckelform: Zwischen beiden Einzügen mindestens 0,5 mm für die Schräge lassen.')
    if d.split_mode=='angle' and d.split_angle>=90:
        raise ValueError('Deckelform: Für eine senkrechte Stufe fehlt eine Schräge. Winkel unter 90° wählen.')
    fall=run*tan(radians(d.split_angle)) if d.split_mode=='angle' else d.front_drop
    if d.height_mode=='total':
        fall=round(int(fall/d.build_layer+.500000001)*d.build_layer,8)
    a=atan2(fall,run)
    tip=d.height-fall
    rim=d.rim_height if d.rim_height_mode=='fixed' else d.rim_hold*d.rim_height_factor
    reserve=max(2,d.edge_bevel+1-d.floor,rim+1 if d.closure=='rim' else 0,26 if d.closure=='latch' else 0)
    if tip<reserve-1e-7:
        raise ValueError(f'Deckelform: Vorne bleiben zu wenig Wandhöhe. Absenkung auf höchstens {max(0,d.height-reserve):.2f} mm oder Winkel verkleinern.')
    if (d.closure=='rim' or d.guide) and (d.corner<.2 or d.shell_radius<.2 or min(d.width,d.depth)-2*max(d.corner,d.outer_inset)<1):
        raise ValueError('Deckelform: Für die Deckelzunge innen und außen mindestens 0,2 mm Radius und 1 mm gerade Seiten vorsehen.')
    # Quadratic fillets stop short of the end lands. Keep the hinge in a
    # horizontal region and make the snap rail turn only on the straight sides.
    pad=max(d.corner,d.outer_inset)+.2 if d.closure=='rim' or d.guide or d.seal else 0
    back=max(pad,d.hinge_diameter+1 if d.lid_style=='hinged' else 0)
    if rear<back or front<pad:
        raise ValueError(f'Deckelform: Einzug vorne auf mindestens {pad/d.depth:.3f} und hinten auf mindestens {back/d.depth:.3f} erhöhen, damit Rand und Scharnier Platz haben.')
    lo=front-d.depth/2
    hi=d.depth/2-rear
    fa=min(run*.48,front-pad)*d.front_curve
    fb=min(run*.48,rear-back)*d.rear_curve
    m=fall/run
    points=[[-d.depth/2-d.wall-20,fall]]
    for y,z,k,sign in ((lo,fall,fa,-1),(hi,0,fb,1)):
        if k<.001:
            points.append([y,z])
            continue
        for i in range(13):
            t=i/12
            dz=-m*k*t*t if sign<0 else m*k*(1-t)**2
            points.append([y+k*(2*t-1),z+dz])
    points.append([d.depth/2+d.wall+20,0])
    result=dict(drop=round(fall,7),angle=degrees(a),front_height=tip,rear_lid=d.lid_height,
                front_lid=d.lid_height+fall,points=[[round(y,7),round(z,7)] for y,z in points],
                gap=0 if d.lid_style=='open' else d.rim_joint_gap,wall_end=hi)
    if d.closure=='rim' and d.rim_construction=='raised' and d.lid_style in ('loose','hinged'):
        result['raised']=raised_profiles(d,rim)
    return result


def seal_path(points,pressed,gap):
    """Intersect neighbouring offset lines to keep compression normal to the lid."""
    from math import hypot
    segments=[]
    extra=0.
    for (a,h),(b,k) in zip(points,points[1:]):
        length=hypot(b-a,k-h)
        extra+=length-(b-a)
        segments.append(((h-k)/length,(b-a)/length))
    bed=[]
    for i,(y,z) in enumerate(points):
        u,v=segments[max(0,i-1)]
        x,t=segments[min(i,len(segments)-1)]
        scale=pressed/(1+u*x+v*t)
        p=[round(y+scale*(u+x),7),round(z-gap+scale*(v+t),7)]
        if bed and p[0]-bed[-1][0]<.0001:
            raise ValueError('TPU-Nut: Übergänge stärker runden, Absenkung oder Dichtungshöhe verkleinern.')
        bed.append(p)
    return dict(seal_bed=bed,seal_extra=round(extra,7))


def raised_profiles(d,rim):
    # All heights are relative to the local split in each part's print frame.
    # Radial distances are measured from the inside of the box wall.
    q=rim/3.2
    seat=d.wall-1.5
    crest=seat+.12+d.rim_hold
    c=d.rim_clearance
    gap=d.rim_joint_gap
    if gap+.05>1.05*q or 5*q+.8>d.lid_height+gap:
        raise ValueError('Deckelform: Profilhöhe an Deckelfuge und hintere Deckelhöhe anpassen.')
    def layer(z,low,high):
        return [z,d.wall-high,d.wall-low] if d.rim_inverted else [z,low,high]
    base=max(.02 if d.rim_inverted else 0,seat-1.2)
    tongue=[layer(z,base,r) for z,r in [(-.1,seat),(1.2*q,seat),(1.7*q,crest),
            (2*q,crest),(2.5*q,seat),(3*q,seat),(rim,seat-.2)]]
    extent=-(d.rib_depth if d.ribs and d.lid_ribs and d.rim_inverted else 0)-.08
    socket=[layer(z,extent,r) for z,r in [(gap-5*q,.03),(gap-3.6*q,seat+c),
            (gap-2.6*q,crest+c),(gap-1.7*q,crest+c),(gap-1.05*q,seat-.06+c),(.1,seat-.06+c)]]
    return dict(tongue=tongue,socket=socket)



def rail(d,section,cover,rim):
    """Sweep a small detent section along the shared sloping perimeter."""
    if 'raised' in section:
        levels=section['raised']['socket' if cover else 'tongue']
        # The lid is mirrored in Y. Reverse the body path for outward faces.
        rows=levels if cover else levels[::-1]
        profile=[(b,z) for z,a,b in rows]+[(a,z) for z,a,b in reversed(rows)]
        return sweep(d,section,cover,[(r,z-section['gap'] if cover else -z) for r,z in profile],True)
    gap=section['gap']
    stop=rim-.08 if cover else rim
    def edge(t):
        u=min(1,abs(t/rim-.55)/.28)
        return d.wall/2-d.rim_hold/2+d.rim_hold*(1+cos(u*pi))/2
    start=-gap-.2 if cover else -.3
    spine=.045 if cover else -.08
    profile=[(spine,start),(edge(0),start)]
    profile.extend((edge(t),t) for t in [rim*i/24 for i in range(6,21) if rim*i/24<stop-.001]+[stop])
    profile.append((spine,stop))
    profile=[(u-d.rim_clearance if cover and u!=spine else u,t) for u,t in profile]
    return sweep(d,section,cover,profile,d.rim_inverted)


def guide_track(d,section,cover):
    """Matching inner tongue and shoulder, with clearance shared between halves."""
    if not section:
        # Match the hinge seam in kernel.scad, including layer-rounded heights.
        gap = 0
        if d.lid_style == 'hinged':
            gap = .6 if d.height_mode == 'parts' else d.rim_joint_gap
        section=dict(points=[],drop=0,gap=gap)
    allowance=d.guide_play/2*(-1 if cover else 1)
    start=-section['gap']-.15 if cover else -.15
    end=d.guide_height+allowance
    root=d.wall/2+d.guide_offset/2+allowance
    tip=d.wall/2-d.guide_offset+allowance
    inside=.025 if cover else -.08
    return sweep(d,section,cover,[(inside,start),(root,start),(root,0),
                                  (tip,end),(inside,end)],True)


def sweep(d,section,cover,profile,inner):
    half_x=d.width/2-d.corner
    half_y=d.depth/2-d.corner
    # Each station gives centre XY, outward unit normal, and local drop.
    stations=[]
    quarter=d.resolution//4
    middle=[(y,z) for y,z in section['points'] if abs(y)<min(half_y,d.depth/2-d.outer_inset)]
    for k,(sx,sy) in enumerate(((1,-1),(1,1),(-1,1),(-1,-1))):
        for i in range(quarter+1):
            angle=radians(90*(k-1)+90*i/quarter)
            stations.append((sx*half_x,sy*half_y,cos(angle),sin(angle),section['drop'] if sy<0 else 0))
        if k in (0,2):
            for y,z in (middle if k==0 else reversed(middle)):
                stations.append((sx*half_x,y,sx,0,z))
    # z is measured down from the body shoulder in the closed assembly.
    gap=section['gap']
    points=[]
    faces=[]
    n=len(stations)
    for j,(offset,t) in enumerate(profile):
        u=offset if inner else d.wall-offset
        shift=(d.outer_inset-d.corner)*max(0,min(1,u/d.wall))
        radius=d.corner+u+shift
        for i,(x,y,nx,ny,z) in enumerate(stations):
            # Keep straight-side stations at the same height on both
            # profiles. Corner centres migrate as the radius changes.
            if shift:
                x-=shift if x>0 else -shift
                if abs(y)==half_y:
                    y-=shift if y>0 else -shift
            point=[x+nx*radius,y+ny*radius,d.floor+d.height-z-t]
            if cover:
                point[1]*=-1
                point[2]=d.lid_height+d.lid_thickness+gap+z+t
            points.append([round(v,7) for v in point])
            a=j*n+i
            b=j*n+(i+1)%n
            c=(b+n)%(n*len(profile))
            e=(a+n)%(n*len(profile))
            faces.extend([[a,b,c],[a,c,e]] if inner else [[a,c,b],[a,e,c]])
    return points,faces
