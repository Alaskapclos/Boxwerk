# SPDX-License-Identifier: AGPL-3.0-only
"""Independent sampled wall relief. Positions are in print coordinates (mm)."""
from math import radians, tan, ceil, cos, sin, sqrt, tau, floor
from functools import lru_cache
import json
from .lid_profile import section

PATTERNS=('bands','kite','grain','channel','waves','stone','tile','blocks','cells','flutes','voronoi','japandi','grain_classic')
LATTICES=('honeycomb','braid','gyroid','weave3','hex3','gyro3','voronoi','basket','asanoha','herringbone','bamboo','slots')


def depth(d):
    return d.grain_depth if d.motif in ('grain','grain_classic') else abs(d.relief)


def adjustment(d):
    return depth(d)*d.wall_share if d.base_style=='plain' and d.finish!='smooth' else 0


def clamp(v):
    return min(1,max(0,v))


def hex_distance(x,y):
    def cell(u,v):
        a=abs(u-round(u))
        b=abs(v-round(v/sqrt(3))*sqrt(3))
        return max(2*a,a+sqrt(3)*b)
    return min(cell(x,y),cell(x+.5,y+sqrt(3)/2))


def timber(x,y,strength):
    # Coordinates across and along the fibres, in mean ring spacings.
    k=strength/100
    a=x+.13*sin(1.7*x)+.23*sin(.69*x+.2)
    a+=k*(.64*sin(.33*x+.18*y)+.42*sin(.13*x-.36*y)+.09*sin(.82*y+.6*x))
    # Tangential cut through a branch. Deflect nearby fibres outwards
    # and blend them into eccentric closed rings inside the eye.
    i=floor(x/18)
    j=floor(y/31)
    dx=x-18*i-9-1.6*sin(7.4*i+2.1*j)
    dy=y-31*j-14-1.3*sin(2.2*i-4.7*j)
    dx+=dy*.105*sin(i+j+1)
    size=.92+.17*sin(3*i+j)
    r=sqrt(dx*dx+.24*dy*dy)
    bend=clamp(1-r/5.9)
    a-=k*dx*bend*bend*2.75
    a+=.07*sin(3.2*a+.52*y)+.055*k*sin(1.7*y+.8*x)
    # Uneven earlywood and latewood, with a fainter secondary fibre.
    band=.5+.5*cos(tau*a)
    t=(.68+.21*sin(a*2.4+.12*y))*band**2+.16*(.5+.5*sin(tau*(a*2+.21)))**3
    if r<3.3:
        radius=r/size+.10*sin(1.32*dy)+.08*dx+.038*dy
        fade=clamp((2.8-radius)*.9)*min(1,1.6*k)*clamp((3.3-r)*2)
        eye=.1+.79*(.5+.5*cos(tau*(radius+.055*radius**2)))**2
        eye=max(eye,clamp(1.6-1.7*radius))
        t+=fade*(eye-t)
    return clamp(t)*(.22+.78*k)


@lru_cache(maxsize=4096)
def seed(i,j):
    # Stable integer mixing, also deterministic on WebAssembly.
    n=(i*2654435761+j*2246822519+374761393)&0xffffffff
    n=((n^(n>>16))*0x7feb352d)&0xffffffff
    n=((n^(n>>15))*0x846ca68b)&0xffffffff
    n^=n>>16
    return .1+.8*(n&65535)/65535, .1+.8*(n>>16)/65535


def cell_distance(u,v,wrap_x=0,wrap_y=0,width=.19):
    # Jitter one site per tile. Repeat the sites across the belt seam,
    # preserving the coordinates of the translated neighbour.
    x,y=floor(u),floor(v)
    sites=[]
    for j in range(y-2,y+3):
        for i in range(x-2,x+3):
            if (i+.5-u)**2+(j+.5-v)**2>4.5:
                continue
            a,b=seed(i%wrap_x if wrap_x else i,j%wrap_y if wrap_y else j)
            sites.append(((i+a-u)**2+(j+b-v)**2,i+a,j+b))
    # Distance to the closest bisector, including at triple junctions.
    best,cx,cy=min(sites)
    for d,sx,sy in sites:
        if (sx,sy)==(cx,cy):
            continue
        if d-best<width*4:
            width=min(width,(d-best)/sqrt((cx-sx)**2+(cy-sy)**2))
    return width


def voronoi(u,v,wrap_x=0,wrap_y=0):
    t=1-cell_distance(u,v,wrap_x,wrap_y)/.19
    return t*t*(3-2*t)


def japandi(u,v):
    # Three nested round arches, mirrored at the foot of each row.
    x=abs(u-floor(u)-.5)
    y=max(0,abs(v-2*round(v/2))-.51)
    r=sqrt(x*x+y*y)
    distance=min(abs(r-a) for a in (.125,.275,.425))
    t=clamp((.058-distance)/.043)
    return t*t*(3-2*t)


def field(d,x,y,repeats=0):
    if d.turn_pattern:
        x,y=y,-x
    if d.motif=='grain':
        return timber(x/d.grain_pitch,y/d.grain_pitch,d.grain_strength)
    if d.motif=='grain_classic':
        # Warped growth rings with two incommensurable harmonics.
        k=d.grain_strength/100
        u=x/d.grain_pitch
        z=y/d.grain_pitch
        a=tau*(u+k*(.62*sin(.41*z+.23*u)+.16*sin(.81*z-.7*u)))
        return (.2+.8*k)*(.5+.5*cos(a))**3
    u,v=x/d.period,y/d.period
    a,b=abs(u-round(u))*2,abs(v-round(v))*2
    if d.motif=='voronoi':
        h=voronoi(u,v,0,repeats) if d.turn_pattern else voronoi(u,v,repeats)
    elif d.motif=='japandi': h=japandi(u,v)
    elif d.motif=='kite': h=max(a,b)
    elif d.motif=='tile': h=clamp((abs(a+b-1)-.09)*4)
    elif d.motif=='bands': h=clamp(.5+2.2*sin(tau*(u+v)))
    elif d.motif=='waves': h=.5+.25*(cos(tau*u)+cos(tau*v))
    elif d.motif=='channel': h=.5+.5*cos(tau*2*u)
    elif d.motif=='flutes': h=clamp((a-.4)*6)
    elif d.motif=='cells': h=clamp((hex_distance(u,v)-.7)*5)
    elif d.motif=='blocks':
        h=max(cos(tau*u),cos(tau*(v*.866-u*.5)),cos(tau*(v*.866+u*.5)))
    else:
        h=.5+.19*sin(12*u+32*v)+.17*sin(35*u-11*v)+.14*cos(45*u+21*v)
    return clamp(h if d.relief>=0 else 1-h)


def opening(d,x,z,repeat=0):
    u,v=x/d.cell_pitch,z/d.cell_pitch
    if d.lattice in ('asanoha','herringbone','bamboo','slots'):
        if d.lattice=='asanoha':
            # Fold a triangular grid into barycentric coordinates. Each leaf
            # is bounded by the triangle edges and rays to its centroid.
            a,b=(u-v/sqrt(3))%1,(2*v/sqrt(3))%1
            if a+b>1:
                a,b=1-a,1-b
            lo,mid,_=sorted((a,b,1-a-b))
            gap=min(lo*sqrt(3)/2,(mid-lo)/2)
            half_web=d.strut*.13
        elif d.lattice=='herringbone':
            # Three-square planks meet end to side on a rotated integer grid.
            a,b=3*(u+v),3*(v-u)
            i,j=floor(a),floor(b)
            phase=(i-j)%6
            along,across=(phase+a-i,b-j) if phase<3 else (5-phase+b-j,a-i)
            gap=min(along,3-along,across,1-across)/(3*sqrt(2))
            half_web=d.strut/(6*sqrt(2))
        elif d.lattice=='bamboo':
            # Offset one of three strip families to avoid triple crossings.
            y=v/sqrt(3)
            gap=min(abs(t-round(t)) for t in (u+y,u-y,2*y+.5))*sqrt(3)/2
            half_web=d.strut*.18
        else:
            # Stagger vertical capsules by half their height.
            column=floor(2*u)
            dx=(2*u-column-.5)/2
            dy=max(0,abs((v+.5*column)%1-.5)-.25)
            gap=.25-sqrt(dx*dx+dy*dy)
            half_web=d.strut*.25
        return clamp(.5+(gap-half_web)*(20+3*d.cell_quality))
    if d.lattice in ('basket','voronoi'):
        if d.lattice=='basket':
            # Two parallel slots per tile. Rotate adjacent pairs by 90 degrees.
            i,j=floor(u),floor(v)
            a,b=abs(u-i-.5),abs(v-j-.5)
            if (i+j)%2:
                a,b=b,a
            # Rounded rectangular apertures with a continuous perimeter web.
            dx,dy=max(0,a-.42),max(0,abs(b-.25)-.17)
            gap=.08-sqrt(dx*dx+dy*dy)-min(0,max(a-.42,abs(b-.25)-.17))
            half_web=d.strut*.25
        else:
            gap=cell_distance(u,v,repeat,width=1)*.5
            half_web=d.strut*.5
        return clamp(.5+(gap-half_web)*(10+2*d.cell_quality))
    if d.lattice=='gyro3':
        return 1
    if d.lattice=='hex3':
        # A regular hexagon with a narrow rounded shoulder at the land.
        t=hex_distance(u,v)
        edge=clamp((1-t)/d.strut)
        return edge*edge*(3-2*edge)
    if d.lattice=='weave3':
        # Alternating strands along both diagonals. Crossing parities swap
        # which strand lies on the outer face at every intersection.
        a,b=u+v,u-v
        over=(round(a)+round(b))%2
        if over:a,b=b,a
        h=abs(a-round(a))*2/d.strut
        l=abs(b-round(b))*2/d.strut
        first=clamp((1-h)*(2+d.cell_quality))
        second=clamp((1-l)*(2+d.cell_quality))
        return 1-max(first*(1-.12*min(1,h)**2),second*(1-.38*clamp(1.6-h)))
    if d.lattice=='honeycomb':
        t=hex_distance(u,v)
    elif d.lattice=='braid':
        t=1-min(abs(sin(3.14159*(u+v))),abs(sin(3.14159*(u-v))))
    else:
        # Interlocking sinusoidal paths rather than independent islands.
        a=tau*u+.85*sin(tau*v)
        b=tau*v+.85*sin(tau*u)
        t=1-min(abs(sin(a)),abs(cos(b)))
    return clamp(.5+(1-d.strut-t)*d.cell_quality)


def panel(d,w,z0,z1,centres):
    # A closed cutter: sampled inner face, four planar skirts and a back.
    # Clamp work per face so large parts cannot allocate unbounded grids.
    h=z1-z0
    grid=d.finish=='lattice'
    texture=not grid or d.overlay
    step=(d.grain_pitch/7 if d.motif in ('grain','grain_classic') else d.period/16)*32/d.detail if texture else 2
    if texture and d.motif in ('japandi','voronoi'):
        step*=.5 if d.motif=='japandi' else .7
    if grid: step=min(step,d.cell_pitch/(8+2*d.cell_quality))
    step=max(.12,step,sqrt(w*h/32000),max(w,h)/680)
    nx,nz=max(4,ceil(w/step)),max(4,ceil(h/step))
    pts=[]; faces=[]
    for j in range(nz+1):
        z=h*j/nz
        for i in range(nx+1):
            x=w*i/nx
            t=depth(d)*field(d,x,z) if texture else 0
            if grid:
                f=opening(d,x,z)
                t+=f*((d.wall+.18 if not d.lining else d.wall*(1-d.lining))-t)
            # Keep every sample strictly inside the outer skin. A small ramp
            # protects the adjacent border and avoids tangent booleans.
            if any(abs(x-w/2-c)<d.rib_width/2+step for c in centres):
                t=-.04
            else:
                t=max(.012,t*min(1,x,w-x,z,h-z))
            pts.append([round(x-w/2,6),round(t,6),round(z0+z,6)])
            if i and j:
                a=len(pts)-1
                faces.extend([[a-nx-2,a-nx-1,a],[a-nx-2,a,a-1]])
    if grid and not d.lining:
        # Material vertices must have a path to the frame along a triangle
        # edge. Remove isolated islands from the cutter's sampled complement.
        seen={0}
        todo=[0]
        while todo:
            k=todo.pop()
            for delta in (-1,1,-nx-1,nx+1,-nx-2,nx+2):
                m=k+delta
                if 0<=m<len(pts) and m not in seen and pts[m][1]<d.wall:
                    seen.add(m)
                    todo.append(m)
        for i,p in enumerate(pts):
            if i not in seen:p[1]=round(d.wall+.18,6)
    # Traverse the outer loop in the same order as the surface triangles.
    n=nx+1
    loop=list(range(nx))+[nx+n*j for j in range(nz)]+[n*nz+i for i in range(nx,0,-1)]+[n*j for j in range(nz,0,-1)]
    start=len(pts)
    pts.extend([[pts[k][0],-.25,pts[k][2]] for k in loop])
    centre=len(pts)
    pts.append([0,-.25,z0+h/2])
    for i,k in enumerate(loop):
        m=(i+1)%len(loop)
        faces.extend([[loop[m],k,start+i],[loop[m],start+i,start+m],[start+m,start+i,centre]])
    return 'polyhedron('+json.dumps(pts,separators=(',',':'))+','+json.dumps(faces,separators=(',',':'))+',convexity=12);'


def minimum_corner(d):
    """Quality guard on the effective wall. Each 90° arc must accommodate
    at least a quarter of a repeat at the deepest patterned surface."""
    minimum=0
    if d.finish=='lattice':
        minimum=d.cell_pitch/tau-d.lining*d.wall
        if not d.lining:
            minimum=max(.4,minimum)  # room for the piercing cutter
    if d.finish=='emboss' or (d.finish=='lattice' and d.overlay):
        pitch=d.grain_pitch if d.motif in ('grain','grain_classic') else d.period
        if depth(d)>0:
            minimum=max(minimum,pitch/tau-(d.wall-depth(d)))
    return max(0,ceil(minimum*10-1e-8)/10)


def closed_field(sample, distance, length, pitch, periodic=True):
    """Fit whole repeats. Crossfade non-repeating fields only near the seam."""
    repeats=max(1,round(length/pitch))
    span=repeats*pitch
    u=distance*span/length
    if periodic:
        return sample(u)
    mix=clamp(1-(span-u)/min(span*.25,4*pitch))
    if mix==0:
        return sample(u)
    mix=mix*mix*(3-2*mix)
    return (1-mix)*sample(u)+mix*sample(u-span)


def panel_span(d,length):
    # A flat through-cut must stop before either rounded contour begins.
    inset=max(d.corner,d.outer_inset) if d.finish=='lattice' else d.outer_inset
    return length-2*inset-1.6


def belt_inner(d,path):
    """Match each outside station to the same arc angle or straight-side fraction."""
    if d.finish!='lattice' or abs(d.corner-d.outer_inset)<1e-8:
        return None
    def ratio(length):
        return (length-2*d.corner)/max(1e-8,length-2*d.outer_inset)
    sx,sy=ratio(d.width),ratio(d.depth)
    return [(x*sx,y*sy) for _,x,y,*_ in path]


def belt(d,low,high,sides):
    """Closed cutter with shared vertices along the entire rounded perimeter."""
    height=high-low
    if height<1.5:
        return ''
    radius=d.shell_radius
    arc=radius*tau/4
    lengths=[length-2*d.outer_inset for length,_,_ in sides]
    total=sum(lengths)+4*arc
    lattice=d.finish=='lattice'
    textured=not lattice or d.overlay
    pitch=d.grain_pitch if d.motif in ('grain','grain_classic') else d.period
    if d.motif=='cells' and d.turn_pattern:
        pitch*=sqrt(3)
    if d.motif=='blocks' and not d.turn_pattern:
        pitch*=2
    step=(pitch/(7 if d.motif in ('grain','grain_classic') else 16))*32/d.detail if textured else 2
    if textured and d.motif in ('japandi','voronoi'):
        step*=.5 if d.motif=='japandi' else .7
    if d.motif=='japandi' and d.turn_pattern:
        pitch*=2
    repeats=max(1,round(total/pitch))
    if not lattice and d.motif=='bands':
        step*=.5
    if lattice:
        step=min(step,d.cell_pitch/(8+2*d.cell_quality))
    step=max(step,.12,sqrt(total*height/110000),total/2400,height/680)
    nz=max(4,ceil(height/step))
    path=[]
    s=0
    quarter=d.resolution//4
    # Start at the front left tangent. Match the kernel's polygonal corner
    # profile, subdividing its chords for finer texture sampling.
    for k,(length,top,ribs) in enumerate(sides):
        run=lengths[k]
        dx,dy=[(1,0),(0,1),(-1,0),(0,-1)][k]
        cx=dx*run/2+dy*lengths[(k+1)%4]/2
        cy=dy*run/2-dx*lengths[(k+1)%4]/2
        n=ceil(run/step) if run>1e-5 else 0
        for i in range(n):
            u=run*(i+.5)/n
            keep=any(abs(u-run/2-c)<d.rib_width/2+step for c in ribs)
            path.append((s+u,cx+dx*(u-run),cy+dy*(u-run),dy,-dx,top,keep))
        s+=run
        n=quarter*ceil(arc/(quarter*step))
        for i in range(n):
            # Avoid aligning a piercing edge with the inner polygon joints.
            f=(i+.37)/n
            a=(k-1+f)*tau/4
            chord=cos(tau/(2*d.resolution))/cos(((quarter*f)%1-.5)*tau/d.resolution)
            limit=top+(sides[(k+1)%4][1]-top)*f
            path.append((s+arc*f,cx,cy,cos(a)*chord,sin(a)*chord,limit,False))
        s+=arc
    nx=len(path)
    limit=d.wall*(1-d.lining) if d.lining else d.wall+.18
    cuts=[]
    for j in range(nz+1):
        z=height*j/nz
        for dist,_,_,_,_,top,keep in path:
            t=0
            if textured:
                t=depth(d)*closed_field(lambda u:field(d,u,z,repeats),dist,total,pitch,
                    d.motif not in ('grain','grain_classic','stone') and not (d.motif=='blocks' and d.turn_pattern))
            if lattice:
                # Basket parity repeats after two tiles. Voronoi sites must
                # wrap at the exact number of cells fitted around the shell.
                pitch_grid=d.cell_pitch*(2 if d.lattice=='basket' else 1)
                count=max(1,round(total/pitch_grid))
                f=opening(d,dist*count*pitch_grid/total,z,count)
                # Avoid crossing the radial centre at square interior corners.
                t+=f*(limit-t)
            fade=clamp(min(z,top-low-z))
            cuts.append(-.04 if keep else max(.012,t*fade))
    inner=belt_inner(d,path)
    if lattice and not d.lining:
        # Keep only material connected to the frame across the periodic mesh.
        seen={0}
        stack=[0]
        while stack:
            pos=stack.pop()
            j,i=divmod(pos,nx)
            for dj,di in ((0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1)):
                q=(j+dj)*nx+(i+di)%nx
                if 0<=q<len(cuts) and q not in seen and cuts[q]<d.wall:
                    seen.add(q)
                    stack.append(q)
        for i in range(len(cuts)):
            if i not in seen:
                cuts[i]=limit
    points=[]
    faces=[]
    def vertex(i,t,z):
        _,x,y,a,b,_,_=path[i]
        r=radius-t
        if inner and t>0:
            # Beyond the inner surface keep the cutter parallel to the cavity.
            f=min(1,t/d.wall)
            u,v=inner[i]
            x+=f*(u-x)
            y+=f*(v-y)
            r+=f*(d.corner-d.outer_inset)
        points.append([round(x+a*r,6),round(y+b*r,6),round(z,6)])
    def strip(a,b):
        for i in range(nx):
            m=(i+1)%nx
            # Align diagonals with the stripes to avoid sawtooth ridges.
            if not lattice and d.motif=='bands' and not d.turn_pattern:
                faces.extend([[a+i,a+m,b+i],[a+m,b+m,b+i]])
            else:
                faces.extend([[a+i,a+m,b+m],[a+i,b+m,b+i]])
    for j in range(nz+1):
        for i in range(nx):
            vertex(i,cuts[j*nx+i],low+height*j/nz)
        if j:
            strip((j-1)*nx,j*nx)
    for z in (high,low):
        start=len(points)
        for i in range(nx):
            vertex(i,-.25,z)
        strip(start-nx,start)
    strip(len(points)-nx,0)
    return 'polyhedron('+json.dumps(points,separators=(',',':'))+','+json.dumps(faces,separators=(',',':'))+',convexity=12);'


def thumb(d,slope):
    """Front ledge sizes in the lid's print orientation, shared with its texture mask."""
    if d.tab_mode!='custom' or d.lid_style not in ('hinged','loose') or d.closure=='latch':
        return None
    roof_margin=d.grid_stack_height+.8 if d.base_style=='gridfinity' and d.grid_stack else d.edge_bevel
    front=d.lid_thickness+d.lid_height+(slope['drop'] if slope else 0)
    straight=d.width-2*d.outer_inset
    width=straight*d.tab_fraction
    if width<.8 or 2*d.tab_bevel>=min(d.tab_gauge,width)-1e-6:
        raise ValueError('Öffnungslasche: Mindestens 0,8 mm Breite wählen. Die Fase muss kleiner als die halbe Stärke und die halbe Breite sein.')
    spread=d.tab_reach*tan(radians(d.tab_angle))
    h=d.tab_gauge+2*spread
    center=(front-d.tab_margin-d.tab_gauge/2 if d.tab_anchor=='lip'
            else roof_margin+d.tab_margin+d.tab_gauge/2)
    minimum=roof_margin+.1
    maximum=front-.25
    if center-h/2<minimum-1e-7 or center+h/2>maximum+1e-7:
        start=front-maximum if d.tab_anchor=='lip' else minimum-roof_margin
        end=front-minimum if d.tab_anchor=='lip' else maximum-roof_margin
        lo,hi=start+spread,end-spread-d.tab_gauge
        if hi<lo:
            raise ValueError('Öffnungslasche: Der Ansatz ist zu hoch. Ausladung, Winkel oder Stärke verkleinern.')
        raise ValueError(f'Öffnungslasche: Abstand zwischen {ceil(lo*100)/100:g} und {floor(hi*100)/100:g} mm wählen oder den Winkel verkleinern.')
    return dict(tab_z=center,tab_width=width,tab_base_height=h,
                tab_base_width=min(straight,width+spread))


def finger_pocket(d,slope):
    """Bounds in upside-down lid coordinates. Keep the ramp at the lip."""
    if not d.finger or d.lid_style not in ('loose','hinged') or d.closure=='latch':
        return None
    roof_margin=d.grid_stack_height+.8 if d.base_style=='gridfinity' and d.grid_stack else d.edge_bevel
    zmax=d.lid_thickness+d.lid_height+(slope['drop'] if slope else 0)
    depth=d.finger_depth
    width=(d.width-2*d.outer_inset)*d.finger_fraction
    height=d.finger_height
    bevel=d.finger_bevel
    if depth>d.wall-.8+1e-8:
        raise ValueError(f'Fingermulde: Tiefe auf höchstens {d.wall-.8:.2f} mm reduzieren, damit 0,8 mm Wand bleiben.')
    if width<.8:
        raise ValueError('Fingermulde: Breitenanteil erhöhen oder den Innenradius verkleinern.')
    if 2*bevel>=min(width,height,depth)-.02:
        raise ValueError('Fingermulde: Fase kleiner als die halbe Tiefe, Höhe und Breite wählen.')
    top=roof_margin+d.finger_margin if d.finger_anchor=='roof' else zmax-d.finger_margin-height
    end=top+height
    reserve=.3
    if d.closure=='rim' and d.rim_construction=='raised':
        reserve=(d.rim_height if d.rim_height_mode=='fixed' else d.rim_hold*d.rim_height_factor)+.5
    if top-bevel<roof_margin+.1-1e-8 or end>zmax-reserve+1e-8:
        lo,hi=(.1+bevel,zmax-reserve-height-roof_margin) if d.finger_anchor=='roof' else (reserve,zmax-height-roof_margin-bevel-.1)
        if hi<lo-1e-8:
            raise ValueError(f'Fingermulde: Höhe auf höchstens {max(0,zmax-reserve-roof_margin-bevel-.1):.2f} mm verkleinern.')
        raise ValueError(f'Fingermulde: Abstand zwischen {lo:.2f} und {hi:.2f} mm wählen. Fase und Rand brauchen Platz.')
    tab=thumb(d,slope)
    if tab and abs(tab['tab_z']-(top+end)/2)<(tab['tab_base_height']+height)/2+bevel+.4:
        raise ValueError('Fingermulde: Abstand zur individuellen Öffnungslasche vergrößern oder Lasche ausschalten.')
    ramp=min(depth*tan(radians(d.finger_angle)),height-2*bevel-.1)
    return dict(pocket_start=top,pocket_end=end,pocket_width=width,
                pocket_ramp=ramp,pocket_skin=d.wall-depth)


def shared_relief(d,slope,guard,border=0):
    """One full-height tool in assembly coordinates for both print orientations."""
    gap=(d.rim_joint_gap if slope else 0 if d.lid_style=='loose'
         else d.rim_joint_gap if d.height_mode!='parts' or d.closure=='rim' else .6)
    height=d.floor+d.height+gap+d.lid_height+d.lid_thickness
    low=border+max(d.edge_bevel+.6,d.floor+.4)
    high=height-border-max(d.edge_bevel+.45,d.lid_thickness+.4 if d.finish=='lattice' else 0)
    sides=[]
    tools=[]
    for angle,length,other in ((0,d.width,d.depth),(90,d.depth,d.width),(180,d.width,d.depth),(270,d.depth,d.width)):
        span=panel_span(d,length)
        centres=[]
        if d.ribs:
            end=length/2-d.outer_inset-d.rib_width
            count=max(1,int(2*end/d.rib_spacing))
            if end>0:
                centres=[-end+2*end*i/count for i in range(count+1)]
        if d.wrap_corners:
            sides.append((length,high,centres))
        elif span>=2:
            tools.append(f'rotate([0,0,{angle}])translate([0,-{other/2+d.wall},0])'+panel(d,span,low,high,centres))
    if sides:
        tools.append(belt(d,low,high,sides))
    # The same vertices and diagonals meet at the split. Turn only the
    # complete cutter, never individual faces or pattern coordinates.
    tool=f'if(cover) translate([0,0,{height}]) rotate([180,0,0]) children(); else children();'
    transform='module place_relief(cover){'+tool+'}\n'
    tool='place_relief(cover) union(){\n'+'\n'.join(tools)+'\n}'
    # Leave the snap pocket intact if the tongue lies on the outside or
    # the remaining wall behind an inside tongue would be too thin.
    thin=d.wall/2-depth(d)-d.rim_hold/2<.8
    guarded=(d.seal or d.finish=='lattice' or
             (d.closure=='rim' and (not d.rim_inverted or d.rim_construction!='recessed' or thin)))
    if guarded:
        if slope:
            tool=f'split_clip(cover,{guard}) '+tool
        else:
            tool=(f'intersection(){{{tool}\ntranslate([-width-wall,-depth-wall,0])'
                  f'cube([2*(width+wall),2*(depth+wall),(cover?lid_total:floor+height)-{guard}]);}}')
    masks=[]
    if d.lid_style=='hinged':
        masks.append(f'translate([-width-wall,(cover?-depth/2-wall-1:depth/2-.3),'
                     f'(cover?lid_total:floor+height)-{max(8,d.hinge_diameter+3)}])'
                     f'cube([2*(width+wall),wall+1.3,{height}]);')
    if d.closure=='latch' or d.handle:
        masks.append(f'if(!cover||closure=="latch")translate([-width-wall,'
                     f'(cover?depth/2-.3:-depth/2-wall-1),'
                     f'(cover?lid_total+split_drop:floor+height-split_drop)-(cover?16:{18 if d.handle else 16})])'
                     f'cube([2*(width+wall),wall+1.3,{height}]);')
    if masks:
        tool='difference(){'+tool+'\n'+'\n'.join(masks)+'}'
    return transform,tool


def gyroid_tool(d, height):
    """Two air domains of a periodic sheet. Adjacent tetrahedra share vertices."""
    from itertools import permutations
    step=d.cell_pitch/(5+d.cell_quality)
    # Pad the outer boundary and skip the air inside the cavity.
    dims=(d.width+2*d.wall,d.depth+2*d.wall,height)
    nx,ny,nz=[ceil(v/step)+5 for v in dims]
    if nx*ny*nz>280000:
        raise ValueError('3D-Gyroid zu fein für diese Box. Zellgröße erhöhen oder Auflösung reduzieren.')
    origin=(-nx*step/2,-ny*step/2,-2.5*step)
    coords=[[origin[k]+step*i for i in range(n+1)] for k,n in enumerate((nx,ny,nz))]
    trig=[[(sin(x*tau/d.cell_pitch),cos(x*tau/d.cell_pitch)) for x in axis] for axis in coords]
    vertices=[]; faces=[]; edges={}
    def cross(a,b):
        key=(a,b)
        if key not in edges:
            w=field3[a]/(field3[a]-field3[b])
            edges[key]=len(vertices)
            vertices.append([round(coords[k][a[k]]+(b[k]-a[k])*step*w,7) for k in range(3)])
        return edges[key]
    def face(a,b,c,inside):
        # OpenSCAD uses clockwise winding viewed from outside.
        p,q,r=vertices[a],vertices[b],vertices[c]
        x,y,z=[q[k]-p[k] for k in range(3)]
        u,v,w=[r[k]-p[k] for k in range(3)]
        normal=(y*w-z*v,z*u-x*w,x*v-y*u)
        if sum(normal[k]*(coords[k][inside[k]]-p[k]) for k in range(3))<0:b,c=c,b
        faces.append([a,b,c])
    indices=[(0,1<<a,(1<<a)+(1<<b),7) for a,b,c in permutations(range(3))]
    field3={}
    limit=1.2*d.strut
    # Interpolate each level separately so thin material between opposite
    # signs survives even if both endpoints lie in air.
    for sign in (-1,1):
        edges.clear()
        for i,(sx,cx) in enumerate(trig[0]):
            for j,(sy,cy) in enumerate(trig[1]):
                skip=(abs(coords[0][i])<d.width/2-d.corner-step and abs(coords[1][j])<d.depth/2-d.corner-step)
                for k,(sz,cz) in enumerate(trig[2]):
                    # Evaluate the signed band at a shared world-space position.
                    val=sign*(sx*cy+sy*cz+sz*cx)-limit
                    field3[i,j,k]=-1 if skip or i in (0,nx) or j in (0,ny) or k in (0,nz) else (val if abs(val)>.00001 else -.00001)
        for i in range(nx):
            for j in range(ny):
                for k in range(nz):
                    box=[(i+(n&1),j+((n>>1)&1),k+(n>>2)) for n in range(8)]
                    signs=[field3[p]>0 for p in box]
                    if not any(signs) or all(signs):continue
                    for ids in indices:
                        pos=[box[m] for m in ids if signs[m]]
                        neg=[box[m] for m in ids if not signs[m]]
                        if not pos or not neg:continue
                        pts=[cross(a,b) for a in pos for b in neg]
                        face(*pts[:3],pos[0])
                        if len(pts)==4:face(pts[1],pts[2],pts[3],pos[0])
    if not faces:raise ValueError('Gyroid ohne Öffnungen. Stege verkleinern oder Auflösung erhöhen.')
    return 'polyhedron('+json.dumps(vertices,separators=(',',':'))+','+json.dumps(faces,separators=(',',':'))+',convexity=16);'


def cutters(d,part,*,border=0):
    if d.finish=='smooth' or part in ('seal','latch','handle','handle_mounts'):
        return ''
    modules=[]
    slope=section(d)
    drop=slope['drop'] if slope else 0
    rim=d.closure=='rim' and d.lid_style in ('loose','hinged')
    rim_h=d.rim_height if d.rim_height_mode=='fixed' else d.rim_hold*d.rim_height_factor
    base_guard=border+max(2,d.seal_height+.5 if d.seal else 0,rim_h+.5 if rim else 0)
    transform=''
    if d.match_lid and d.lid_style in ('hinged','loose'):
        transform,tools=shared_relief(d,slope,base_guard,border)
    else:
        for lid in [False,True]:
            if (lid and (part=='body' or d.lid_style not in ('loose','hinged'))) or (not lid and part=='lid'):
                continue
            # In print coordinates the lid front is +Y and the body front -Y.
            # Sample at full pitch over the taller end, then clip against the
            # same section as the shell. Never stretch the motif along the slope.
            rear_height=d.lid_height+d.lid_thickness if lid else d.height+d.floor
            front_height=rear_height+(drop if lid else -drop)
            low=border+max(d.edge_bevel+.6,(d.lid_thickness if lid else d.floor)+.4)
            # Solid relief can start on the roof edge. Keep through-patterns
            # clear of the roof and preserve the land behind a raised rim.
            guard=base_guard
            if lid and d.finish=='emboss':
                low=d.edge_bevel+.45
                if not d.seal and (not rim or d.rim_construction=='recessed'):
                    guard=1.0
            high=max(front_height,rear_height)-guard
            sides=[]
            for angle,length,other in ((0,d.width,d.depth),(90,d.depth,d.width),(180,d.width,d.depth),(270,d.depth,d.width)):
                top=high
                if angle==(0 if lid else 180):
                    top=rear_height-guard
                    if d.lid_style=='hinged':
                        top=min(top,rear_height-max(8,d.hinge_diameter+3))
                elif angle in (0,180):
                    top=front_height-guard
                    if d.closure=='latch' and d.lid_style in ('hinged','loose'):
                        top=min(top,front_height-16)
                    if d.handle and not lid:
                        top=min(top,front_height-18)
                span=panel_span(d,length)

                centres=[]
                if d.ribs and (not lid or d.lid_ribs):
                    end=length/2-d.outer_inset-d.rib_width
                    count=max(1,int(2*end/d.rib_spacing))
                    if end>0:centres=[-end+2*end*i/count for i in range(count+1)]
                if d.wrap_corners:
                    sides.append((length,top,centres))
                    continue
                if top-low<1.5 or span<2:continue
                modules.append(f'if(cover=={str(lid).lower()})rotate([0,0,{angle}])translate([0,-{other/2+d.wall},0])'+panel(d,span,low,top,centres))
            if sides:
                tool=belt(d,low,high,sides)
                if tool:modules.append(f'if(cover=={str(lid).lower()})'+tool)
        tools='union(){\n'+'\n'.join(modules)+'\n}'
        if slope:
            tools=f'split_clip(cover,cover?{guard}:{base_guard}) '+tools
    tab=thumb(d,slope)
    if tab:
        w=tab['tab_base_width']+1
        h=tab['tab_base_height']+1
        tools=(f'difference(){{{tools}\nif(cover) translate([{-w/2},depth/2-.3,'
               f'{tab["tab_z"]-h/2}]) cube([{w},wall+1,{h}]);}}')
    elif rim and d.tab_mode=='auto' and not d.finger:
        # Protect the thumb ledge only where it actually joins the front.
        tab_guard=max(5.5,5*rim_h/3.2+1) if d.rim_construction=='raised' and d.rim_inverted else 5.5
        half=max(6,min(28,d.width-2*d.outer_inset-8))/2+.6
        tools=(f'difference(){{{tools}\nif(cover) translate([{-half},depth/2-.3,'
               f'lid_total+split_drop-{tab_guard}]) cube([{2*half},wall+1,{tab_guard+1}]);}}')
    pocket=finger_pocket(d,slope)
    if pocket:
        w=pocket['pocket_width']+2*d.finger_bevel+1.2
        h=d.finger_height+2*d.finger_bevel+1.2
        z=pocket['pocket_start']-d.finger_bevel-.6
        tools=(f'difference(){{{tools}\nif(cover) translate([{-w/2},depth/2-.3,{z}])'
               f'cube([{w},wall+1,{h}]);}}')
    if d.extra_finger_clearance and d.closure=='latch' and d.lid_style in ('hinged','loose'):
        tools='difference(){'+tools+'\nif(cover) latch_scoop(true);}'
    if d.finish=='lattice' and d.lattice=='gyro3':
        from dataclasses import replace
        gap=d.rim_joint_gap if slope or d.lid_style=='hinged' and (d.closure=='rim' or d.height_mode!='parts') else .6 if d.lid_style=='hinged' else 0
        paired=d.lid_style in ('hinged','loose')
        height=d.floor+d.height+(gap+d.lid_height+d.lid_thickness if paired else 0)
        volume=gyroid_tool(d,height)
        transform+='module gyro_air(){'+volume+'}\n'
        place=f'if(cover) translate([0,0,{height}]) rotate([180,0,0]) gyro_air(); else gyro_air();' if paired and d.match_lid else 'gyro_air();'
        tools='intersection(){'+tools+'\n'+place+'}'
        if d.overlay:
            extra=cutters(replace(d,finish='emboss'),part,border=.18).replace('wall_finish','gyro_overlay').replace('place_relief','gyro_place')
            transform+=extra
            tools+='\ngyro_overlay(cover);'
    return '\n'+transform+'module wall_finish(cover){\n'+tools+'\n}\n'
