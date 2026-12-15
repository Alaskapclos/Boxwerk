// SPDX-License-Identifier: AGPL-3.0-only
// Independent positive foot lofts and cavities. Standard interface measurements,
// no imported Gridfinity/Any Box library or profile implementation.
function gf_outline(w,d,r) = let(rr=max(.05,r))
    [for(c=[0:3]) for(i=[0:resolution/4]) let(a=90*c+360*i/resolution,
        cx=(c==0||c==3?1:-1)*(w/2-rr),cy=(c<2?1:-1)*(d/2-rr))
        [cx+rr*cos(a),cy+rr*sin(a)]];
module gf_profile(w,d,r) {polygon(gf_outline(w,d,r));}
module gf_loft(levels) {
    n=len(gf_outline(levels[0][1],levels[0][2],levels[0][3]));k=len(levels);
    // Corresponding contour vertices give exact flat end faces. No thin slice
    // or bottom clipping can produce a collapsed sliver at large coordinates.
    polyhedron(points=[for(v=levels) for(p=gf_outline(v[1],v[2],v[3])) [p[0],p[1],v[0]]],
        faces=concat([[for(i=[0:n-1]) i]],[[for(i=[n-1:-1:0]) (k-1)*n+i]],
            [for(j=[0:k-2]) for(i=[0:n-1])
                [j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n]]),convexity=8);
}
module gf_cells() {
    for(ix=[0:grid_x-1],iy=[0:grid_y-1])
        translate([(ix-(grid_x-1)/2)*42,(iy-(grid_y-1)/2)*42,0]) children();
}
module gf_foot(inset=0,lift=0) {
    gf_loft([[lift,35.6-2*inset,35.6-2*inset,max(.1,.8-inset)],
             [lift+.8,37.2-2*inset,37.2-2*inset,max(.1,1.6-inset)],
             [lift+2.6,37.2-2*inset,37.2-2*inset,max(.1,1.6-inset)],
             // Recess only the final 0.01-mm joining strip into the full-width shell.
             // This prevents nearly coincident arc faces after translated cells.
             [lift+4.74,41.48-2*inset,41.48-2*inset,max(.1,3.74-inset)],
             [lift+4.75,41.49-2*inset,41.49-2*inset,max(.1,3.745-inset)]]);
}
module gf_outer() {
    intersection() {
        union() {
            gf_cells() gf_foot();
            translate([0,0,4.745]) linear_extrude(grid_body_height-4.745+(grid_stack && lid_style=="open"?grid_stack_height:0))
                gf_profile(grid_outer_x,grid_outer_y,3.75);
        }
        translate([-grid_outer_x,-grid_outer_y,0])
            cube([2*grid_outer_x,2*grid_outer_y,grid_body_height+(grid_stack && lid_style=="open"?grid_stack_height:0)]);
    }
}
module gf_main_void(top) {
    if(grid_fill) translate([0,0,grid_floor_z]) linear_extrude(top-grid_floor_z+eps)
        gf_profile(width,depth,corner);
    else {
        intersection() {
            gf_cells() gf_foot(wall,wall);
            translate([-grid_outer_x,-grid_outer_y,-1]) cube([2*grid_outer_x,2*grid_outer_y,top+1+eps]);
        }
        if(top>4.75+wall) translate([0,0,4.75+wall-.001]) linear_extrude(top-4.75-wall+eps+.001)
            gf_profile(width,depth,corner);
    }
}
module gf_stack_socket() {
    t=grid_body_height;start=t-.2-max(0,3.05-wall);
    // Independent supporting ramp, clear neck and flared mouth. The matching
    // bin rests within about 0.1 mm of the nominal stacking datum.
    gf_loft([[start,width,depth,corner],
             [t-.2,grid_outer_x-6.1,grid_outer_y-6.1,.7],
             [t,grid_outer_x-5.7,grid_outer_y-5.7,.9],
             [t+.8,grid_outer_x-3.8,grid_outer_y-3.8,1.85],
             [t+2.6,grid_outer_x-3.8,grid_outer_y-3.8,1.85],
             [t+5,grid_outer_x+1,grid_outer_y+1,4.25]]);
}
module gf_magnet_volumes(extra=0,z0=0,h=1) {
    gf_cells() for(sx=[-1,1],sy=[-1,1])
        translate([sx*grid_hole_pitch/2,sy*grid_hole_pitch/2,0]) gf_pocket(extra,z0,h,sx,sy);
}
module gf_pocket(extra=0,z0=0,h=1,sx=1,sy=1) {
    r=grid_hole_d/2+extra;
    translate([0,0,z0]) cylinder(r=r,h=h);
    // A round thumb cut facing the cell centre. Expand the same outline
    // for the protective shell when the foot is hollow.
    if(grid_pry && grid_pocket_profile=="round") {
        reach=grid_hole_d/2;
        tip=grid_notch_width/2+extra;
        translate([0,0,z0]) rotate([0,0,atan2(-sy,-sx)]) hull() {
            cylinder(r=tip-reach*tan(1),h=h);
            translate([reach,0,0]) cylinder(r=tip,h=h);
        }
    } else if(grid_pry) hull() for(s=[grid_hole_d/2-.3,grid_hole_d/2+1.5])
        translate([-sx*s/sqrt(2),-sy*s/sqrt(2),z0]) cylinder(r=1+extra,h=h);
}
module gf_dividers() {
    if(len(bevel_cells)) intersection() {gf_outer(); beveled_dividers(true);}
    else if(len(joints)) intersection() {
        gf_outer();
        rounded_dividers(true);
    }
    else legacy_gf_dividers();
}
module legacy_gf_dividers() {
    for(p=individual_walls) intersection() {
        gf_outer();
        translate([0,0,floor-eps]) linear_extrude(p[4]+eps)
            intersection() {
                gf_profile(width,depth,corner);
                wall_strip(p);
            }
    }
    if(len(walls)>0) intersection() {
        gf_outer();
        translate([0,0,floor-eps]) linear_extrude(divider_height+eps)
            intersection() {
                gf_profile(width,depth,corner);
                union() for(p=walls) wall_strip(p);
            }
    }
}
// Printed upside down. The foot lands on the lower taper and clears the
// neck above it. Continue the mouth past the print plane for a clean opening.
module gf_roof_socket() {
    translate([0,0,grid_stack_height]) mirror([0,0,1])
        gf_loft([[-.8,grid_outer_x-7.3,grid_outer_y-7.3,.1],
                 [0,grid_outer_x-5.7,grid_outer_y-5.7,.9],
                 [.8,grid_outer_x-3.8,grid_outer_y-3.8,1.85],
                 [2.6,grid_outer_x-3.8,grid_outer_y-3.8,1.85],
                 [5,grid_outer_x+1,grid_outer_y+1,4.25]]);
}
module grid_body() {
    $fn=max(64,resolution);
    difference() {
        union() {
            difference() {
                gf_outer();
                gf_main_void(grid_stack && lid_style=="open"?grid_body_height-.2-max(0,3.05-wall):grid_body_height+eps);
                if(grid_stack && lid_style=="open") gf_stack_socket();
            }
            gf_dividers();
            if(grid_magnets && !grid_fill) intersection() {
                gf_outer();
                gf_magnet_volumes(grid_boss_wall,0,grid_cover+grid_hole_depth+grid_roof);
            }
        }
        if(grid_magnets) gf_magnet_volumes(0,grid_cover==0?-eps:grid_cover,grid_hole_depth+(grid_cover==0?eps:0));
    }
}
