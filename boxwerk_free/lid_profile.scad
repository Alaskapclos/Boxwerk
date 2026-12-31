// SPDX-License-Identifier: AGPL-3.0-only
// Clip the two shells in their respective print coordinates.
module split_clip(cover=false, clearance=0) {
    if(!inclined) children();
    else intersection() {
        children();
        rotate([90,0,90]) linear_extrude(width+2*wall+40,center=true)
            polygon(concat([for(v=split_path)
                [cover?-v[0]:v[0], (cover?lid_total+v[1]:floor+height-v[1])-clearance]],
                [[(cover?-1:1)*(depth/2+wall+20),-1],
                 [(cover?1:-1)*(depth/2+wall+20),-1]]));
    }
}

module split_rail(cover) {
    difference() {
        unbroken_rail(cover);
        if(mag_active) magnet_guide_clearance(cover);
    }
}
module unbroken_rail(cover) {
    // An empty second operand of intersection would erase the whole ring.
    raised_split=inclined && closure=="rim" && rim_construction=="raised";
    if(lid_style!="hinged" || (hinge_closed_rim && !raised_split)) {
        if(cover) cover_track(); else base_track();
    } else intersection() {
        if(cover) cover_track(); else base_track();
        if(raised_split)
            let(stop=rim_rear_end-5-4*rim_profile_scale+(cover?.7:0))
            scale([1,cover?-1:1,1])
                translate([-width/2-wall-rib_depth-2,-depth/2-wall-rib_depth-2,-1])
                    cube([width+2*(wall+rib_depth+2),depth/2+wall+rib_depth+2+stop,height+lid_total+floor+25]);
        else
            scale([1,cover?-1:1,1])
                translate([-width/2-wall-10,-depth/2-wall-10,-1])
                    cube([width+2*wall+20,depth/2+wall+10+rim_rear_end-(cover?.4:0),height+lid_total+floor+10]);
    }
}

module split_walls() {
    // Matching walls grow from the roof only over the lowered portion.
    if(split_dividers) split_clip(true,.15) intersection() {
        translate([0,0,lid_thickness-eps]) linear_extrude(lid_height+split_drop+1)
            profile(width+.12,depth+.12,corner+.06);
        translate([-width,-split_end,-1])cube([2*width,depth+wall+5,lid_total+split_drop+2]);
        union() {
        if(divider_bevel>0 && len(bevel_cells) && min(wall_levels)>=height-eps)
            translate([0,0,lid_thickness]) mirror([0,1,0]) divider_foot();
        if(len(joints))
            translate([0,0,lid_thickness-eps]) linear_extrude(lid_height+split_drop+1)
                mirror([0,1]) rounded_plan(height,true);
        else for(w=concat(walls,individual_walls))
            if((len(w)==5?w[4]:divider_height)>=height-eps)
                translate([0,0,lid_thickness-eps]) linear_extrude(lid_height+split_drop+1)
                    mirror([0,1]) wall_strip(w);
        }
    }
}

// Only the sloping snap strip may flex during the rigid-body test.
module split_contact_band() {
    h=floor+height;
    x=width/2+wall+1;
    y=depth/2+wall+1;
    intersection() {
        difference() {
            difference() {
                linear_extrude(h+.01) profile(width+2*wall+.04,depth+2*wall+.04,shell_radius+.02);
                translate([0,0,-eps]) linear_extrude(h+.1)
                    profile(width-.04,depth-.04,max(0,corner-.02));
            }
            split_clip(false,rim_profile_height+.002)
                translate([-x,-y,-.1]) cube([2*x,2*y,h+1]);
        }
        if(lid_style=="hinged" && !hinge_closed_rim)
            translate([-x,-y,-.1]) cube([2*x,y+rim_rear_end,h+1]);
    }
}
