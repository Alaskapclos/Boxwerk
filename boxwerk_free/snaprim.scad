// SPDX-License-Identifier: AGPL-3.0-only
// Own rounded-rectangle loft construction. No imported profile, path sweep or
// formula from Any Box. Functional source observations: docs/RIM-V4.md.
// Hinged rim: rear relief for rotation. Loose lid: full perimeter joint.

// Interpolate the two profiles through the wall. Continue parallel
// to the respective boundary outside the material.
function section_radius(t) = max(0,corner+t+(outer_inset-corner)*min(1,max(0,t/wall)));

module rim_slice(outset,z) {
    translate([0,0,z]) linear_extrude(eps)
        profile(width+2*outset,depth+2*outset,section_radius(outset));
}
module rim_loft(levels) {
    for(i=[0:len(levels)-2]) hull() {
        rim_slice(levels[i][1],levels[i][0]);
        rim_slice(levels[i+1][1],levels[i+1][0]);
    }
}
module snaprim_body_legacy() {
    h=floor+height;
    seat=wall-1.5;
    // The original-like inner axis can reach farther into the corners when
    // large rollers are chosen. Keep the side tongue ahead of that envelope.
    rear_cut=new_pin ? min(depth/2-max(corner,outer_inset)-5,axis_y-pin_radius-5) : depth/2-max(corner,outer_inset)-5;
    rear_taper=new_pin ? rear_cut-4 : depth/2-max(corner,outer_inset)-9;
    // Tongue 0.9–1.2 mm, rooted inside the wall; keep at least 0.85 mm
    // outer wall behind the deepest recess, even at minimum wall/max hold.
    // All distances are independent design choices for this print trial.
    difference() {
        intersection() {
            rim_loft([[h-.4,seat],[h+1.2,seat],
                [h+1.7,seat+.12+rim_hold],[h+2,seat+.12+rim_hold],
                [h+2.5,seat],[h+3,seat],[h+3.2,seat-.2]]);
            // On hinged lids relieve the rear zone. Side tongues taper down toward
            // the hinge; a closed back rim would obstruct the rotation.
            if(lid_style=="hinged") rotate([90,0,90]) linear_extrude(width+2*wall+2,center=true)
                polygon([[-depth/2-wall-1,h-1],
                         [rear_cut,h-1],
                         [rear_cut,h+.05],
                         [rear_taper,h+3.3],
                         [-depth/2-wall-1,h+3.3]]);
        }
        translate([0,0,h-1]) linear_extrude(5)
            profile(width+2*(seat-min(1.2,seat)),depth+2*(seat-min(1.2,seat)),section_radius(seat-min(1.2,seat)));
    }
}
module snaprim_lid_cavity_legacy() {
    // Inverted print coordinates: hinged edge H+0.6; loose edge rests at H.
    // A narrow mouth catches the bead; a deeper recess leaves clearance at rest.
    s=wall-1.5;
    shift=seam_gap-.6;
    rim_loft([[lid_total-4.4+shift,0],[lid_total-3+shift,s+.18],
        [lid_total-2+shift,s+.12+rim_hold+.18],[lid_total-1.1+shift,s+.12+rim_hold+.18],
        [lid_total-.45+shift,s+.12],[lid_total+eps,s+.12]]);
}
module snaprim_lift_tab_legacy() {
    // Small solid thumb ledge on the FRONT in assembly (= +Y in lid print).
    // 45-degree underside grows out of the wall during the upright print.
    w=max(6,min(28,width-2*outer_inset-8));
    inset=width-2*outer_inset-8<6 ? .8 : .4;
    hull() {
        translate([-w/2,depth/2+wall-inset,lid_total-5]) cube([w,.6,1]);
        translate([-w/2,depth/2+wall-inset,lid_total-1.5]) cube([w,3,1]);
    }
}

// V18: independently parameterized versions of our existing lofts.
function rim_legacy() = rim_height_mode=="fixed" && rim_height==3.2 &&
    rim_clearance==.18 && !rim_inverted && (lid_style=="loose" || rim_joint_gap==.6);
module rim_rear_mask(h,q) {
    rear=new_pin ? min(depth/2-max(corner,outer_inset)-5,axis_y-pin_radius-5) : depth/2-max(corner,outer_inset)-5;
    if(lid_style=="hinged") rotate([90,0,90]) linear_extrude(width+2*wall+2,center=true)
        polygon([[-depth/2-wall-1,h-1],[rear,h-1],[rear,h+.05],
                 [rear-4*q,h+3.3*q],[-depth/2-wall-1,h+3.3*q]]);
}
module snaprim_body_v18() {
    if(rim_legacy()) snaprim_body_legacy();
    else {
        h=floor+height;q=rim_profile_scale;s=wall-1.5;inside=s-min(1.2,s);
        levels=[[h-.4*q,s],[h+1.2*q,s],[h+1.7*q,s+.12+rim_hold],
                [h+2*q,s+.12+rim_hold],[h+2.5*q,s],[h+3*q,s],[h+3.2*q,s-.2]];
        intersection() {
            difference() {
                if(!rim_inverted) rim_loft(levels);
                else rim_loft([[h-.4*q,min(wall-inside,wall-.02)],[h+3.2*q,min(wall-inside,wall-.02)]]);
                if(!rim_inverted) rim_loft([[h-1,inside],[h+rim_profile_height+1,inside]]);
                else rim_loft(concat([[h-1,wall-s]],
                    [for(v=levels) [v[0],wall-v[1]]],[[h+rim_profile_height+1,wall-s+.2]]));
            }
            if(lid_style=="hinged") rim_rear_mask(h,q);
        }
    }
}
module snaprim_lid_cavity_v18() {
    if(rim_legacy()) snaprim_lid_cavity_legacy();
    else {
        q=rim_profile_scale;s=wall-1.5;c=rim_clearance;l=lid_total;
        levels=[[l+seam_gap-5*q,0],[l+seam_gap-3.6*q,s+c],
                [l+seam_gap-2.6*q,s+.12+rim_hold+c],
                [l+seam_gap-1.7*q,s+.12+rim_hold+c],
                [l+seam_gap-1.05*q,s-.06+c],[l+eps,s-.06+c]];
        if(!rim_inverted) rim_loft(levels);
        else difference() {
            rim_loft([[levels[0][0],wall+(lid_ribs?rib_depth:0)+2],
                      [l+eps,wall+(lid_ribs?rib_depth:0)+2]]);
            rim_loft(concat([[levels[0][0]-.1,wall-.03]],
                [for(v=levels) [v[0],wall-max(.03,v[1])]],[[l+1,wall-s+.06-c]]));
        }
    }
}
module snaprim_lift_tab_v18() {
    if(!rim_inverted) snaprim_lift_tab_legacy();
    else {
        w=max(6,min(28,width-2*outer_inset-8));inset=width-2*outer_inset-8<6?.8:.4;
        hull() {
            translate([-w/2,depth/2+wall-inset,lid_total+seam_gap-5*rim_profile_scale-.8]) cube([w,.6,1]);
            translate([-w/2,depth/2+wall-inset,lid_total-1.5]) cube([w,3,1]);
        }
    }
}

// V19: own smooth detent in a half-wall joint, with a downward lid tongue.
// No source profile/path from the reference. The bell and 45-degree end ramp
// are independently chosen constructions; see docs/SCHNAPPRAND-V19.md.
function v19_boundary(z) = let(t=(z+rim_profile_height)/rim_profile_height,
    u=abs(t-.70)/.25, bell=u<1 ? (1+cos(180*u))/2 : 0)
    wall/2+rim_hold/2-rim_hold*bell;
module v19_slice(r,z) {
    translate([0,0,z]) linear_extrude(.002,center=true)
        profile(width+2*r,depth+2*r,section_radius(r));
}
module v19_loft(samples) {
    // A continuous constant-width band needs just its two end sections.
    // Avoid coincident seams at the straight-to-round transitions in STL.
    levels=(pip_active && hinge_closed_rim) ? [
        for(i=[0:len(samples)-1])
            if(i==0 || i==len(samples)-1 ||
               samples[i][1]!=samples[i-1][1] || samples[i][1]!=samples[i+1][1])
                samples[i]
    ] : samples;
    for(i=[0:len(levels)-2]) hull() {
        v19_slice(levels[i][1],levels[i][0]);
        v19_slice(levels[i+1][1],levels[i+1][0]);
    }
}
module v19_body_mask() {
    h=floor+height;r=rim_profile_height;rear=rim_rear_end;
    if(lid_style=="hinged") rotate([90,0,90]) linear_extrude(width+2*wall+2,center=true)
        polygon([[-depth/2-wall-1,h-r-.01],[rear-r,h-r-.01],
                 [rear,h],[rear,h+1],[-depth/2-wall-1,h+1]]);
}
module v19_lid_mask() {
    l=lid_total;r=rim_profile_height;rear=rim_rear_end-(surface_rim?.08:0);
    if(lid_style=="hinged") rotate([90,0,90]) linear_extrude(width+2*wall+2,center=true)
        polygon([[depth/2+wall+1,l-1],[-rear,l-1],[-rear,l+seam_gap/2],
                 [-rear+r,l+seam_gap/2+r],[depth/2+wall+1,l+seam_gap/2+r]]);
}
module snaprim_body_cavity() {
    if(high_lid && closure=="rim" && rim_construction=="recessed") {
        h=floor+height;r=rim_profile_height;pad=lid_style=="loose"?.02:0;
        levels=concat([[h-r-pad,v19_boundary(-r)]],
            [for(i=[0:48]) let(z=-r+r*i/48) [h+z,v19_boundary(z)]]);
        intersection() {
            if(rim_inverted) difference() {
                v19_loft(concat(levels,[[h+1,v19_boundary(0)]]));
                // Restrict the pocket to the wall. Full-height partitions must
                // keep their height; only their wall overlap needs clearance.
                v19_loft([[h-r-1,-.04],[h+2,-.04]]);
            }
            else difference() {
                v19_loft([[h-r-pad,wall+(ribs?rib_depth:0)+2],[h+1,wall+(ribs?rib_depth:0)+2]]);
                v19_loft(concat([[h-r-1,wall-v19_boundary(-r)]],
                    [for(v=levels) [v[0],wall-v[1]]],[[h+2,wall-v19_boundary(0)]]));
            }
            if(lid_style=="hinged" && !hinge_closed_rim) v19_body_mask();
        }
    }
}
module snaprim_lid_material() {
    if(high_lid && closure=="rim" && rim_construction=="recessed") {
        l=lid_total;r=rim_profile_height;
        // Full-wall root closes the outside seam. The partial tongue grows from
        // it toward the tip, keeping either the inner or outer shell face flush.
        levels=concat([[surface_rim?l+seam_gap/2:l-eps,v19_boundary(seam_gap/2)-rim_clearance]],
            [for(i=[0:48]) let(q=seam_gap/2+r*i/48,
            z=seam_gap-q) [l+q,v19_boundary(z)-rim_clearance]]);
        intersection() {
            union() {
                if(lid_style!="loose" && !surface_rim) difference() {
                    v19_loft([[l-eps,wall],[l+seam_gap/2,wall]]);
                    v19_loft([[l-1,0],[l+seam_gap/2+1,0]]);
                }
                difference() {
                    if(rim_inverted) v19_loft(levels);
                    else v19_loft([[surface_rim?l+seam_gap/2:l-eps,wall],[l+seam_gap/2+r,wall]]);
                    if(rim_inverted) v19_loft([[l-1,0],[l+seam_gap/2+r+1,0]]);
                    else v19_loft(concat([[l-1,wall-levels[0][1]]],
                        [for(v=levels) [v[0],wall-v[1]]],[[l+seam_gap/2+r+1,wall-levels[len(levels)-1][1]]]));
                }
            }
            if(lid_style=="hinged" && !hinge_closed_rim) v19_lid_mask();
        }
    }
}
module v19_contact_band() {
    h=floor+height;r=rim_profile_height;
    intersection() {
        difference() {
            v19_loft([[h-r-.002,wall+(hinge_closed_rim && !rim_inverted ? .15 : .01)],
                      [h+.01,wall+(hinge_closed_rim && !rim_inverted ? .15 : .01)]]);
            v19_loft([[h-r-1,-.01],[h+1,-.01]]);
        }
        if(lid_style=="hinged" && !hinge_closed_rim) v19_body_mask();
    }
}
module snaprim_rigid_core() {
    if(high_lid && closure=="rim" && rim_construction=="recessed")
        difference() {body_core();if(inclined) split_contact_band(); else v19_contact_band();}
    else body_core();
}
module snaprim_body() {
    if(rim_construction=="raised") snaprim_body_v18();
}
module snaprim_lid_cavity() {
    if(rim_construction=="raised") snaprim_lid_cavity_v18();
}
module snaprim_lift_tab() {
    if(rim_construction=="raised") snaprim_lift_tab_v18();
    else snaprim_lift_tab_legacy();
}
