// SPDX-License-Identifier: AGPL-3.0-only
// Each lower-shell knuckle has two opposed trunnions. Both end knuckles
// are sockets. Work in local coordinates with +Y pointing outwards.
module pip_frame(cover) {
    scale([1,cover?-1:1,1]) translate([0,axis_y,axis_z]) children();
}

module pip_clearance(cover) {
    rr=pin_radius+pip_free;
    // Sweep envelope of the cylinder and its supporting lower tangent.
    pip_frame(cover) rotate([90,0,90])
        linear_extrude(height=pip_span+2*pip_free,center=true)
            hull() {
                circle(r=rr);
                translate([0,-sqrt(2)*rr]) square([.01,.01]);
            }
}

module pip_knuckle(start,length,cover) {
    r=pin_radius;
    b=hinge_end_bevel;
    reach=pip_axis+.5;
    // Sloping underside starts in the back wall. No separate cantilever.
    module solid() {
        rotate([0,90,0]) rotate_extrude(convexity=4)
            polygon([[0,0],[r-b,0],each (b>0?[[r,b],[r,length-b]]:[]),[r-b,length],[0,length]]);
        translate([.04,0,0]) rotate([90,0,90]) linear_extrude(length-.08)
            polygon([[-reach,-seam_gap/2-.04],[-reach,-reach-sqrt(2)*r],
                     [r/sqrt(2)-.02,-r/sqrt(2)-.02],[0,-seam_gap/2]]);
    }
    module ends() {
        for(side=[-1,1]) translate([side<0?0:length,0,0])
            rotate([0,side*90,0]) children();
    }
    pip_frame(cover) translate([start,0,0])
        if(cover) difference() {
            solid();
            ends() translate([0,0,-pip_socket]) cylinder(h=pip_socket+eps,r1=0,r2=pip_socket+eps);
        } else union() {
            solid();
            ends() translate([0,0,-eps])
                cylinder(h=pip_stud-pip_tip+eps,r1=pip_stud+eps,r2=pip_tip);
        }
}

if(part==14) {
    translate([0,-axis_y,0]) body();
    translate([0,axis_y,0]) lid();
}
