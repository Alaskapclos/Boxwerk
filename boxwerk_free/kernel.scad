// SPDX-License-Identifier: AGPL-3.0-only
// Independently constructed from Boxwerk Free requirements. OpenSCAD built-ins only.
// All coordinates are millimetres. Interior centred on XY, print bed at Z=0.
eps = 0.02;
// Preserve functional circles at low resolutions (bores, pivots, clips).
$fn = max(64,resolution);
joint_steps = 3*resolution/8;

module profile(w, d, r) {
    if (r > 0) hull() for (x=[-1,1],y=[-1,1])
        translate([x*(w/2-r),y*(d/2-r)]) circle(r=r,$fn=resolution);
    else square([w, d], center=true);
}

module rim(w, d, r, thickness, height) {
    difference() {
        linear_extrude(height) profile(w,d,r);
        translate([0,0,-eps]) linear_extrude(height+2*eps)
            profile(w-2*thickness,d-2*thickness,max(0,r-thickness));
    }
}

// Both strips use the same rounded wall centreline. Cut the groove after
// adding brackets so no hinge or catch can fill the channel again.
module seal_band(b,h,extra=0) {
    rim(width+wall+b,depth+wall+b+extra,(corner+shell_radius+b)/2,b,h);
}
if(part==15 && seal) seal_band(seal_width,seal_height,is_undef(seal_extra)?0:seal_extra);

// Merge touching faces in the plane before extruding each wall height.
// Overlap along the run only. The clear faces stay at their design coordinates.
module wall_strip(p) {
    vertical=abs(p[2]-divider)<.000001;
    dx=vertical?0:eps;
    dy=vertical?eps:0;
    translate([p[0]-dx,p[1]-dy]) square([p[2]+2*dx,p[3]+2*dy]);
}
module rounded_plan(h,roof=false) {
    r=divider_radius;
    for(p=concat(walls,individual_walls))
        if(roof?(len(p)==5?p[4]:divider_height)>=height-eps:(len(p)==5?p[4]:divider_height)==h)
            wall_strip(p);
    for(j=joints) if(roof?j[4]>=height-eps:j[4]==h)
        translate([j[0],j[1]]) scale([j[2],j[3]])
            polygon(concat([[-eps,-eps],[r,-eps]],
                [for(k=[0:joint_steps]) let(a=90*k/joint_steps) [r*(1-sin(a)),r*(1-cos(a))]],
                [[-eps,r]]));
}

module rounded_dividers(grid=false) {
    for(h=wall_levels)
        translate([0,0,floor-eps]) linear_extrude(h+eps)
            intersection() {
                if(grid) gf_profile(width,depth,corner);
                else offset(delta=eps) profile(width,depth,corner);
                rounded_plan(h);
            }
}

// A convex cutting tool per compartment. The changing clear width
// sets a 45 degree foot, with the rounded corners tangent to both sides.
module cell_slice(c,z,inset) {
    x0=c[0];
    y0=c[1];
    x1=c[0]+c[2];
    y1=c[1]+c[3];
    w=x1-x0-2*inset; d=y1-y0-2*inset;
    translate([(x0+x1)/2,(y0+y1)/2,z]) linear_extrude(eps)
        profile(w,d,min(max(0,divider_radius-inset),w/2,d/2));
}

module divider_foot() {
    b=divider_bevel;
    difference() {
        translate([0,0,-eps]) linear_extrude(b+eps)
            offset(delta=eps) profile(width,depth,corner);
        for(c=bevel_cells) hull() {
            cell_slice(c,-eps,b);
            cell_slice(c,b+.06,-.06);
        }
    }
}

module beveled_dividers(grid=false) {
    if(divider_bevel>0) translate([0,0,floor]) divider_foot();
    for(h=wall_levels) difference() {
        translate([0,0,floor-eps]) linear_extrude(h+eps)
            intersection() {
                if(grid) offset(delta=eps) gf_profile(width,depth,corner);
                else offset(delta=eps) profile(width,depth,corner);
                rounded_plan(h);
            }
        // Lower partitions have a narrow printable flat on top.
        full_reference=divider_mode=="reference" && divider_percent==100 && h==divider_height;
        top_cut=min(divider/3,max(0,h-divider_bevel-.01));
        if(!full_reference && h<height-eps && top_cut>0) for(c=bevel_cells) hull() {
            cell_slice(c,floor+h-top_cut-.06,.06);
            cell_slice(c,floor+h,-top_cut);
        }
    }
}

module body_shell_unbeveled() {
    total = height + floor;
    ow = width + 2*wall;
    od = depth + 2*wall;
    rr = shell_radius;
    union() {
        difference() {
            linear_extrude(total) profile(ow,od,rr);
            if(!is_undef(finish) && finish!="smooth" && part!=4) wall_finish(false);
            translate([0,0,floor]) linear_extrude(height+eps) profile(width,depth,corner);
        }
        difference() {
            if(len(bevel_cells)) beveled_dividers();
            else if(len(joints)) rounded_dividers();
            else union() {
                intersection() {
                    translate([0,0,floor-eps]) linear_extrude(divider_height+eps)
                        offset(delta=eps) profile(width,depth,corner);
                    union() for (p=walls)
                        translate([0,0,floor-eps]) linear_extrude(divider_height+eps) wall_strip(p);
                }
                for(p=individual_walls)
                    translate([0,0,floor-eps]) linear_extrude(p[4]+eps)
                        intersection() {
                            offset(delta=eps) profile(width,depth,corner);
                            wall_strip(p);
                        }
            }
            // The rear tongue swings inward as the lid starts to open.
            if(inclined && hinge_closed_rim && closure=="rim" && lid_style=="hinged")
                translate([-ow/2,depth/2-rim_profile_height-.2,total-rim_profile_height-.1])
                    cube([ow,rim_profile_height+wall+1,rim_profile_height+.2]);
        }
        if(ribs) shell_ribs(total);
    }

}

// A single 45-degree outer envelope clips shell and ribs together.
// Extra rib depth continues the same plane upward, rather than leaving a toe.
module edge_envelope(total,extra=0) {
    ow=width+2*wall;od=depth+2*wall;rr=shell_radius;
    h=edge_bevel+extra;
    union() {
        hull() {
            translate([0,0,-eps]) linear_extrude(eps)
                profile(ow-2*(edge_bevel+eps),od-2*(edge_bevel+eps),max(0,rr-edge_bevel-eps));
            translate([0,0,h]) linear_extrude(eps)
                profile(ow+2*extra,od+2*extra,rr+extra);
        }
        if(total>h) translate([0,0,h]) linear_extrude(total-h+eps)
            profile(ow+2*extra,od+2*extra,rr+extra);
    }
}
module edge_clip(total,extra=0) {
    if(edge_bevel>0) intersection() {children();edge_envelope(total,extra);}
    else children();
}
// Lid print Z starts at the roof. The front drop cannot provide material
// on the hinge side. Leave room for both the support and opposing roller.
function rear_lid_limit() =
    let(pin_sweep = new_pin ?
        (hinge_mount=="offset" ? pin_radius+1.1 : norm([pin_radius,pin_root_drop])+.25)
        /cos(hinge_relief_angle)+hinge_effective_relief : 0,
        keepout = pip_active ? pip_axis+2*pin_radius+1 :
            new_pin ? max(2*pin_radius+rib_depth+2,
                          pin_radius+max(pin_root_drop,pin_sweep)+.6) :
            sealed_snap ? 8 :
            hinge_style=="snap" || filament_hinge ?
                max(6.4,sqrt(axis_offset*axis_offset+3.2*3.2)+1) : axis_offset+10)
    lid_total-keepout;

// Skip a rib if the roof chamfer would leave only a wedge.
module lid_rib_space(active,projection) {
    if(!active) children();
    else if(projection>eps && rear_lid_limit() >=
            (edge_bevel>0 ? edge_bevel+projection : 0)+1.2)
        intersection() {
            children();
            translate([-width/2-wall-rib_depth-1,-depth/2-wall-rib_depth-1,0])
                cube([width+2*(wall+rib_depth+1),depth+2*(wall+rib_depth+1),rear_lid_limit()]);
        }
}
// Rib-local X runs along the wall. Positive Y points out of the box.
module rib_solid(projection,h,half_pitch) {
    w=rib_width/2;
    f=min(rib_foot,w,projection,max(0,half_pitch-w-.02));
    if(rib_transition=="straight" || f<.001)
        translate([-w,-eps,0]) cube([2*w,projection+eps,h]);
    else {
        n=rib_transition=="round"?max(8,ceil(resolution/4)):1;
        flank=[for(i=[0:n]) let(a=90*i/n)
            [w+f*(1-sin(a)),f*(1-cos(a))]];
        linear_extrude(h) polygon(concat(
            [[-w-f,-eps],[w+f,-eps]],flank,
            f<projection?[[w,projection],[-w,projection]]:[],
            [for(i=[n:-1:0]) [-flank[i][0],flank[i][1]]]));
    }
}
module shell_ribs(total,is_lid=false) {
    ow=width+2*wall;od=depth+2*wall;rr=shell_radius;
    sx=ow/2-rr-rib_width;sy=od/2-rr-rib_width;
    foot=rib_transition=="straight"?0:min(rib_foot,rib_width/2,rib_depth);
    for(side=[-1,1]) {
        if(sx>0) let(n=max(1,floor(2*sx/rib_spacing)))
            for(i=[0:n]) let(x=-sx+2*sx*i/n,
                rear=side==(is_lid?-1:1),
                projection=sealed_snap && rear ? min(rib_depth,axis_offset-.2) : pip_active && rear ? min(rib_depth,max(0,pip_axis-max(.15,pip_separation/2))) : hinge_closed_rim && hinge_closed_position=="joined" && rear
                    ? min(rib_depth,max(0,axis_y-depth/2-wall-.15)) : rib_depth)
                // Keep the lid opening tab or latch keeper accessible.
                if(!(is_lid && side>0 && ((closure=="latch" ? min([for(cx=catch_centres) abs(x-cx)])<max(16,catch_width/2+4)+rib_width/2+foot : closure!="none" && abs(x)<16+rib_width/2+foot) ||
                    (pocket_active && abs(x)<pocket_width/2+finger_bevel+rib_width/2+foot+.5))))
                    lid_rib_space(is_lid && rear && lid_style=="hinged",projection)
                    translate([x,side*od/2,0]) scale([1,side,1])
                        rib_solid(projection,
                            !is_lid && !rear && high_lid && closure=="latch" && latch_inset>0 &&
                            min([for(cx=catch_centres) abs(x-cx)])<catch_width/2+catch_gap+catch_ear+.45+rib_width/2+foot
                            ? catch_axis_z-9.75 : sealed_snap && rear ? total-8 : pip_active && rear ? total-pip_axis-2*pin_radius-1 : new_pin && side==(is_lid?-1:1) ? max(.8,total-2*pin_radius-rib_depth-2) : total,sx/n);
        if(sy>0) let(n=max(1,floor(2*sy/rib_spacing)))
            for(i=[0:n]) let(y=-sy+2*sy*i/n,
                joint_zone=new_pin && (is_lid?-y:y)+rib_width/2+foot>axis_y-pin_radius-1)
                lid_rib_space(is_lid && joint_zone,rib_depth)
                translate([side*ow/2,y,0]) rotate([0,0,-side*90])
                    rib_solid(rib_depth,joint_zone ? max(.8,total-2*pin_radius-rib_depth-2) : total,sy/n);
    }
}
module body_shell() {
    edge_clip(height+floor,ribs?rib_depth:0) split_clip() body_shell_unbeveled();
}
module lid_outer() {
    h=lid_total+split_drop+(surface_rim?seam_gap/2:0);
    split_clip(true) edge_clip(h,ribs && lid_ribs?rib_depth:0)
    difference() {
        linear_extrude(h) profile(width+2*wall,depth+2*wall,shell_radius);
        if(surface_rim && !hinge_closed_rim)
            translate([-width/2-wall-1,-depth/2-wall-1,lid_total])
                cube([width+2*wall+2,depth/2+wall+1-rim_rear_end+.04,seam_gap/2+eps]);
    }
}

module flat_lid() {
    union() {
        edge_clip(lid_thickness) linear_extrude(lid_thickness) profile(width+2*wall,depth+2*wall,shell_radius);
        translate([0,0,lid_thickness-eps])
            rim(width-2*lid_clearance,depth-2*lid_clearance,
                max(0,corner-lid_clearance),min(wall,2),lip_depth+eps);
    }
}

// Own full-back alternating segmented hinge, adjustable gap between cells.
// Filament: 2.15 mm bore with a blind left stop. M3: 3.5 mm through bore.
pip_active=lid_style=="hinged" && hinge_style=="pip";
seam_gap = inclined ? rim_joint_gap : lid_style=="loose" ? 0 : lid_style=="hinged" && (closure=="rim" || height_mode!="parts") ? rim_joint_gap : .6;
high_lid = lid_style=="hinged" || lid_style=="loose";
barrel_r = 4;
// Compact snap axis clears rear ribs at 180 degrees without long brackets.
// Snap and filament bearings are embedded at the wall; metal keeps its axis.
lid_total = lid_thickness + lid_height;
cone_snap=lid_style=="hinged" && hinge_style=="cone";
new_pin = cone_snap || lid_style=="hinged" && hinge_style=="pin" && hinge_mount!="legacy";
pin_radius=hinge_diameter/2;
pin_root_drop=max(pin_radius+.9,pin_radius*tan(50)+.55,(hinge_mount=="offset"?hinge_outset:0)-pin_radius+.9,
    hinge_closed_rim ? pin_radius+rim_profile_height+1 : 0);
axis_raise=new_pin ? pin_radius : 0;
pin_lid_axis=lid_total+seam_gap/2-axis_raise;
sealed_snap=seal && lid_style=="hinged" && hinge_style=="snap";
axis_offset = sealed_snap ? seal_snap_axis : pip_active ? pip_axis : new_pin ? ((hinge_mount=="integrated" ? 0 : hinge_outset)-pin_radius) : (hinge_style=="snap" || hinge_pin=="filament") ? max(.6,(ribs ? rib_depth : 0)/(lid_ribs && high_lid ? 1 : 2)+.35) : (ribs ? rib_depth : 0) + 6;
axis_y = depth/2 + wall + axis_offset;
axis_z = floor + height + seam_gap/2 + axis_raise;

// Round lower bore and 45-degree roof; horizontal holes need no flat ceiling.
module upright_bore(length, diameter=3.5) {
    r = diameter/2;
    shoulder = r/sqrt(2);
    rotate([90,0,90]) linear_extrude(length,center=true)
        union() {
            circle(d=diameter);
            polygon([[-shoulder,shoulder],[0,r*sqrt(2)],[shoulder,shoulder]]);
        }
}
module knuckle(x0, length, side, top, stop=0, bore=true, outer_radius=4) {
    translate([x0,0,0]) difference() {
        union() {
            translate([length/2,side*axis_y,top]) rotate([0,90,0])
                linear_extrude(length,center=true) union() {
                    circle(r=outer_radius);
                    // Local X maps to -Z: lower 45-degree support point.
                    polygon(outer_radius==4 ? [[2.8284,-2.8284],[5.6569,0],[2.8284,2.8284]] :
                        [[outer_radius/sqrt(2),-outer_radius/sqrt(2)],
                        [outer_radius*sqrt(2),0],[outer_radius/sqrt(2),outer_radius/sqrt(2)]]);
                }
            // Hull creates a bed-supported sloping bracket, joined through wall.
            hull() {
                translate([0,side*(depth/2+wall/2)-wall/2, max(0,top-axis_offset-9)])
                    cube([length,wall,2]);
                translate([0,side*axis_y-1,top-6]) cube([length,2,6]);
            }
        }
        if(bore) translate([(length+stop)/2,side*axis_y,top]) upright_bore(length-stop+2*eps,hinge_bore_d);
    }
}
// Own compact filament hinge, following rendered functional observations.
filament_hinge = lid_style=="hinged" && hinge_style=="pin" && hinge_pin=="filament";
module pin_relief_section() {
    union() {
        translate([axis_y,0]) scale([1,1/cos(hinge_relief_angle)])
            circle(r=hinge_mount=="offset" ? pin_radius+1.1 : sqrt(pin_radius*pin_radius+pin_root_drop*pin_root_drop)+.25);
        polygon([[depth/2+.15,pin_root_drop],
            [depth/2+wall,pin_root_drop],[axis_y+pin_radius,0],[axis_y-pin_radius,0]]);
    }
}
// In the integrated mounting, the opposite barrel sweeps a circle.
// Its root can reach past the tangent only when the lid opens beyond 90°.
// At 100° the root has swept 10° past vertical. Extra relief opens
// the tangent progressively, bounded by the previous clearance envelope.
module pin_clearance_profile() {
    intersection() {
        if(high_lid && closure=="rim" && rim_construction=="recessed")
            hull() pin_relief_section();
        else pin_relief_section();
        if(hinge_mount=="integrated" && hinge_compact_clearance)
            translate([axis_y,0]) scale([1,1/cos(hinge_relief_angle)])
                let(r=pin_radius+max(0,.01-hinge_effective_relief),w=wall+4*r+4,
                    a=10+hinge_relief_angle/2)
                polygon([[-w,-r],[-r*tan(a/2),-r],[w,-r/cos(a)-w*tan(a)],[w,w],[-w,w]]);
    }
}
module filament_wall_relief_tool(is_lid) {
    for(s=hinge_segments) if(s[2]==(is_lid?0:1))
        translate([s[0]-hinge_effective_gap-.08,0,is_lid?pin_lid_axis:axis_z])
            if(new_pin) rotate([90,0,90]) linear_extrude(s[1]+2*hinge_effective_gap+.16)
                scale([is_lid?-1:1,1]) offset(delta=hinge_effective_relief)
                    pin_clearance_profile();
            else translate([0,is_lid?-axis_y:axis_y,0]) rotate([0,90,0])
                cylinder(r=max(3.45,sqrt(axis_offset*axis_offset+3.2*3.2)+.2),h=s[1]+2*hinge_effective_gap+.16);
}
module filament_wall_relief(is_lid) {
    if(hinge_closed_rim) difference() {
        filament_wall_relief_tool(is_lid);
        if(hinge_closed_position=="joined") {
            // Keep at least 0.8 mm of the wall above the print face,
            // even with a low rear deck on a sloping lid.
            linear_extrude((is_lid?lid_thickness:floor)+.8)
                profile(width+2*wall,depth+2*wall,shell_radius);
            // Retain a closed inner wall and the complete joint edge. The
            // shallow outer recess lets the neighbouring bearing rotate.
            linear_extrude(height+floor+lid_total+hinge_diameter)
                offset(delta=-min(1.2,wall-.8))
                    profile(width+2*wall,depth+2*wall,shell_radius);
            translate([0,0,is_lid ? lid_total-.5 : floor+height-rim_profile_height-.2])
                linear_extrude(lid_total+height+hinge_diameter)
                    profile(width+2*wall,depth+2*wall,shell_radius);
        }
        else linear_extrude(height+floor+lid_total+hinge_diameter)
                profile(width+2*wall,depth+2*wall,shell_radius);
    }
    else filament_wall_relief_tool(is_lid);
}
// Circular elbow tangent to the straight channel. No original Bezier/path sweep.
last_segment=hinge_segments[hinge_cells-1];
entry_segment=new_pin ? [last_segment[0],hinge_terminal-last_segment[0],last_segment[2]] : last_segment;
entry_angle=75*filament_bend;
entry_steps=ceil(entry_angle/5);
entry_radius=entry_angle>0 ? min(18,(entry_segment[1]-2.6)/sin(entry_angle)) : 0;
entry_y=hinge_closed_rim ? -abs(sin(filament_direction)) :
    filament_direction==45 ? 1/sqrt(2) : sin(filament_direction);
entry_z=filament_direction==45 ? 1/sqrt(2) : cos(filament_direction);
entry_x=entry_segment[0]+entry_segment[1]-1.4-entry_radius*sin(entry_angle);
function entry_point(t) = [entry_x+entry_radius*sin(t),
    -axis_y+entry_radius*(1-cos(t))*entry_y,
    pin_lid_axis+entry_radius*(1-cos(t))*entry_z];
module filament_lid_channel() {
    start=(new_pin ? -hinge_terminal : hinge_segments[0][0])+hinge_stop;
    translate([(start+entry_x)/2,-axis_y,pin_lid_axis])
        upright_bore(entry_x-start+2*eps,hinge_bore_d);
    filament_entry_elbow();
}
module entry_section(d) {
    // Avoid aligned polygon seams at axial approach angles. This changes
    // primitive tessellation only; the confirmed default remains identical.
    if(filament_direction==45) sphere(d=d,$fn=32);
    else rotate([7,11,13]) sphere(d=d,$fn=32);
}
module filament_entry_elbow() {
    if(entry_steps>0) for(i=[0:entry_steps-1]) hull() {
        translate(entry_point(i*entry_angle/entry_steps)) entry_section(hinge_bore_d+.15);
        translate(entry_point((i+1)*entry_angle/entry_steps)) entry_section(hinge_bore_d+.15);
    }
    // Continue the tangent beyond the outside skin; flared entrance mouth.
    hull() {
        translate(entry_point(entry_angle)) entry_section(hinge_bore_d+.15);
        translate(entry_point(entry_angle)+[entry_angle==45 ? 4/sqrt(2) : 4*cos(entry_angle),
            entry_angle==45 && filament_direction==45 ? (hinge_closed_rim ? -2 : 2) : 4*sin(entry_angle)*entry_y,
            entry_angle==45 && filament_direction==45 ? 2 : 4*sin(entry_angle)*entry_z])
            entry_section(hinge_bore_d+.55);
    }
}
// Cut past both outer faces in one pass so there is no obstruction
// between separate bearings or in the approach from either side.
// Print-in-place has no separate pin and supplies no hinge_span.
pin_cut_length = pip_active ? 0 : hinge_pin=="metal" ? width+2*(wall+rib_depth+hinge_diameter+2) : hinge_span+2;
module filament_body_channel() {
    translate([0,axis_y,axis_z]) upright_bore(pin_cut_length,hinge_bore_d);
}
module body_core() {
  difference() {
    union() {
        difference() {
            difference() {
                union() {
                    if(base_style=="gridfinity") grid_body(); else body_shell();
                    if(high_lid && closure=="latch" && latch_inset>0) latch_skin();
                }
                if(high_lid && closure=="latch" && latch_inset>0) latch_pocket();
                if(!hinge_closed_rim) {if(guide || (inclined && closure=="rim" && rim_construction=="recessed")) split_rail(false); else snaprim_body_cavity();}}
            if(lid_style=="hinged" && hinge_style=="snap") snap_wall_relief(false);
            if(pip_active && !hinge_closed_rim) pip_clearance(false);
            if(filament_hinge || new_pin) filament_wall_relief(false);
        }
        if (handle) handle_mounts();
        if(high_lid && closure=="latch") latch_array() latch_body_mount();
        if (lid_style == "hinged") {
            for (i=[0:hinge_cells-1]) let(s=hinge_segments[i])
                if (s[2]==0) {
                    if(pip_active) pip_knuckle(s[0],s[1],false);
                    else if(hinge_style=="snap") snap_hinge_male(s[0],s[1],i);
                    else if(cone_snap) cone_bearing(s[0],s[1]);
                    else if(new_pin) adjustable_pin_roller(s[0],s[1],1,axis_z);
                    else if(filament_hinge) compact_snap_roller(s[0],s[1],1,axis_z);
                    else knuckle(s[0],s[1],1,axis_z,i==0?hinge_stop:0);
                }
        }
    }
    if(seal && !is_undef(seal_bed)) intersection() {
        seal_band(seal_slot,floor+height+eps);
        rotate([90,0,90]) linear_extrude(width+2*wall+2,center=true)
            polygon(concat([for(p=seal_bed) [p[0],floor+height-p[1]]],
                [[depth/2+wall+20,floor+height+1],[-depth/2-wall-20,floor+height+1]]));
    } else if(seal) translate([0,0,floor+height-seal_depth])
        seal_band(seal_slot,seal_depth+eps);
    if(new_pin && !cone_snap && hinge_end_bevel>0) pin_entry_bevels(false);
    if(hinge_closed_rim) intersection() {
        if(inclined && closure=="rim" && rim_construction=="recessed") split_rail(false); else snaprim_body_cavity();
        linear_extrude(height+floor+lid_total)
            offset(delta=.05) profile(width+2*wall,depth+2*wall,shell_radius);
    }
    if(filament_hinge || (new_pin && !cone_snap)) {
        filament_body_channel();
        // Keep the inlet relief open at the rounded wall corner: no isolated
        // needle of the top skin between the channel and the outside boundary.
        if(new_pin && filament_hinge && !hinge_closed_rim) let(recess_outer=high_lid && closure=="rim" && rim_construction=="recessed" && !rim_inverted,
            skin_depth=recess_outer ? rim_profile_height+.1 : .3+max(0,.25-hinge_effective_relief),
            extra=recess_outer ? .6 : inclined && closure=="rim" && rim_construction=="raised" ? .15 : 0)
            translate([width/2-outer_inset,depth/2-outer_inset-extra,floor+height-skin_depth])
                cube([shell_radius+2,shell_radius+2+extra,skin_depth+eps]);
        // Keep the closed-box insertion approach clear below the embedded end.
        translate([0,0,floor+height+seam_gap+lid_total]) rotate([180,0,0])
            if(filament_hinge) filament_entry_elbow();
    }
  }
}
module body() { magnetic_shell(false) body_without_magnets(); }
module body_without_magnets() {
    if(base_style=="gridfinity" && lid_style=="open") grid_body();
    else {
        body_core();
        if(high_lid && closure=="rim") {if(inclined && rim_construction=="raised") split_rail(false); else snaprim_body();}
    }
}
// Cut the inner wall through the complete rim root in a single operation.
surface_rim=!inclined && !is_undef(finish) && finish!="smooth" && lid_style=="hinged" && closure=="rim" && rim_construction=="recessed";
// In print orientation the front wall faces positive Y. Join only its
// exterior skin, leaving the interior, rim and bore unchanged.
module front_tab() {
    module face(y,w,h) {
        x=w/2; z=h/2; c=tab_bevel;
        translate([0,depth/2+wall+y,tab_z]) rotate([90,0,0])
            linear_extrude(.03)
                if(c==0) square([w,h],center=true);
                else polygon([[-x+c,-z],[x-c,-z],[x,-z+c],[x,z-c],
                              [x-c,z],[-x+c,z],[-x,z-c],[-x,-z+c]]);
    }
    hull() {
        face(-.18,tab_base_width,tab_base_height);
        face(0,tab_base_width,tab_base_height);
        face(tab_reach,tab_width,tab_gauge);
    }
}
// A convex recess with a sloped return on the lip side. Separate short
// lofts let the mouth and the pocket floor have independent bevels.
module finger_tool() {
    b=finger_bevel;
    d=finger_depth;
    module station(t,inset) {
        w=pocket_width-2*inset;
        a=pocket_start+inset;
        z=pocket_end-max(0,t)*pocket_ramp/d-max(0,inset);
        translate([-w/2,depth/2+wall-t,a]) cube([w,.001,z-a]);
    }
    if(b>0) {
        hull(){station(-.15,-b);station(0,-b);station(b,0);}
        hull(){station(b,0);station(d-b,0);}
        hull(){station(d-b,0);station(d,b);}
    } else hull(){station(-.15,0);station(0,0);station(d,0);}
}

module lid() {
    difference() {
        magnetic_shell(true) lid_without_magnets();
        if(base_style=="gridfinity" && grid_stack) gf_roof_socket();
    }
}
module lid_without_magnets() {
    if (lid_style == "flat") flat_lid();
    else if(high_lid) difference() {
      union() {
        difference() {
            union() {
                // Finish cutters protrude outside the wall. Add the ribs
                // afterwards so their roots stay solid, as on the body.
                difference() {
                    union() {lid_outer();if(!inclined)snaprim_lid_material();}
                    if(!is_undef(finish) && finish!="smooth") wall_finish(true);
                }
                if(ribs && lid_ribs)
                    split_clip(true) edge_clip(lid_total+split_drop+(surface_rim?seam_gap/2:0),rib_depth)
                        shell_ribs(lid_total+split_drop,true);
            }
            if(pocket_active) finger_tool();
            if(closure=="latch" && extra_finger_clearance>0) latch_scoop();
            if(new_pin && !hinge_closed_rim) pin_lid_crown_cut();
            translate([0,0,lid_thickness]) linear_extrude(lid_height+split_drop+eps+(surface_rim?seam_gap/2:0))
                profile(width,depth,corner);
            if(closure=="rim") {if(inclined && rim_construction=="raised") split_rail(true); else snaprim_lid_cavity();}
            if(lid_style=="hinged" && hinge_style=="snap") snap_wall_relief(true);
            if(pip_active && !hinge_closed_rim) pip_clearance(true);
            if(filament_hinge || new_pin) filament_wall_relief(true);
        }
        if(guide) split_rail(true);
        if(inclined) {
            if(closure=="rim" && rim_construction=="recessed") split_rail(true);
            split_walls();
        }
        if(tab_mode=="custom" && closure!="latch") front_tab();
        else if(tab_mode=="auto" && !pocket_active && closure=="rim") translate([0,0,split_drop])
            if(inclined && rim_construction=="raised" && rim_inverted)
                difference() {
                    snaprim_lift_tab_v18();
                    // Leave the lower attachment intact but clear the outside bead.
                    limit=depth/2+wall-max(.02,wall-2.7)+.1;
                    translate([-16,depth/2-1,lid_total+seam_gap-rim_profile_height-.12])
                        cube([32,limit-depth/2+1,rim_profile_height+1]);
                }
            else snaprim_lift_tab();
        // Rear only; the former front pin closure is completely removed.
        if(lid_style=="hinged") for (s=hinge_segments) if(s[2]==1) {
            if(pip_active) pip_knuckle(s[0],s[1],true);
            else if(hinge_style=="snap") snap_hinge_socket(s[0],s[1]);
            else if(new_pin) adjustable_pin_roller(s[0],s[1],-1,pin_lid_axis);
            else if(filament_hinge) compact_snap_roller(s[0],s[1],-1,lid_total+seam_gap/2);
            else knuckle(s[0],s[1],-1,lid_total+seam_gap/2);
        }
        if(closure=="latch") translate([0,0,split_drop]) latch_array() latch_lid_keeper();
      }
      if(cone_snap) cone_seats();
      else if(filament_hinge) filament_lid_channel();
      else if(new_pin) translate([0,-axis_y,pin_lid_axis]) upright_bore(pin_cut_length,hinge_bore_d);
      if(new_pin && !cone_snap && hinge_end_bevel>0) pin_entry_bevels(true);
    }
}
// Print coordinates -> closed assembly -> rotation about rear pin axis.
module assembled_lid(angle) {
    translate([0,axis_y,axis_z]) rotate([-angle,0,0])
        translate([0,-axis_y,-axis_z])
            translate([0,0,floor+height+seam_gap+lid_total]) rotate([180,0,0]) lid();
}
if (part==0) body();
if (part==1) lid();
// Only for computational collision checks; front latch is released separately.
if (part==2) intersection() { body(); assembled_lid(open_angle); }

if(part==11) intersection() {
    union() {snaprim_rigid_core();if(handle)assembled_handle(handle_angle);}
    assembled_lid(open_angle);
}

// Independent lift for a removable/flat lid; no rotation about a virtual hinge.
module placed_lid(lift=0) {
    if(lid_style!="open")
        translate([0,0,floor+height+(lid_style=="flat"?lid_thickness:seam_gap+lid_total)+lift])
            rotate([180,0,0]) lid();
}
if(part==13) intersection() {
    union() {body();if(handle)assembled_handle(handle_angle);
        if(high_lid && closure=="latch")assembled_latch(latch_angle);}
    placed_lid(lid_lift);
}

// Own adjustable roller with short solid wall root.
// Rounded box outline trims the extended end bearings into the corner contour.
module adjustable_pin_roller(x0,length,side,top) {
    r=pin_radius;
    module section() {
        scale([side,1]) union() {
            translate([axis_y,0]) circle(r=r);
            polygon([[depth/2+.15,-pin_root_drop],
                [depth/2+wall,-pin_root_drop],[axis_y+r,0],[axis_y-r,0]]);
        }
    }
    difference() {
      intersection() {
        translate([x0,0,top]) rotate([90,0,90])
            pin_beveled_prism(length,hinge_end_bevel,side) section();
        translate([0,(hinge_mount=="offset"?hinge_outset:0)*side/2,0])
            linear_extrude(height+floor+lid_total+hinge_diameter)
                offset(delta=.01) profile(width+2*wall,depth+2*wall+(hinge_mount=="offset"?hinge_outset:0),shell_radius);
      }
      if(hinge_closed_rim && side>0)
          translate([0,0,floor+height]) linear_extrude(lid_total+hinge_diameter)
              offset(delta=.15) profile(width+2*wall,depth+2*wall,shell_radius);
    }
}

// Own inset end faces joined to the existing full cross-section.  Tiny slices
// avoid coincident zero-height hull inputs; the zero setting uses the old path.
module pin_beveled_prism(length,c,side=1) {
    if(hinge_solid_profile) {
        n=len(hinge_section_outer);
        outer=[for(i=[0:n-1]) let(p=hinge_section_outer[side<0?n-1-i:i]) [side*p[0],p[1]]];
        inset=[for(i=[0:n-1]) let(p=hinge_section_inset[side<0?n-1-i:i]) [side*p[0],p[1]]];
        if(c==0) linear_extrude(length) polygon(outer);
        else polyhedron(
            points=[for(layer=[0:3]) for(i=[0:n-1])
                let(p=(layer==0||layer==3)?inset[i]:outer[i])
                    [p[0],p[1],[0,c,length-c,length][layer]]],
            faces=concat([[for(i=[0:n-1]) i]],[[for(i=[n-1:-1:0]) 3*n+i]],
                [for(layer=[0:2]) for(i=[0:n-1])
                    [layer*n+i,(layer+1)*n+i,(layer+1)*n+(i+1)%n,layer*n+(i+1)%n]]),
            convexity=6);
    }
    else if(c==0) linear_extrude(length) children();
    else union() {
        hull() {
            linear_extrude(.0001) offset(delta=-c) children();
            translate([0,0,c]) linear_extrude(.0001) children();
        }
        translate([0,0,c]) linear_extrude(length-2*c) children();
        hull() {
            translate([0,0,length-c-.0001]) linear_extrude(.0001) children();
            translate([0,0,length-.0001]) linear_extrude(.0001) offset(delta=-c) children();
        }
    }
}

// Subtract after the entire shell/roller union, so a wall cannot fill the
// entrance again. Only inward-facing ends of the closed filament caps flare.
module pin_entry_bevels(is_lid) {
    // Keep the new loft's outer slope joint distinct from the bore-cone joint.
    // A 1-micron inward recess preserves material rather than enlarging holes.
    c=hinge_end_bevel-(hinge_solid_profile?min(.001,hinge_end_bevel/10):0);
    for(i=[0:hinge_cells-1]) let(s=hinge_segments[i])
        if(s[2]==(is_lid?1:0)) for(end=[0,1])
            if(!(is_lid && filament_hinge && ((i==0 && end==0)||(i==hinge_cells-1 && end==1))))
                translate([s[0]+(end==1?s[1]:0),is_lid?-axis_y:axis_y,is_lid?pin_lid_axis:axis_z])
                    rotate([0,end==0?90:-90,0])
                        translate([0,0,-eps])
                            if(hinge_solid_profile) cylinder(h=c+2*eps,r1=hinge_bore_d/2+c+eps,r2=hinge_bore_d/2-eps);
                            else cylinder(h=c+eps,r1=hinge_bore_d/2+c+eps,r2=hinge_bore_d/2);
}

// Replace the rectangular wall crown at lid-owned cells by the actual round
// bearing silhouette. The separately added roller/root joins below this cut.
module pin_lid_crown_cut() {
    outside=-depth/2-wall-(hinge_mount=="offset"?hinge_outset:0)-pin_radius-2;
    inside=max(-depth/2+eps,-axis_y+pin_radius+.2);
    for(s=hinge_segments) if(s[2]==1)
        translate([s[0]-eps,outside,pin_lid_axis-pin_root_drop+.3])
            cube([s[1]+2*eps,inside-outside,pin_root_drop+pin_radius+2]);
}
