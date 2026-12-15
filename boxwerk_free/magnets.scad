// SPDX-License-Identifier: AGPL-3.0-only
// One carrier profile per end of a row. A connected rail spans the two
// end profiles, individual sockets use the same section at each centre.
module magnet_carrier(x) {
    w=mag_w+2*mag_skin;
    d=mag_d+2*mag_skin;
    c=magnet_chamfer;
    module slice(z,inset) {
        translate([x,mag_y,z]) linear_extrude(.01)
            if(magnet_type=="cylinder") circle(d=d-2*inset);
            else profile(w-2*inset,d-2*inset,max(0,c-inset));
    }
    translate([0,0,-.01]) hull() {
        slice(0,c);
        slice(-c,0);
        slice(-mag_shell+.01,0);
        translate([x,(depth+wall)/2,-mag_shell-mag_ramp+.01])
            cube([max(.2,w-2*c),min(wall-.2,d),.02],center=true);
    }
}
module magnet_cut(x) {
    translate([x,mag_y,-mag_cover-mag_h])
        linear_extrude(mag_h+(mag_cover==0?eps:0))
            if(magnet_type=="cylinder") circle(d=mag_w);
            else square([mag_w,mag_d],center=true);
}
module magnet_rows(cover,holes) {
    for(row=mag_rows) translate([0,0,cover?row[2]:row[1]])
        scale([1,cover?-row[0]:row[0],1])
            if(holes) for(x=mag_centres) magnet_cut(x);
            else if(connect_magnets && len(mag_centres)>1) hull() {
                magnet_carrier(mag_centres[0]);
                magnet_carrier(mag_centres[len(mag_centres)-1]);
            } else for(x=mag_centres) magnet_carrier(x);
}
module magnetic_shell(cover) {
    if(!mag_active) children();
    else difference() {
        union() {children();magnet_rows(cover,false);}
        magnet_rows(cover,true);
    }
}
module magnet_guide_clearance(cover) {
    half=mag_centres[len(mag_centres)-1]+mag_w/2+mag_skin+(cover?.5:.2);
    for(row=mag_rows) scale([1,cover?-row[0]:row[0],1])
        translate([-half,depth/2-max(mag_inner,1)-1,-1])
            cube([2*half,wall+mag_inner+mag_outer+4,height+floor+lid_total+split_drop+20]);
}
