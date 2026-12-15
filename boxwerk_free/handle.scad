// SPDX-License-Identifier: AGPL-3.0-only
// New Boxwerk Free construction using only documented functional requirements.
// "Inside" places the handle between the two exterior front brackets.
// Pin/arm sizes use the nominal design dimensions; physical fit remains untested.

module grip_mount_one(x0) {
    translate([x0,0,0]) difference() {
        // Short wall-adjacent bearing block. 45-degree underside, flat outer face.
        front_prism(0,grip_mount,[
            [-wall/2,grip_axis_z-grip_stand_off-grip_rim-3],
            [0,grip_axis_z-grip_stand_off-grip_rim-3],
            [grip_stand_off+grip_rim,grip_axis_z-3],
            [grip_stand_off+grip_rim,grip_axis_z+max(4,grip_bore/sqrt(2)+.9)],
            [-wall/2,grip_axis_z+max(4,grip_bore/sqrt(2)+.9)]]);
        // Leave material over the point of the printable bore roof.
        translate([grip_mount/2,grip_axis_y,grip_axis_z]) upright_bore(grip_mount+2*eps,grip_bore);
    }
}
module handle_mounts() {
    for(side=[-1,1]) grip_mount_one((side*grip_span-grip_mount)/2);
}

// Flat print coordinates: U frame on its broad face, round pivot ends about X.
// On an outside grip, both pins face the centre of the frame.
module handle_print() {
    union() {
        for (side=[-1,1]) {
            mid=side*(grip_width-grip_eye)/2;
            x0=mid-grip_arm/2;
            // Deliberate overlap avoids identical coplanar tube facets at the bar.
            difference() {
                if(grip_eye>grip_arm) {
                    // A solid bearing flows into a narrower, flat spring arm.
                    translate([mid-grip_eye/2,0,grip_section/2]) rotate([0,90,0])
                        cylinder(r=grip_section/2,h=grip_eye);
                    translate([mid,0,0]) linear_extrude(grip_section)
                        let(a=grip_arm/2,b=grip_eye/2,j=grip_section*.52,k=grip_section)
                        polygon([[-b,0],[b,0],[b,j],[a,k],[a,handle_reach],
                                 [-a,handle_reach],[-a,k],[-b,j]]);

                } else hull() for (travel=[0,handle_reach-0.2])
                    translate([x0,travel,grip_section/2]) rotate([0,90,0])
                        cylinder(r=grip_section/2,h=grip_arm);
                if(carry_attachment=="screw")
                    translate([x0-eps,0,grip_section/2]) rotate([0,90,0])
                        cylinder(d=grip_bore,h=grip_arm+2*eps);
            }
            if(carry_attachment=="snap") {
                outward=carry_position=="inside";
                direction=outward ? side : -side;
                face=side*(grip_width/2-(outward ? 0 : grip_eye));
                translate([face-direction*eps,0,grip_section/2]) rotate([0,90*direction,0])
                    cylinder(d=grip_pin_d,h=grip_pin_length+eps);
            }
        }
        bar=grip_width-grip_eye+(grip_eye>grip_arm ? grip_arm+.5 : 0);
        translate([-bar/2,handle_reach,grip_section/2])
            rotate([0,90,0]) cylinder(d=grip_section,h=bar);
    }
}
module assembled_handle(angle=0) {
    // 0 = hanging down, 90 = forward, 180 = raised; outward sweep only.
    translate([0,grip_axis_y,grip_axis_z]) rotate([-90-angle,0,0])
        translate([0,0,-grip_section/2]) handle_print();
}
module handle_mount_coupon() {
    base_z = grip_axis_z-grip_stand_off-8;
    coupon_width = grip_span+grip_mount+8;
    translate([0,-grip_axis_y, -base_z]) union() {
        handle_mounts();
        translate([-coupon_width/2,-depth/2-wall,base_z])
            cube([coupon_width,wall,grip_stand_off+13]);
    }
}
module closed_lid() { placed_lid(); }
if (part==3) handle_print();
if (part==4) handle_mount_coupon();
if (part==5) intersection() {
    union() { body(); closed_lid(); if(high_lid && closure=="latch") assembled_latch(); }
    assembled_handle(open_angle);
}
if (part==6) intersection() {
    assembled_lid(open_angle);
    union() { body(); assembled_handle(handle_angle); }
}
