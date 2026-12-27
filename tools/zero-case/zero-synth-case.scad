// The zero-synth case: a box for a Raspberry Pi Zero v1.3, a 0.96 inch OLED and an EC11
// encoder. Three printed parts: tub, lid and knob. Sizes in millimetres.
// Copyright (C) 2026 the rpi-audio authors. SPDX-License-Identifier: GPL-3.0-or-later
//
// Axes: X right, Y back, Z up, from the outer front left bottom corner of the tub.
// Every part is drawn where it sits in the finished box; pose = "print" lays it on the bed.
//   python3 make.py      exports the three STL files, checks them and packs the zip
//
// [drawing]   Raspberry Pi, RPI-ZERO-V1_2, mechanical drawing of 23/09/2015
// [estimated] usual size of such a part, not measured on yours

part = "assembly";   // tub | lid | knob | ref_pi | ref_plugs | ref_oled | ref_encoder | ref_screws | assembly
pose = "assembly";   // assembly | print
$fn = 64;
e = 0.01;

// ---- shell
W = 133; D = 118; R = 4;                    // the outline of the rpi-audio box
wall = 2.4; floor_t = 2.4; lid_t = 2.4;
RIM = 36.2;                                 // top of the tub
H = RIM + lid_t;

// ---- lid screws: M3 x 12 countersunk, straight into the plastic
screws = [[6.5, 25], [W - 6.5, 25], [6.5, D - 7.5], [W - 6.5, D - 7.5]];
column_d = 8;
m3_clear = 3.4;
m3_pilot = 2.6;                             // as in the rpi-audio box
m3_depth = 14;                              // blind; takes screws of 12 to 16 mm

// ---- Raspberry Pi Zero, connectors to the rear wall, pins to the front
pi = [65, 30, 1.6];                         // [drawing]; thickness [estimated]
pi_gap = 0.3;                               // air between the board and the rear wall
pi_at = [34, D - wall - pi_gap - pi[1]];
pi_z = floor_t + 2.5;                       // underside of the board
pi_top = pi_z + pi[2];
pi_holes = [[3.5, 3.5], [61.5, 3.5], [3.5, 26.5], [61.5, 26.5]];   // [drawing]
// Centres along the board as in the drawing, from its HDMI end. The board lies with
// that end to the right, so x on the case is pi_at[0] + 65 - centre.
hdmi_x = 12.4; usb_x = 41.4; pwr_x = 54;                           // [drawing]
function rear(c) = pi_at[0] + pi[0] - c;
usb_shell = [8.1, 3.2]; usb_mid = 1.45; usb_out = 1.3;    // width [drawing], height and centre above the board [estimated], reach over the edge [drawing]
hdmi_shell = [11.2, 3.3]; hdmi_mid = 1.75; hdmi_out = 0.55;
port_gap = 0.7;                             // round each connector
// The plugs need room too: a pocket in the outside of the wall lets them go in all the way.
usb_plug = [10.6, 8.5];                     // largest grip the micro-USB standard allows
hdmi_plug = [16, 8.5];                      // [estimated]
plug_gap = 0.7;
plug_depth = 1.2;                           // half of the wall stays

// ---- OLED module under the lid
oled = [50, 45];
oled_window = [24.54, 13.71]; bezel = 2.5; bezel_depth = 1.2;
oled_holes = [[-11.75, -11.9], [11.75, -11.9], [-11.75, 11.9], [11.75, 11.9]];
oled_post_d = 5; oled_post_h = 2.4; oled_pilot = 1.8;
oled_glass = [26.7, 19.3]; glass_gap = 0.3;  // the glass is a little wider than the room between the posts

// ---- encoder on its pillar; its own nut holds it to the lid
enc = [95, 45];
enc_z = 27.2;                               // top of the pillar, underside of the encoder board
enc_face = 1.6 + 6.6;                       // board and body, up to the face the neck stands on [estimated]
neck_d = 7; neck_h = 7;                     // M7 x 0.75 [estimated length]
neck_hole = 7.4;
nut = [11.55, 2.5];                         // M7 nut over its corners, with washer
shaft_l = 15;                               // from the same face as the neck
shaft_d = 6; shaft_flat = 4.5;              // D shaft

// ---- knob
knob_d = 18; knob_h = 12; knob_gap = 1;     // gap over the lid
bore_d = 6.15; bore_flat = 4.675;           // the shaft, plus 0.15: a push fit in most printers
hood_d = 12.6; hood_h = 4;                  // hollow over the nut and the neck

// ---------------------------------------------------------------- helpers
module rr(w, d, r, n = $fn) { hull() for (x = [r, w - r], y = [r, d - r]) translate([x, y]) circle(r, $fn = n); }
module in_wall(x, z, w, h, y0, y1) { translate([x - w/2, y0, z - h/2]) cube([w, y1 - y0, h]); }
module d_shaft(d, flat, h) { intersection() { cylinder(d = d, h = h); translate([-d, d/2 - flat, 0]) cube([2*d, 2*d, h]); } }

// ---------------------------------------------------------------- tub
module shell() {
  difference() {
    linear_extrude(RIM) rr(W, D, R, 96);
    translate([wall, wall, floor_t]) cube([W - 2*wall, D - 2*wall, RIM]);
  }
}
module column(p) {   // for a lid screw, tied to the walls next to it
  h = RIM - floor_t + e;
  hull() {
    translate([p[0], p[1], floor_t - e]) cylinder(d = column_d, h = h);
    translate([p[0] < W/2 ? wall - 0.5 : W - wall, p[1] - column_d/2, floor_t - e]) cube([0.5, column_d, h]);
    if (p[1] > D/2) translate([p[0] - column_d/2, D - wall, floor_t - e]) cube([column_d, 0.5, h]);
  }
}
module pillar() {   // open at the back for the pins of the encoder board
  translate([enc[0], enc[1], floor_t - e]) difference() {
    cylinder(d = 26, h = enc_z - floor_t + e);
    translate([-8, 3, -1]) cube([16, 20, 40]);
    translate([0, 0, enc_z - floor_t - 3]) cylinder(d = 8, h = 10);
  }
}
module plug_pocket(x0, x1, z, h) {   // 45 degrees on top: prints without support
  y = D - plug_depth;
  hull() {
    translate([x0, y, z - h/2]) cube([x1 - x0, plug_depth + 1, h]);
    translate([x0, D, z - h/2]) cube([x1 - x0, 1, h + plug_depth]);
  }
}
module tub() {
  difference() {
    union() {
      shell();
      for (p = screws) column(p);
      for (h = pi_holes) translate([pi_at[0] + h[0], pi_at[1] + h[1], floor_t - e]) cylinder(d = 6, h = pi_z - floor_t + e);
      pillar();
    }
    for (p = screws) translate([p[0], p[1], RIM]) {
      translate([0, 0, -m3_depth]) cylinder(d = m3_pilot, h = m3_depth + 1);
      translate([0, 0, -(m3_clear - m3_pilot)/2]) cylinder(d1 = m3_pilot, d2 = m3_clear + 0.2, h = (m3_clear - m3_pilot)/2 + 0.1);
    }
    for (h = pi_holes) translate([pi_at[0] + h[0], pi_at[1] + h[1], floor_t - 1]) cylinder(d = 2.3, h = 10);
    for (c = [usb_x, pwr_x])
      in_wall(rear(c), pi_top + usb_mid, usb_shell[0] + 2*port_gap, usb_shell[1] + 2*port_gap, D - wall - 1, D + 1);
    in_wall(rear(hdmi_x), pi_top + hdmi_mid, hdmi_shell[0] + 2*port_gap, hdmi_shell[1] + 2*port_gap, D - wall - 1, D + 1);
    plug_pocket(rear(pwr_x) - usb_plug[0]/2 - plug_gap, rear(usb_x) + usb_plug[0]/2 + plug_gap, pi_top + usb_mid, usb_plug[1] + 2*plug_gap);
    plug_pocket(rear(hdmi_x) - hdmi_plug[0]/2 - plug_gap, rear(hdmi_x) + hdmi_plug[0]/2 + plug_gap, pi_top + hdmi_mid, hdmi_plug[1] + 2*plug_gap);
    for (y = [36:5:71]) translate([W - wall - 1, y - 1, floor_t + 2.5]) cube([wall + 2, 2, RIM - floor_t - 5]);
  }
}

// ---------------------------------------------------------------- lid
module lid() {
  difference() {
    union() {
      translate([0, 0, RIM]) linear_extrude(lid_t) rr(W, D, R, 96);
      translate([0, 0, RIM - 2.5]) linear_extrude(2.5 + e) difference() {   // skirt inside the tub
        translate([wall + 0.3, wall + 0.3]) square([W - 2*wall - 0.6, D - 2*wall - 0.6]);
        translate([wall + 1.5, wall + 1.5]) square([W - 2*wall - 3, D - 2*wall - 3]);
      }
      difference() {
        for (h = oled_holes) translate([oled[0] + h[0], oled[1] + h[1], RIM - oled_post_h]) cylinder(d = oled_post_d, h = oled_post_h + e);
        translate([oled[0] - 20, oled[1] - oled_glass[1]/2 - glass_gap, RIM - 10]) cube([40, oled_glass[1] + 2*glass_gap, 10]);
      }
    }
    for (p = screws) translate([p[0], p[1], 0]) {
      translate([-5.5, -5.5, RIM - 3]) cube([11, 11, 4]);
      translate([0, 0, RIM - 3]) cylinder(d = m3_clear, h = 10);
      translate([0, 0, H - 1.6]) cylinder(d1 = 3.4, d2 = 6.6, h = 1.6 + e);
    }
    translate([oled[0] - oled_window[0]/2, oled[1] - oled_window[1]/2, RIM - 1]) cube([oled_window[0], oled_window[1], 10]);
    translate([oled[0] - oled_window[0]/2 - bezel, oled[1] - oled_window[1]/2 - bezel, H - bezel_depth]) cube([oled_window[0] + 2*bezel, oled_window[1] + 2*bezel, 10]);
    for (h = oled_holes) translate([oled[0] + h[0], oled[1] + h[1], RIM - oled_post_h - 1]) cylinder(d = oled_pilot, h = oled_post_h + 2);
    translate([enc[0], enc[1], RIM - 1]) cylinder(d = neck_hole, h = 10);
  }
}

// ---------------------------------------------------------------- knob: hollow side at z = 0
module knob_local() {
  difference() {
    cylinder(d = knob_d, h = knob_h, $fn = 128);
    translate([0, 0, -1]) cylinder(d = hood_d, h = hood_h + 1);
    d_shaft(bore_d, bore_flat, knob_h + 1);
  }
}

// ---------------------------------------------------------------- what goes inside (not printed)
module ref_pi() {
  difference() {
    translate([pi_at[0], pi_at[1], pi_z]) linear_extrude(pi[2]) rr(pi[0], pi[1], 3);
    for (h = pi_holes) translate([pi_at[0] + h[0], pi_at[1] + h[1], 0]) cylinder(d = 2.75, h = 20);
  }
  edge = pi_at[1] + pi[1];
  for (c = [usb_x, pwr_x]) {
    in_wall(rear(c), pi_top + 1.35, 7.5, 2.7, edge - 4.6, edge + usb_out);
    in_wall(rear(c), pi_top + usb_mid, usb_shell[0], usb_shell[1], edge + usb_out - 0.6, edge + usb_out);
  }
  in_wall(rear(hdmi_x), pi_top + 1.7, hdmi_shell[0], 3.4, edge - 7, edge + hdmi_out);
  translate([pi_at[0] + pi[0]/2 - 25.4, pi_at[1] + 3.5 - 2.54, pi_top - e]) cube([50.8, 5.08, 11]);       // pins
  translate([pi_at[0] + pi[0] - 0.4, pi_at[1] + 30 - 16.9 - 6, pi_top - e]) cube([2.7, 12, 1.4]);          // card
}
module ref_plugs() {   // grips of the largest plugs, pushed in until they meet the connector
  edge = pi_at[1] + pi[1];
  for (c = [usb_x, pwr_x]) in_wall(rear(c), pi_top + usb_mid, usb_plug[0], usb_plug[1], max(edge + usb_out, D - plug_depth) + e, D + 20);
  in_wall(rear(hdmi_x), pi_top + hdmi_mid, hdmi_plug[0], hdmi_plug[1], D - plug_depth + e, D + 20);
}
module ref_oled() {
  z = RIM - oled_post_h;
  translate([oled[0], oled[1], z]) {
    difference() {
      translate([-13.65, -13.9, -1.2 - e]) cube([27.3, 27.8, 1.2]);
      for (h = oled_holes) translate([h[0], h[1], -5]) cylinder(d = 2, h = 10);
    }
    translate([-oled_glass[0]/2, -oled_glass[1]/2, -2*e]) cube([oled_glass[0], oled_glass[1], 2.2]);
  }
}
module ref_encoder() translate([enc[0], enc[1], enc_z + e]) {
  cylinder(d = 23, h = 1.6);
  translate([-6, -6, 1.5]) cube([12, 12, enc_face - 1.5]);
  translate([0, 0, enc_face - e]) cylinder(d = neck_d, h = neck_h);
  translate([0, 0, enc_face - e]) cylinder(d = shaft_d, h = shaft_l - 7);
  translate([0, 0, enc_face + shaft_l - 7 - 2*e]) d_shaft(shaft_d, shaft_flat, 7);
  translate([0, 0, H - enc_z]) cylinder(d = nut[0], h = nut[1]);
}
module ref_screws() for (p = screws) translate([p[0], p[1], H - 0.28]) {   // M3 x 12, DIN 7991; its cone sits on that of the lid
  translate([0, 0, -1.5]) cylinder(d1 = 3, d2 = 6, h = 1.5);
  translate([0, 0, -12]) cylinder(d = 3, h = 11);
}

// ---------------------------------------------------------------- output
module knob() translate([enc[0], enc[1], H + knob_gap]) knob_local();
module print_pose() {
  if (part == "tub") tub();
  if (part == "lid") translate([0, D, H]) rotate([180, 0, 0]) lid();                        // face down
  if (part == "knob") translate([knob_d/2, knob_d/2, knob_h]) rotate([180, 0, 0]) knob_local();   // hollow side up
}
if (pose == "print") print_pose();
else if (part == "tub") tub();
else if (part == "lid") lid();
else if (part == "knob") knob();
else if (part == "ref_pi") ref_pi();
else if (part == "ref_plugs") ref_plugs();
else if (part == "ref_oled") ref_oled();
else if (part == "ref_encoder") ref_encoder();
else if (part == "ref_screws") ref_screws();
else {
  color("#e6e8eb") tub();
  color("#cbccce") lid();
  color("#1c2027") knob();
  color("#0e6a3e") ref_pi();
  color("#163f8c") ref_oled();
  color("#a7aab0") { ref_encoder(); ref_screws(); }
}
