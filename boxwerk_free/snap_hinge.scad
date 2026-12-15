// SPDX-License-Identifier: AGPL-3.0-only
// Own radial C-socket design, not the original's conical one-sided capture path.
// Both adjacent body rollers supply short cylindrical pins. No separate rod.
// Direct wall attachment: circle partly embedded in the rim and a short
// full-width short lower root. No offset arm or isolated bearing post.
module compact_snap_roller(x0,length,side,top) {
    outer_wall=depth/2+wall;
    translate([x0,0,0]) rotate([90,0,90]) linear_extrude(length)
        scale([side,1]) union() {
            translate([axis_y,top]) circle(r=3.2);
            if(seal) polygon([[outer_wall-.4,top-.34],[outer_wall-.4,top-7.3],
                            [axis_y+3.2,top],[axis_y,top]]);
            else polygon([[depth/2+.15,top-3.2],
                     [outer_wall,top-3.2],
                     [axis_y+3.2,top],
                     [depth/2+.15,top]]);
        }
}
// Clearance around the opposing roller is removed from the shell only.
// The own roller/root and pins are added afterwards, so their connection stays
// solid. A circular relief accommodates their rotation at the wall edge.
module snap_wall_relief(is_lid) {
    // The shell now overlaps the C-socket. Its pin channel must be hollow too;
    // boring the separately added roller alone would leave wall in the channel.
    if(is_lid) translate([hinge_segments[0][0]-.1,-axis_y,lid_total+seam_gap/2])
        rotate([0,90,0]) cylinder(d=3+snap_play,h=hinge_span+.2);
    if(!seal) for(s=hinge_segments) if(s[2]==(is_lid?0:1))
        translate([s[0]-hinge_axial_gap-.08,is_lid?-axis_y:axis_y,
                   is_lid?lid_total+seam_gap/2:axis_z])
            rotate([0,90,0]) cylinder(r=max(3.45,sqrt(axis_offset*axis_offset+3.2*3.2)+.2),h=s[1]+2*hinge_axial_gap+.16);
}
module snap_hinge_male(x0,length,index) {
    compact_snap_roller(x0,length,1,axis_z);
    reach=hinge_axial_gap+snap_pin_length;
    if(index>0) translate([x0-reach,axis_y,axis_z]) rotate([0,90,0])
        cylinder(d=3,h=reach+eps);
    if(index<hinge_cells-1) translate([x0+length-eps,axis_y,axis_z]) rotate([0,90,0])
        cylinder(d=3,h=reach+eps);
}
module snap_hinge_socket(x0,length) {
    top=lid_total+seam_gap/2;
    throat=3-snap_clamp;
    difference() {
        compact_snap_roller(x0,length,-1,top);
        translate([x0-eps,-axis_y,top]) rotate([0,90,0])
            cylinder(d=3+snap_play,h=length+2*eps);
        // In lid PRINT coordinates the radial opening faces up. At 90 degrees
        // assembled opening faces forward; move the lid from behind toward the box.
        translate([x0-eps,-axis_y-throat/2,top]) cube([length+2*eps,throat,5]);
        // Lead-in chamfers at the two C-jaws; continuous along each roller.
        translate([x0-eps,-axis_y,top]) rotate([90,0,90])
            linear_extrude(length+2*eps) polygon([
                [-throat/2,2.2],[-throat/2-1.1,3.4],
                [throat/2+1.1,3.4],[throat/2,2.2]]);
    }
}

// Short tapered studs on the two ends of each body knuckle.
// In the lid, a narrow radial gate retains the stud in a round running seat.
cone_base=pin_radius*.60;
cone_tip=cone_base-.62;
cone_length=1.02;
module cone_bearing(x,len) {
    adjustable_pin_roller(x,len,1,axis_z);
    for(dir=[-1,1])
        translate([dir<0?x:x+len,axis_y,axis_z]) rotate([0,dir*90,0]) {
            translate([0,0,-.08]) cylinder(r=cone_base,h=hinge_effective_gap+.09);
            translate([0,0,hinge_effective_gap]) cylinder(r1=cone_base,r2=cone_tip,h=cone_length);
        }
}
module cone_seats() {
    for(s=hinge_segments) if(s[2]==0) for(dir=[-1,1])
        translate([(dir<0?s[0]:s[0]+s[1])+dir*hinge_effective_gap,-axis_y,pin_lid_axis])
            scale([dir,1,1]) {
                // End clearance is independent of the diametral fit.
                play=snap_play/2;
                translate([-.04,0,0]) rotate([0,90,0])
                    cylinder(h=cone_length+.04+play,r1=cone_base+play+.04,r2=cone_tip+play*.5);
                hull() for(z=[0,pin_radius+.3]) translate([-.04,0,z]) rotate([0,90,0])
                    cylinder(h=cone_length+.04+play,r1=cone_base-snap_clamp/2+.024,r2=cone_tip-snap_clamp/2-play*.60);
            }
}

if(part==12) intersection() {
    body_core();
    translate([0,snap_mount_shift,0]) assembled_lid(90);
}
