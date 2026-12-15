// SPDX-License-Identifier: AGPL-3.0-only
// Independent functional reinterpretation: pivoting snap lever, no removable bolt.
// Private test STL was viewed for arrangement only; no mesh/code was reused.

// Points are [outward distance from front wall, world Z], extruded along X.
module front_prism(x0,w,points) {
    translate([x0,-depth/2-wall,0]) rotate([90,0,90])
        linear_extrude(w) polygon([for(p=points) [-p[0],p[1]]]);
}
// Pocket shoulders stop below the joint. The inner ramp grows from
// the intact wall before the pocket starts, including on lowered fronts.
module latch_skin() {
    half=catch_width/2+catch_gap+catch_ear+.25;
    u=catch_sink;
    p=catch_pad;
    z=catch_axis_z;
    if(p>0) latch_array()
        front_prism(-half-.6,2*half+1.2,[
            [-wall+.15,z-5.8-p],[-wall-p,z-5.8],
            [-wall-p,z+4.1],[-wall-max(0,p-u),z+4.1+u],
            [-wall+.15,z+4.1+u]]);
}
module latch_pocket() {
    half=catch_width/2+catch_gap+catch_ear+.25;
    z=catch_axis_z;
    u=catch_sink;
    if(u>0) latch_array()
        front_prism(-half,2*half,[[-u,z-4.5],[.1,z-4.6-u],
            [.1,z+4.1+u],[-u,z+4]]);
}
// Cut the two exposed vertical corners of a front fitting only.
module fitting_bevel(x0,w,reach,z,h) {
    b=latch_chamfer;
    if(b>0) for(side=[-1,1])
        translate([x0+w/2,-depth/2-wall-reach,z]) scale([side,1,1])
            linear_extrude(h) polygon([[w/2-b-.1,-.1],[w/2+.1,-.1],[w/2+.1,b+.1]]);
}
module catch_ear(x0) {
    base=catch_sink>0 ? -catch_sink-.35 : -wall/2;
    difference() {
        front_prism(x0,catch_ear,[
            [base,catch_axis_z-(catch_sink>0 ? 5.6 : catch_axis_u+6)],
            [catch_sink>0 ? .9-catch_sink : 0,catch_axis_z-(catch_sink>0 ? 5.6 : catch_axis_u+6)],
            [catch_axis_u+3,catch_axis_z-3],
            [catch_axis_u+3,catch_axis_z+3.5],
            [base,catch_axis_z+3.5]]);
        translate([x0+catch_ear/2,-depth/2-wall-catch_axis_u,catch_axis_z])
            upright_bore(catch_ear+2*eps,catch_bore);
        fitting_bevel(x0,catch_ear,catch_axis_u+3,catch_axis_z-5,9);
        // Front-facing entry to push the integral 3 mm axle into the bearing.
        translate([x0-eps,-depth/2-wall-catch_axis_u-4,catch_axis_z-1.35])
            cube([catch_ear+2*eps,4,2.7]);
    }
}
module latch_body_mount() {
    catch_ear(-catch_width/2-catch_gap-catch_ear);
    catch_ear(catch_width/2+catch_gap);
    // Small retention tooth; the lever recess is clear in the closed position.
    difference() {
    front_prism(-2.8,5.6,[
        [-wall/2,catch_axis_z+7.5-(catch_axis_u+4.6)],
        [0,catch_axis_z+7.5-(catch_axis_u+4.6)],
        [catch_axis_u+4.6,catch_axis_z+7.5],
        [catch_axis_u+4.6,catch_axis_z+8.3],
        [-wall/2,catch_axis_z+8.3]]);
    // Clearance of rounded lever root; diagonal roof preserves print orientation.
    front_prism(-3,6,[[catch_axis_u-4.7,catch_axis_z],
        [catch_axis_u,catch_axis_z+4.7],
        [catch_axis_u+4.7,catch_axis_z],
        [catch_axis_u,catch_axis_z-4.7]]);
    }
}
// Splayed edges keep the recess printable with the roof on the bed.
module latch_scoop(mask=false) {
    d=catch_scoop_depth;
    half=catch_width/2+catch_gap;
    y=depth/2+wall;
    a=catch_scoop_start;
    b=catch_scoop_stop;
    latch_array() {
        if(mask) translate([-half-d-.6,y-wall-.1,a-.6])
            cube([2*(half+d+.6),wall+1,b-a+1.2]);
        else hull() {
            translate([-half,y-d,a+d]) cube([2*half,.01,b-a-2*d]);
            translate([-half-d-.1,y+.1,a-.1]) cube([2*(half+d+.1),.01,b-a+.2]);
        }
    }
}
module latch_lid_keeper() {
    // Construct in closed coordinates, then invert to the lid's print coordinates.
    translate([0,0,floor+height+seam_gap+lid_total]) rotate([180,0,0])
        difference() {
        front_prism(-4.5,9,[
            [-eps,floor+height+1.8],
            [catch_keeper_u,floor+height+1.8],
            [catch_keeper_u,floor+height+4],
            [catch_keeper_u-1.2,floor+height+4],
            [-eps,floor+height+4+catch_keeper_u-1.2]]);
        fitting_bevel(-4.5,9,catch_keeper_u,floor+height+1,5);
        }
}
// Nominal virtual bending for collision checks only; not a material simulation.
// Keep the virtual release displacement referenced to the original snap zone.
function leaf_shift(v,flex) = let(t=max(0,min(1,v/17.7))) flex*t*t*(3-t)/2;
module leaf_prism(x0,w,u0,u1,v0,v1,flex) {
    // Local axes are X across lever, Y outward, Z upwards.
    translate([x0,0,0]) rotate([90,0,90]) linear_extrude(w)
        polygon(concat(
            [for(i=[0:24]) let(v=v0+(v1-v0)*i/24) [u0+leaf_shift(v,flex),v]],
            [for(i=[24:-1:0]) let(v=v0+(v1-v0)*i/24) [u1+leaf_shift(v,flex),v]]));
}
// Keep the full axle and the central keeper ledge. Short conical
// ends on the barrel leave its pitch circle and pivot position fixed.
module lever_barrel(r) {
    b=latch_chamfer;
    rotate([0,90,0])
        if(b==0) cylinder(r=r,h=catch_width,center=true);
        else rotate_extrude() polygon([[0,-catch_width/2],[r-b,-catch_width/2],
            [r,b-catch_width/2],[r,catch_width/2-b],[r-b,catch_width/2],[0,catch_width/2]]);
}
module lever_edge_cuts() {
    b=latch_chamfer;
    w=catch_width/2;
    t=catch_tip;
    f=catch_face;
    for(s=[-1,1]) scale([s,1,1]) {
        // Outer blade edges and the two corners of the grip in plan.
        translate([0,0,-1]) linear_extrude(t+2)
            polygon([[w-b-.1,f+.1],[w+.1,f+.1],[w+.1,f-b-.1]]);
        translate([0,f+.5,0]) rotate([90,0,0]) linear_extrude(latch_thickness+1)
            polygon([[w-b-.1,t+.1],[w+.1,t+.1],[w+.1,t-b-.1]]);
    }
    rotate([90,0,90]) linear_extrude(catch_width+1,center=true) {
        polygon([[f-b-.1,t+.1],[f+.1,t+.1],[f+.1,t-b-.1]]);
        polygon([[3.3+b+.1,t+.1],[3.2,t+.1],[3.2,t-b-.1]]);
    }
}
// Cut from the print face through the blade. Slot centre lines are
// offset along the normal, so the web width is independent of slope.
module spring_cuts() {
    half=catch_width/2;
    run=catch_run;
    angle=atan(run/5);
    length=sqrt(25+run*run);
    translate([0,catch_face+1,7.5]) rotate([90,0,0])
        linear_extrude(catch_face+3)
        for(s=[1,-1]) scale([s,1]) {
            // Soften the inner notch without shifting the straight sides.
            translate([half-run,0]) offset(r=.6,$fn=48) offset(delta=-.6)
                polygon([[0,0],[run+1,-5-5/run],[run+1,5+5/run]]);
            for(k=[1,-1]) scale([1,k])
                translate([half,-5]) rotate(angle)
                    hull() for(t=[.22,.58])
                        translate([-catch_web-.4,t*length]) circle(r=.4,$fn=32);
        }
}
module latch_local(flex=0) {
    // Relieve the outside heel where a thicker blade swings into the
    // sloped lower shoulder of a recessed bearing at 110 degrees.
    heel=1.5*max(0,catch_face-4.7);
    difference() {
        union() {
            // Integral axle and rounded root; both are coaxial with actual pivot.
            lever_barrel(3);
            rotate([0,90,0]) cylinder(d=catch_pin_d,h=catch_width+2*catch_pin_length,center=true);
            hull() {
                lever_barrel(2.8);
                leaf_prism(-catch_width/2,catch_width,3.3,min(4.7,catch_face),0,2,flex);
            }
            if(heel>0) hull() {
                leaf_prism(-catch_width/2,catch_width,3.3,4.7,0,.1,flex);
                leaf_prism(-catch_width/2,catch_width,3.3,catch_face,heel,heel+.1,flex);
            }
            leaf_prism(-catch_width/2,catch_width,3.3,catch_face,heel,catch_tip,flex);
            // Positive overlap over the keeper, with 0.3 mm vertical free gap.
            leaf_prism(-catch_width/2,catch_width,1.7,catch_face,13.3,14.7,flex);
        }
        // Virtual bending uses the conservative untrimmed blade envelope.
        if(latch_chamfer>0 && flex==0) lever_edge_cuts();
        if(catch_web>0 && flex==0) spring_cuts();
        // Open frame window for positive detent; side strips retain full leaf thickness.
        leaf_prism(-3,6,-1,catch_face+.15,6.0,8.45,flex);
    }
}
module latch_array() {
    for(x=catch_centres) translate([x,0,0]) children();
}
module assembled_latch(angle=0,flex=0) {
    latch_array() translate([0,-depth/2-wall-catch_axis_u,catch_axis_z])
        rotate([angle,0,0]) scale([1,-1,1]) latch_local(flex);
}
module latch_print() {
    // Broad outer leaf face on bed. Support needed only under root/axle regions.
    translate([0,0,catch_face]) rotate([-90,0,0]) latch_local();
}
if (part==7) latch_array() latch_print();
if (part==8) intersection() {
    union() {body();closed_lid();}
    assembled_latch(open_angle,latch_flex);
}
if (part==9) intersection() {
    assembled_lid(open_angle);
    union() {body();assembled_latch(latch_angle,latch_flex);if(handle)assembled_handle(handle_angle);}
}
// Internal assembly visualisation, not a print/export UI option.
if (part==10) {body();if(lid_style=="hinged" && !is_undef(open_angle))assembled_lid(open_angle);else placed_lid(lid_lift);if(high_lid && closure=="latch")assembled_latch();if(handle)assembled_handle(0);}
