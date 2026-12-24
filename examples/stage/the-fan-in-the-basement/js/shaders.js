const NOISE = `
    uvec3 mill(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
    float dice(vec3 p) { return float(mill(uvec3(ivec3(p) + 32768)).x >> 8) / 16777216.; }
    float dice(vec2 p) { return dice(vec3(p, 7.)); }
    float cloud(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f);
      return mix(mix(mix(dice(i), dice(i + vec3(1, 0, 0)), f.x), mix(dice(i + vec3(0, 1, 0)), dice(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(dice(i + vec3(0, 0, 1)), dice(i + vec3(1, 0, 1)), f.x), mix(dice(i + vec3(0, 1, 1)), dice(i + 1.), f.x), f.y), f.z); }
    float cloud(vec2 p) { return cloud(vec3(p, .5)); }
    float fog(vec3 p) { return cloud(p) * .5 + cloud(p * 2.03 + 9.) * .27 + cloud(p * 4.1 + 17.) * .15 + cloud(p * 8.3 + 31.) * .08; }
    float fog(vec2 p) { return fog(vec3(p, 3.7)); }`;

const CORRIDOR = `
    const int LAMPS = 4;
    void lamp(int k, out vec3 m, out vec3 u, out vec3 v, out vec3 e) {
      if (k < 3) { float z = k == 0 ? -3.4 : k == 1 ? -10.4 : -13.9; m = vec3(.05, 2.24, z); u = vec3(.09, 0, 0); v = vec3(0, 0, .09); e = vec3(1, .86, .66) * (k == 0 ? 150. : 120.); }
      else { m = vec3(1.55, 1.15, -8.6); u = vec3(0, 0, -.42); v = vec3(0, 1.05, 0); e = vec3(1, .9, .72) * 6.; }
    }
    float pane(int k, float x, float y) { return 1.; } float gobo(vec3 p, vec3 l, int k) { return 1.; } vec3 sky(vec3 d) { return vec3(0); }
    vec3 haze(vec3 o, vec3 d, float t) { vec3 c = vec3(0); for (int k = 0; k < 4; k++) { vec3 m, u, v, e; lamp(k, m, u, v, e); if (k == 3) { m.x = .8; e *= .9; } vec3 q = m - o; float b = dot(q, d), h = sqrt(max(dot(q, q) - b * b, .0004)); c += e * (k == 3 ? .0035 : .00007) * (atan((t - b) / h) + atan(b / h)) / h; } return c; }
    float pipe(vec2 p, vec2 c, float r, float z, float every, inout float ends) { float d = length(p - c) - r; float s = abs(mod(z, every) - every * .5); ends = min(ends, max(length(p - c) - r * 1.42, s - .022)); return d; }
    float map(vec3 p) {
      D = 1e9; add(p.y, 1); add(2.5 - p.y, 2); add(p.x + 1.05, 3);
      float wall = max(1.05 - p.x, -box(p - vec3(1.2, 1., -8.6), vec3(.6, 1.12, .46), .01)); add(wall, 3);
      add(max(p.x < 1.05 ? 9. : 0., 2.2 - p.x), 3); add(p.z + 17., 3);
      add(max(box(p - vec3(1.06, 1.06, -8.6), vec3(.04, 1.12, .53), .01), -box(p - vec3(1.1, 1., -8.6), vec3(.3, 1.1, .45), .005)), 8);                 // door frame
      add(box(p - vec3(-.15, 1.02, -16.98), vec3(.46, 1.02, .05), .01), 8); add(box(p - vec3(.2, 1.02, -16.9), vec3(.012, .06, .03), .008), 6);
      if (p.y > 1.7 || p.x < -.7 || p.x > .7) {
        float ends = 1e9; vec2 q = p.xy;
        add(pipe(q, vec2(-.8, 2.2), .105, p.z, 2.35, ends), 4); add(pipe(q, vec2(-.53, 2.3), .06, p.z + .5, 2.35, ends), 5); add(pipe(q, vec2(-.9, 1.94), .045, p.z + .9, 3.1, ends), 5); add(pipe(q, vec2(-.94, 1.78), .024, p.z + .3, 1.9, ends), 5);
        add(pipe(q, vec2(.72, 2.28), .125, p.z + .2, 1.6, ends), 4); add(pipe(q, vec2(.47, 2.36), .03, p.z + .4, 2.1, ends), 5); add(ends, 6);
        vec3 h = p; h.z = mod(p.z + 1.1, 2.35) - 1.175; add(box(h - vec3(-.72, 2.055, 0), vec3(.27, .012, .02), .004), 6); add(box(h - vec3(-.45, 2.3, 0), vec3(.008, .25, .012), .002), 6); add(box(h - vec3(.7, 2.13, .3), vec3(.2, .012, .02), .004), 6);
        // one pipe comes down on the left, with a wheel to shut it; another on the right, close to us
        add(rod(p, vec3(-.9, 0, -5.4), vec3(-.9, 1.94, -5.4), .05), 5); add(can(p - vec3(-.9, 1.1, -5.4), .085, .05), 6); add(rod(p, vec3(-.9, 1.1, -5.4), vec3(-.68, 1.1, -5.4), .013), 6);
        vec3 w = p - vec3(-.68, 1.1, -5.4); w = w.zyx; add(ring_(w, .12, .011), 7); float a = atan(w.y, w.x), s = mod(a, 1.2566) - .6283; add(max(length(vec2(length(w.xy) * sin(s), w.z)) - .007, length(w.xy) - .12), 7);
        add(rod(p, vec3(.9, 0, -2.3), vec3(.9, 2.3, -2.3), .062), 5); add(can(p - vec3(.9, .62, -2.3), .092, .03), 6); add(can(p - vec3(.9, 1.7, -2.3), .092, .03), 6);
        add(box(p - vec3(1.02, 1.36, -4.2), vec3(.05, .2, .15), .01), 6); add(rod(p, vec3(1.02, 1.5, -4.2), vec3(1.02, 2.4, -4.2), .012), 5);
      }
      if (p.y > 2.) { vec3 l = p - vec3(.05, 2.43, 0); l.z = mod(p.z - .1 + 1.75, 3.5) - 1.75; add(can(l, .12, .045), 6); add(max(length(l - vec3(0, -.045, 0)) - .095, l.y + .03), 9); add(max(abs(length(l - vec3(0, -.045, 0)) - .112) - .003, abs(l.x) - .004), 6); add(max(abs(length(l - vec3(0, -.045, 0)) - .112) - .003, abs(l.z) - .004), 6); }
      if (p.y < 1.) { vec3 b = p - vec3(-.62, .15, -4.35); float r = .13 + b.y * .16; add(max(abs(length(b.xz) - r) - .004, abs(b.y) - .15) * .8, 7); add(can(b - vec3(0, -.13, 0), .11, .01), 7); add(abs(b.x) < .3 ? length(vec2(length((b - vec3(0, .15, 0)).xy * vec2(1, 1.1)) - .152, b.z)) + (b.y < .15 ? .02 : 0.) - .003 : 1., 7);
        vec3 c = p - vec3(.72, 0, -6.6); c.xz *= rot(.35);                                                                                          // a chair nobody sits on
        vec3 q = vec3(abs(c.x), c.y, c.z); add(box(c - vec3(0, .45, 0), vec3(.2, .014, .19), .01), 7); add(rod(q, vec3(.17, .44, .16), vec3(.19, 0, .19), .013), 7); add(rod(q, vec3(.17, .85, -.2), vec3(.19, 0, -.2), .013), 7); add(box(c - vec3(0, .76, -.2), vec3(.18, .06, .008), .006), 7); }
      return D;
    }
    void stuff(vec3 p, vec3 d, inout vec3 n, int id, inout Stuff m) {
      if (id == 1) { float wet = smoothstep(.5, .62, fog(p * vec3(1.1, 1, .55) + 4.) + .12 * exp(-abs(p.x + .55) * 3.)); m.paint = vec3(.3, .29, .27) * (.55 + .8 * fog(p * 3.)) * (1. - .45 * wet) * (.8 + .4 * cloud(p * 60.)); n = bump(p, n, 26., mix(.5, .015, wet)); m.shine = mix(.0, .1, wet); m.rough = mix(.5, .02, wet); }
      else if (id == 2) { m.paint = vec3(.46) * (.7 + .5 * fog(p * 2.)); n = bump(p, n, 18., .35); }
      else if (id == 3) {
        bool end = abs(n.z) > .5; vec2 q = end ? p.xy : p.zy; vec2 b = q / vec2(.44, .215); b.x += .5 * mod(floor(b.y), 2.); vec2 f = fract(b) - .5; vec2 g = (.5 - abs(f)) * vec2(.44, .215); float joint = smoothstep(.009, .002, min(g.x, g.y));
        float low = smoothstep(1.262, 1.258, p.y), line = low * smoothstep(1.225, 1.229, p.y), old = fog(p * vec3(1.4, .5, 1.4) + 3.), drip = smoothstep(.55, .8, fog(vec3(q.x * 9., q.y * .7, 1.))) * smoothstep(.4, 2.4, p.y);
        m.paint = mix(vec3(.6, .6, .55), vec3(.2, .27, .24), low); m.paint = mix(m.paint, vec3(.05), line); m.paint *= .62 + .6 * old; m.paint *= 1. - .5 * drip; m.paint *= 1. - .35 * joint; m.paint *= .86 + .2 * dice(floor(b)); m.paint *= mix(.45, 1., smoothstep(.0, .35, p.y + .1 * old));
        float chip = smoothstep(.66, .7, fog(p * 7.)) * smoothstep(1.4, .2, p.y); m.paint = mix(m.paint, vec3(.5, .48, .44), chip);
        n = bump(p, n, 30., .32); vec2 tilt = sign(f) * vec2(smoothstep(.014, .003, g.x), smoothstep(.014, .003, g.y)) * .55; if (end) n = normalize(n + vec3(tilt, 0)); else n = normalize(n + vec3(0, tilt.y, tilt.x)); m.shine = .035; m.rough = .34;
      }
      else if (id == 4) { float wrap = fract(p.z * 9. + p.y * 2.); m.paint = vec3(.52, .5, .45) * (.55 + .7 * fog(p * 6.)) * (.7 + .3 * smoothstep(0., .12, wrap)); n = bump(p, n, 22., .5); }
      else if (id == 5) { m.paint = vec3(.3, .31, .3) * (.5 + .9 * fog(p * 7.)); m.shine = .1; m.rough = .28; n = bump(p, n, 30., .15); }
      else if (id == 6) { m.paint = vec3(.18) * (.6 + .8 * fog(p * 12.)); m.shine = .12; m.rough = .35; }
      else if (id == 7) { m.paint = vec3(.23, .2, .17) * (.6 + .8 * fog(p * 14.)); m.shine = .1; m.rough = .3; }
      else if (id == 8) { m.paint = vec3(.13, .16, .15) * (.7 + .6 * fog(p * 4.)); m.shine = .08; m.rough = .25; }
      else { float z = p.z; bool dead = z < -5.2 && z > -8.; m.paint = vec3(.6); m.glow = dead ? vec3(.0) : vec3(1, .86, .66) * 7.; m.shine = .05; m.rough = .1; }
    }`;

// The fan. Behind it, half a metre in, the duct is bricked up: one sees it when the blades stand still.
const FAN = `
    const int LAMPS = 3;
    void lamp(int k, out vec3 m, out vec3 u, out vec3 v, out vec3 e) {
      if (k == 0) { m = vec3(.0, .455, -.27); u = vec3(-.2, 0, 0); v = vec3(0, -.02, .09); e = vec3(.92, 1, .84) * 30. * back; }
      else if (k == 1) { m = vec3(-1.7, 1.25, 1.35); u = vec3(.22, 0, .3); v = vec3(0, .45, 0); e = vec3(1, .74, .46) * 13.; }
      else { m = vec3(1.9, -.5, .5); u = vec3(0, 0, .12); v = vec3(0, .7, 0); u = -u; e = vec3(.45, .8, .85) * 5.; if (dot(cross(u, v), -m) < 0.) u = -u; }
    }
    float pane(int k, float x, float y) { return 1.; } float gobo(vec3 p, vec3 l, int k) { return 1.; } vec3 sky(vec3 d) { return vec3(.006); } vec3 haze(vec3 o, vec3 d, float t) { return vec3(.004, .005, .0045); }
    float blades(vec3 p) {
      float r = length(p.xy); if (abs(p.z) > .12) return abs(p.z) - .09; if (r > .56) return r - .5;
      float a = atan(p.y, p.x) + SPIN, s = 1.256637; a = mod(a, s) - s * .5; a -= .28 * (r - .2); vec2 q = vec2(a * r, p.z + .01); float tilt = mix(.78, .4, smoothstep(.1, .47, r)); q *= rot(tilt); q.y += q.x * q.x * .8;
      float chord = mix(.06, .205, smoothstep(.08, .42, r)); vec2 e = vec2(abs(q.x) - chord + .02, r - .472 + .02); float edge = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - .02;
      return max(edge, abs(q.y) - .0035) * .6;
    }
    float map(vec3 p) {
      D = 1e9; float r = length(p.xy);
      add(max(-(p.z + .5), p.z + .5 > 0. ? p.z + .5 : 0.), 1);                                          // bricks
      add(max(max(.497 - r, p.z), -.56 - p.z), 2);                                                      // the duct
      add(max(box(p - vec3(0, 0, .012), vec3(.62, .62, .014), .006), .497 - r), 3); add(length(vec2(r - .505, p.z - .03)) - .014, 3);
      add(max(p.z, .6 - max(abs(p.x), abs(p.y))), 4);
      { vec3 b = abs(p) - vec3(.57, .57, 0); b.z = p.z - .026; add(drum(b, .017, .01, .003), 5); vec3 c = vec3(abs(p.x) > abs(p.y) ? abs(p.xy) : abs(p.yx), p.z); add(drum(c - vec3(.57, .0, .026), .013, .008, .003), 5); }
      add(blades(p), 6);
      { vec3 q = p; add(drum(q - vec3(0, 0, .0), .105, .055, .02), 7); add(drum(q - vec3(0, 0, .06), .05, .012, .006), 5); add(drum(q - vec3(0, 0, -.2), .12, .11, .02), 7); }
      { vec3 q = p + vec3(0, 0, .2); q.xy *= rot(.5236); add(box(q, vec3(.5, .018, .012), .003), 7); q.xy *= rot(1.5708); add(box(q, vec3(.5, .018, .012), .003), 7); }
      if (p.z > .03) {                                                                                  // the guard, with fluff on its wires
        float dome = .115 + .05 * (1. - r * r * 3.7), dz = p.z - dome; if (abs(dz) > .05) add(abs(dz) - .035, 8); else {
          float k = clamp(floor(r / .042 + .5), 2., 12.), fluff = .0012 * cloud(p * 90.); add((length(vec2(r - k * .042, dz)) - .0034 - fluff) * .9, 8);
          float a = atan(p.y, p.x), s = PI / 4.; a = mod(a + .2, s) - s * .5; add((max(length(vec2(r * sin(a), dz + .005)) - .0044, r - .505)) * .9, 8); add(drum(p - vec3(0, 0, dome), .062, .006, .003), 5); }
        float a = atan(p.y, p.x), s = PI / 2.; a = mod(a + .2, s) - s * .5; vec2 q = vec2(r * cos(a) - .505, r * sin(a)); if (r > .4) add(length(vec3(q, max(abs(p.z - .07) - .05, 0.))) - .006, 8); }
      add(rod(p, vec3(.44, -.6, .05), vec3(.44, -1.4, .05), .013), 5); add(box(p - vec3(.44, -.62, .05), vec3(.045, .055, .032), .006), 7); add(rod(p, vec3(.42, -.57, .06), vec3(.1, -.47, .05), .008), 9);
      return D;
    }
    void stuff(vec3 p, vec3 d, inout vec3 n, int id, inout Stuff m) {
      if (id == 1) { vec2 b = (p.xy + vec2(.03, .01)) / vec2(.225, .075); b.x += .5 * mod(floor(b.y), 2.); vec2 c = floor(b), f = fract(b) - .5; vec2 g = (.5 - abs(f)) * vec2(.225, .075) + .004 * (cloud(p * 40.) - .5); float joint = smoothstep(.007, .0045, min(g.x, g.y));
        vec3 brick = mix(vec3(.4, .15, .085), vec3(.52, .25, .14), dice(c)) * (.55 + .8 * fog(p * 22.)) * (.65 + .6 * dice(c + 9.)); m.paint = mix(brick, vec3(.56, .53, .47) * (.7 + .5 * fog(p * 30.)), joint); m.paint *= .75 + .4 * fog(p * 3.); n = bump(p, n, 60., .6); n = normalize(n + vec3(sign(f) * vec2(smoothstep(.012, .004, g.x), smoothstep(.012, .004, g.y)) * .8, 0) * (1. - joint)); }
      else if (id == 2) { m.paint = vec3(.3) * (.5 + .8 * fog(p * 6.)); m.shine = .16; m.rough = .3; }
      else if (id == 3) { m.paint = vec3(.34, .4, .36) * (.62 + .6 * fog(p * 5.)); float rust = smoothstep(.56, .7, fog(p * 9. + 5.) + .16 * smoothstep(.09, .0, abs(length(p.xy) - .52))); m.paint = mix(m.paint, vec3(.2, .1, .05), rust); m.shine = .07 * (1. - rust); m.rough = .24; n = bump(p, n, 40., .16 + .5 * rust);
        float in_; vec2 q = (p.xy - vec2(-.585, -.6)) / vec2(.21, .072); q.y = 1. - q.y; float s = sheet(q, vec4(0, .25, .25, .0859), in_); if (in_ > .5) { m.paint = mix(m.paint, vec3(s) * vec3(.62, .58, .48), .97); m.shine = .1; } }
      else if (id == 4) { m.paint = vec3(.42, .43, .38) * (.6 + .6 * fog(p * 2.5)); n = bump(p, n, 24., .5); float d = smoothstep(.6, .75, fog(p * 5.)); m.paint *= 1. - .3 * d; m.paint *= mix(.5, 1., smoothstep(.62, .9, max(abs(p.x), abs(p.y)))); }
      else if (id == 5) { m.paint = vec3(.25) * (.6 + .7 * fog(p * 30.)); m.shine = .3; m.rough = .25; }
      else if (id == 6) { float r = length(p.xy); m.paint = vec3(.3, .31, .3) * (.5 + .8 * fog(vec3(r * 12., 3, 3))); m.shine = .14; m.rough = .28; }
      else if (id == 7) { m.paint = vec3(.13, .15, .14) * (.6 + .8 * fog(p * 9.)); m.shine = .12; m.rough = .3; n = bump(p, n, 50., .2); }
      else if (id == 8) { m.paint = vec3(.34, .33, .3) * (.5 + .9 * cloud(p * 60.)); m.shine = .3 * smoothstep(.65, .3, cloud(p * 45.)); m.rough = .22; }
      else { m.paint = vec3(.03); m.shine = .08; m.rough = .3; }
    }`;

// A wall opposite the fan: the lamp in the duct throws its blades across it.
const OPPOSITE = `
    const int LAMPS = 2;
    void lamp(int k, out vec3 m, out vec3 u, out vec3 v, out vec3 e) { if (k == 0) { m = vec3(-.35, 1.5, 3.7); u = vec3(-.03, 0, 0); v = vec3(0, .03, 0); e = vec3(1, .95, .8) * 11500.; } else { m = vec3(-3., 2.6, 2.); u = vec3(.3, 0, .4); v = vec3(0, .3, -.1); e = vec3(.8, .9, 1) * 1.; } }
    float pane(int k, float x, float y) { return 1.; } vec3 sky(vec3 d) { return vec3(0); } vec3 haze(vec3 o, vec3 d, float t) { return vec3(.012); }
    float gobo(vec3 p, vec3 l, int k) {
      if (k > 0) return 1.; float s = (2.75 - p.z) / l.z; if (s < 0.) return 1.; vec2 q = (p + l * s).xy - vec2(-.3, 1.5); float r = length(q); if (r > .49) return 0.; if (r < .11) return 0.;
      float a = atan(q.y, q.x) + SPIN, c = 1.256637; a = mod(a, c) - c * .5 - .3 * (r - .2); if (abs(a) < mix(.5, .33, r * 2.)) return .0; float g = abs(mod(r, .084) - .042); if (g < .002) return 0.; return 1.; }
    float map(vec3 p) {
      D = 1e9; add(p.y, 1); add(p.z, 3); add(p.x + 2.4, 3);
      { float e = 1e9; vec2 q = p.xz; add(length(q - vec2(1.28, .13)) - .075, 5); add(length(q - vec2(1.5, .09)) - .04, 5); vec3 f = p; f.y = mod(p.y - .2, 1.3) - .65; add(max(length(q - vec2(1.28, .13)) - .105, abs(f.y) - .022), 6); add(max(length(q - vec2(1.5, .09)) - .06, abs(f.y - .2) - .016), 6); }
      add(length(p.yz - vec2(2.45, .16)) - .09, 4); add(rod(p, vec3(-.95, 2.4, .02), vec3(-.95, 1.52, .02), .011), 5); add(box(p - vec3(-.95, 1.44, .03), vec3(.05, .08, .03), .008), 6);
      vec3 c = p - vec3(.52, 0, .55); if (box(c - vec3(0, .45, 0), vec3(.35, .5, .35), 0.) > .05) add(box(c - vec3(0, .45, 0), vec3(.35, .5, .35), 0.) + .02, 7); else { c.xz *= rot(-.5);
        vec3 q = vec3(abs(c.x), c.y, c.z); add(box(c - vec3(0, .45 + .02 * dot(c.xz, c.xz), 0), vec3(.2, .012, .19), .01), 7); add(rod(q, vec3(.17, .44, .16), vec3(.19, 0, .19), .014), 7); add(rod(q, vec3(.17, .88, -.22), vec3(.18, .44, -.18), .014), 7); add(rod(q, vec3(.18, .44, -.18), vec3(.19, 0, -.21), .014), 7); add(rod(q, vec3(0, .2, .175), vec3(.18, .2, .175), .008), 7); add(rod(q, vec3(.18, .16, .17), vec3(.185, .16, -.2), .008), 7);
        add(box(c - vec3(0, .8, -.215 + .5 * c.x * c.x), vec3(.175, .07, .006), .005), 7);
        vec3 k = c - vec3(-.02, .478, .02); k.xz *= rot(.4); add(box(k - vec3(0, .012 * sin(k.x * 14.) * .3, 0), vec3(.11, .008, .075), .004), 9); }                                       // a folded newspaper
      return D;
    }
    void stuff(vec3 p, vec3 d, inout vec3 n, int id, inout Stuff m) {
      if (id == 1) { m.paint = vec3(.25) * (.5 + .8 * fog(p * 4.)); n = bump(p, n, 26., .4); m.shine = .04; m.rough = .2; }
      else if (id == 3) { vec2 q = abs(n.x) > .5 ? p.zy : p.xy; vec2 b = q / vec2(.44, .215); b.x += .5 * mod(floor(b.y), 2.); vec2 f = fract(b) - .5, g = (.5 - abs(f)) * vec2(.44, .215); float joint = smoothstep(.009, .003, min(g.x, g.y)), low = smoothstep(1.262, 1.258, p.y), line = low * smoothstep(1.225, 1.229, p.y), old = fog(p * vec3(1.4, .6, 1.4) + 8.);
        m.paint = mix(vec3(.62, .62, .56), vec3(.26, .32, .29), low); m.paint = mix(m.paint, vec3(.06), line); m.paint *= .6 + .62 * old; m.paint *= 1. - .3 * joint; m.paint *= .88 + .18 * dice(floor(b)); m.paint *= 1. - .4 * smoothstep(.55, .8, fog(vec2(q.x * 9., q.y * .7)));
        n = bump(p, n, 30., .35); vec2 tilt = sign(f) * vec2(smoothstep(.014, .003, g.x), smoothstep(.014, .003, g.y)) * .55; n = normalize(n + (abs(n.x) > .5 ? vec3(0, tilt.y, tilt.x) : vec3(tilt, 0))); }
      else if (id == 9) { m.paint = vec3(.6) * (.55 + .5 * step(.35, fract(p.x * 46. + p.z * 9.)) * step(.2, cloud(p * 70.))); }
      else { m.paint = (id == 7 ? vec3(.2, .15, .1) : id == 4 ? vec3(.48) : vec3(.26)) * (.5 + .9 * fog(p * 9.)); m.shine = .08; m.rough = .3; }
    }`;

// The switch: a grey box, a lever that is on, and a card somebody taped over it.
const SWITCH = `
    const int LAMPS = 2;
    void lamp(int k, out vec3 m, out vec3 u, out vec3 v, out vec3 e) { if (k == 0) { m = vec3(-.85, .62, .5); u = vec3(.05, 0, .05); v = vec3(0, .08, 0); e = vec3(1, .9, .72) * 60.; } else { m = vec3(1.2, -.2, 1.3); u = vec3(.3, 0, -.3); v = vec3(0, .5, 0); u = -u; if (dot(cross(u, v), -m) < 0.) u = -u; e = vec3(.7, .85, 1) * .5; } }
    float pane(int k, float x, float y) { return 1.; } float gobo(vec3 p, vec3 l, int k) { return 1.; } vec3 sky(vec3 d) { return vec3(.01); } vec3 haze(vec3 o, vec3 d, float t) { return vec3(.004); }
    vec3 card(vec3 p) { vec3 q = p - vec3(.0, -.052, .0935); q.xy *= rot(.035); return q; }
    float curl(vec2 q) { return .0008 + .02 * pow(smoothstep(.02, .15, q.x - q.y * .9), 1.6) + .0015 * sin(q.x * 40.); }
    float map(vec3 p) {
      D = 1e9; add(p.z, 1);
      add(box(p - vec3(0, 0, .04), vec3(.115, .165, .04), .012), 2); add(max(box(p - vec3(0, 0, .083), vec3(.108, .158, .008), .006), -.075 + p.z < 0. ? 1. : -1.), 3); 
      add(rod(p, vec3(-.03, .16, .035), vec3(-.03, 1., .035), .0125), 4); add(can(p - vec3(-.03, .178, .035), .02, .012), 5); add(rod(p, vec3(.035, -.16, .035), vec3(.035, -1., .035), .0125), 4); add(can(p - vec3(.035, -.178, .035), .02, .012), 5);
      { vec3 s = p - vec3(-.03, .32, .02); add(max(box(s, vec3(.034, .011, .02), .002), -(length(s.xz - vec2(0, .015)) - .011)), 5); add(drum(s - vec3(.027, 0, .021), .004, .002, .001), 6); }
      add(drum(p - vec3(.0, .096, .095), .036, .008, .004), 5); { vec3 l = p - vec3(0, .096, .108); l.xy *= rot(-.0); add(box(l - vec3(0, .018, 0), vec3(.0095, .044, .008), .005), 7); add(length(l - vec3(0, .064, .004)) - .0125, 7); }
      { vec3 s = vec3(abs(p.xy) - vec2(.095, .145), p.z - .091); add(max(drum(s, .0065, .0025, .001), -box(vec3((p.xy - sign(p.xy) * vec2(.095, .145)) * rot(.6 + sign(p.x)), p.z - .094), vec3(.008, .0009, .002), 0.)), 6); }
      vec3 q = card(p); add(box(vec3(q.xy, q.z - curl(q.xy)), vec3(.098, .056, .0007), .0005) * .7, 8);
      { vec3 t = q - vec3(-.09, .05, .003 ); t.xy *= rot(.75); add(box(t, vec3(.03, .0105, .0007), .0005), 9); t = q - vec3(.088, .052, .0035); t.xy *= rot(-.7); add(box(t, vec3(.028, .0105, .0007), .0005), 9); }
      return D;
    }
    void stuff(vec3 p, vec3 d, inout vec3 n, int id, inout Stuff m) {
      if (id == 1) { float ghost = step(abs(p.x + .33), .055) * step(abs(p.y + .02), .075); float old = fog(p * vec3(4, 2.4, 4)); m.paint = vec3(.5, .52, .46) * (.6 + .6 * old) * (1. - .22 * ghost); float rim = smoothstep(.006, .001, abs(max(abs(p.x + .33) - .055, abs(p.y + .02) - .075))); m.paint *= 1. - .45 * rim; 
        float hole = min(length(p.xy - vec2(-.33, .035)), length(p.xy - vec2(-.33, -.075))); m.paint *= smoothstep(.0035, .0055, hole); float peel = smoothstep(.605, .62, fog(p * 9. + 2.)); m.paint = mix(m.paint, vec3(.62, .58, .5) * (.7 + .4 * cloud(p * 80.)), peel); n = bump(p, n, 26., .5); n = bump(p, n, 150., .12); m.paint *= 1. - .35 * smoothstep(.55, .8, fog(vec2(p.x * 26., p.y * 1.7))); 
        n = normalize(n + .16 * vec3(1, -1, 0) * (smoothstep(.6, .612, fog(p * 9. + 2.)) - peel)); }
      else if (id <= 3) { m.paint = vec3(.36, .39, .38) * (.72 + .45 * fog(p * 14.)); float e = smoothstep(.012, .0, min(abs(abs(p.x) - .108), abs(abs(p.y) - .158))); float chip = smoothstep(.62, .66, fog(p * 45.) + .13 * e); m.paint = mix(m.paint, vec3(.11, .09, .075), chip); n = bump(p, n, 120., .06 + .25 * chip); m.shine = .055 * (1. - chip); m.rough = .22;
        float in_; vec2 q = (p.xy - vec2(-.052, .118)) / vec2(.104, .03); q.y = 1. - q.y; float s = sheet(q, vec4(.25, .25, .25, .0722), in_); if (in_ > .5) m.paint = mix(vec3(.62), m.paint, s); }
      else if (id == 8) { vec3 q = card(p); float in_; vec2 u = q.xy / vec2(.196, .112) + .5; u.y = 1. - u.y; float s = sheet(u, vec4(0, 0, .4375, .25), in_); m.paint = vec3(.8, .74, .6) * s * (.86 + .2 * fog(q * 30.)); n = bump(q, n, 220., .1); }
      else if (id == 9) { m.paint = vec3(.55, .43, .24) * (.7 + .4 * fog(p * 60.)); m.shine = .06; m.rough = .12; n = bump(p, n, 90., .35); }
      else if (id == 7) { m.paint = vec3(.025); m.shine = .05; m.rough = .08; n = bump(p, n, 160., .03); }
      else { m.paint = vec3(.3) * (.5 + .8 * fog(p * 40.)); m.shine = id == 4 ? .1 : .35; m.rough = .24; n = bump(p, n, 90., .12); }
    }`;

// Gerald's desk: a telephone, a mug of tea that is never quite still, a lamp, an empty chair, and a calendar nobody has turned.
const OFFICE = `
    const int LAMPS = 3;
    void lamp(int k, out vec3 m, out vec3 u, out vec3 v, out vec3 e) {
      if (k == 0) { m = vec3(-1.9, 1.95, .7); u = vec3(-.05, 0, -.55); v = vec3(0, .62, 0); e = vec3(.86, .93, 1) * 15.; if (dot(cross(u, v), vec3(1, 0, 0)) < 0.) u = -u; }
      else if (k == 1) { m = vec3(.592, 1.19, -.03); u = vec3(.03, .006, 0); v = vec3(0, 0, .03); e = vec3(1, .72, .4) * 330.; if (cross(u, v).y > 0.) u = -u; }
      else { m = vec3(1.2, 2.3, 2.4); u = vec3(-.6, 0, 0); v = vec3(0, .3, .5); if (dot(cross(u, v), -m) < 0.) u = -u; e = vec3(.8, .86, 1) * .45; }
    }
    float pane(int k, float x, float y) { if (k != 0) return 1.; float s = fract(y * 4.5 + .1); return smoothstep(.0, .06, s) * smoothstep(.62, .56, s) * smoothstep(.0, .02, abs(x)) ; }
    float gobo(vec3 p, vec3 l, int k) { return 1.; } vec3 sky(vec3 d) { return vec3(.01); } vec3 haze(vec3 o, vec3 d, float t) { return vec3(.004); }
    vec3 phoneAt(vec3 p) { p -= vec3(-.12, .775, .06); p.xz *= rot(-.42); return p; }
    vec3 mugAt(vec3 p) { return p - vec3(.215, .775, .17); }
    float phone(vec3 p) {
      float b = box(p - vec3(0, .07, 0), vec3(.16, .11, .14), .0); if (b > .06) { add(b + .02, 10); return D; }
      vec3 q = p; float w = mix(.1, .08, smoothstep(0.02, .1, q.y)); // the body: seen from the side a hill with a slope in front
      float slope = dot(q.yz - vec2(.018, .102), normalize(vec2(.102, .082))), back = dot(q.yz - vec2(.018, -.095), normalize(vec2(.03, -.1))); float side = max(max(slope, back), max(-q.y + .006, q.y - .106)); vec2 e = max(vec2(side, abs(q.x) - w) + .016, 0.); float body = length(e) + min(max(side, abs(q.x) - w) + .016, 0.) - .016; 
      body = melt(body, box(q - vec3(0, .013, 0), vec3(.105, .008, .101), .008), .02); add(body * .85, 10);
      vec3 c = vec3(abs(q.x), q.yz); add(rod(c, vec3(.058, .1, -.045), vec3(.058, .128, -.052), .007), 10); add(rod(c, vec3(.058, .1, .012), vec3(.058, .124, .02), .007), 10); add(box(c - vec3(.058, .106, -.018), vec3(.012, .012, .05), .006), 10);
      vec3 f; { vec2 t = q.yz - vec2(.0645, .0645); vec2 nn = normalize(vec2(.102, .082)), tt = vec2(nn.y, -nn.x); f = vec3(q.x, dot(t, tt), dot(t, nn)); }
      add(drum(f, .049, .006, .002), 11); { float a = atan(f.y, f.x), r = length(f.xy); float g = clamp(floor((a + .25) / .4712 + .5), -1., 8.) * .4712 - .25; vec2 hole = vec2(cos(g), sin(g)) * .035; float wheel = max(drum(f - vec3(0, 0, .011), .0455, .0022, .001), -(length(f.xy - hole) - .0084)); add(wheel, 12); add(drum(f - vec3(0, 0, .012), .019, .004, .0015), 13); add(rod(f, vec3(.036, -.03, .008), vec3(.045, -.036, .017), .0016), 14); }
      vec3 h = q - vec3(0, .143, -.016); h.y += ring * .5; h.xy *= rot(ring * 3.); { float bend = .012 - h.x * h.x * 1.6; vec3 g = h - vec3(0, bend, 0); float mid = length(vec2(length(max(abs(g) - vec3(.075, .0, .0), 0.)), 0.)) - mix(.0135, .0165, smoothstep(.0, .08, abs(h.x))); vec3 u = vec3(abs(h.x) - .092, h.y + .014, h.z); u.xy *= rot(-.28); float cup = can(u - vec3(0, -.008, 0), .0235, .013) - .006; add(melt(mid, cup, .022) * .85, 10); }
      return D;
    }
    float map(vec3 p) {
      D = 1e9; add(p.z + .42, 1); add(p.y, 2); add(p.x + 1.95, 1);
      add(box(p - vec3(.1, .755, .02), vec3(.92, .018, .42), .006), 3); add(box(p - vec3(.72, .37, .0), vec3(.26, .36, .36), .004), 4); add(box(p - vec3(-.78, .37, 0), vec3(.02, .36, .36), .004), 4);
      { vec3 d = p - vec3(.72, .37, .365); d.y = mod(d.y + .36, .24) - .12; add(abs(p.y - .37) < .36 ? box(d, vec3(.235, .108, .008), .004) : 1., 4); add(abs(p.y - .37) < .36 ? box(d - vec3(0, .03, .016), vec3(.04, .006, .008), .004) : 1., 14); }
      vec3 a = phoneAt(p); phone(a);
      { float b = box(p - vec3(-.5, .785, .03), vec3(.33, .012, .09), 0.); if (b > .03) add(b + .01, 10); else {                                                       // the coiled flex
          float x = p.x + .5; vec3 h = vec3(p.z - .03 - .05 * sin(x * 8.) - .02 * sin(x * 19.), p.y - .784, x); float g = atan(h.y, h.x) / (2. * PI); float z = mod(h.z - g * .0062, .0062) - .0031; add(max(length(vec2(length(h.xy) - .0068, z)) - .0021, abs(x) - .32) * .7, 10); } }
      vec3 c = mugAt(p); { float b = can(c - vec3(0, .045, 0), .085, .06); if (b > .03) add(b, 15); else { float r = length(c.xz); float shell = max(abs(r - .0405) - .0016, abs(c.y - .044) - .043) ; add(shell - .0006, 15); add(length(vec2(r - .0405, c.y - .0875)) - .0024, 16); add(can(c - vec3(0, .004, 0), .04, .003), 15); add(max(c.y - .072, r - .0395), 17);
        vec3 h = c - vec3(0, .046, 0); h.xz *= rot(.75); h.x -= .042; vec2 q = vec2(length(h.xy * vec2(1., .82)) - .023, h.z); add(max(length(max(abs(q) - vec2(.001, .004), 0.)) - .0022, -h.x - .002), 15); } }
      { float b = box(p - vec3(.72, 1., -.08), vec3(.28, .36, .16), 0.); if (b > .04) add(b + .01, 18); else {                                                      // the lamp
          add(can(p - vec3(.86, .787, -.14), .085, .010) - .003, 18); add(rod(p, vec3(.86, .79, -.14), vec3(.93, 1.05, -.12), .006), 14); add(rod(p, vec3(.93, 1.05, -.12), vec3(.63, 1.29, -.04), .006), 14); add(length(p - vec3(.93, 1.05, -.12)) - .013, 14);
          vec3 s = p - vec3(.592, 1.215, -.03); s.xy *= rot(-.18); float r = .032 + .07 * smoothstep(.07, -.05, s.y); add(max(abs(length(s.xz) - r) - .0015, abs(s.y) - .055) * .6, 18); add(can(s - vec3(0, .062, 0), .022, .02) - .003, 18); add(length(s - vec3(0, -.005, 0)) - .024, 19); } }
      { vec3 q = p - vec3(.1, .78, .24); q.xz *= rot(.1); add(box(q - vec3(.0, -.003, .0), vec3(.29, .0025, .19), .002), 20); }                                         // blotter
      { vec3 q = p - vec3(-.6, .775, -.12); float k = clamp(floor(q.y / .006), 0., 15.); vec3 s = q; s.y -= k * .006 + .003; s.xz *= rot(.12 * (fract(k * .618) - .5)); add(box(s, vec3(.15, .0026, .11), .0008), 21); }                       // bills
      { vec3 q = p - vec3(.24, 1.52, -.405); add(box(vec3(q.xy, q.z - .012 * smoothstep(-.05, -.2, q.y) * smoothstep(-.1, .13, q.x)), vec3(.135, .19, .002), .001) * .8, 22); add(length(q - vec3(0, .182, .004)) - .005, 14); }
      { vec3 q = p - vec3(-.52, 1.5, -.41); add(box(q, vec3(.17, .06, .008), .003), 4); vec3 h = q; h.x = mod(q.x + .0425, .085) - .0425; if (abs(q.x) < .165) { add(length(h - vec3(0, .02, .012)) - .004, 14); float id = floor((q.x + .0425) / .085); if (id != 1.) { add(ring_(h - vec3(0, .005, .014), .012, .0014), 14); add(box(h - vec3(0, -.035, .013), vec3(.0045, .028, .0012), .001), 14); } } }   // keys, one hook empty
      { vec3 q = p - vec3(.02, 0, .88); float b = box(q - vec3(0, .5, 0), vec3(.32, .55, .32), 0.); if (b > .05) add(b + .02, 7); else { q.xz *= rot(.38); vec3 s = vec3(abs(q.x), q.yz); add(box(q - vec3(0, .45, 0), vec3(.21, .016, .2), .014), 7); add(rod(s, vec3(.18, .44, -.17), vec3(.2, 0, -.2), .014), 7); add(rod(s, vec3(.175, .96, .24), vec3(.18, .44, .17), .014), 7); add(rod(s, vec3(.18, .44, .17), vec3(.2, 0, .2), .014), 7);
        add(box(q - vec3(0, .9, .225 + .3 * q.x * q.x), vec3(.175, .055, .007), .006), 7); add(box(q - vec3(0, .72, .2 + .3 * q.x * q.x), vec3(.175, .022, .006), .005), 7); } }
      return D;
    }
    void stuff(vec3 p, vec3 d, inout vec3 n, int id, inout Stuff m) {
      if (id == 1) { float old = fog(p * vec3(1.5, .8, 1.5) + 2.), low = smoothstep(1.102, 1.098, p.y); m.paint = mix(vec3(.56, .56, .48), vec3(.3, .36, .32), low) * (.64 + .55 * old); m.paint = mix(m.paint, vec3(.08), low * smoothstep(1.082, 1.086, p.y)); n = bump(p, n, 22., .4); m.paint *= 1. - .25 * smoothstep(.55, .8, fog(vec2(p.x * 8., p.y * .8))); 
        vec2 g = abs(p.xy - vec2(.24, 1.52)) - vec2(.15, .22); m.paint *= 1. + .12 * smoothstep(.01, -.01, max(g.x, g.y)); }
      else if (id == 2) { vec2 q = p.xz / .3; float k = mod(floor(q.x) + floor(q.y), 2.); m.paint = mix(vec3(.12, .13, .12), vec3(.3, .29, .26), k) * (.6 + .6 * fog(p * 5.)); m.shine = .05; m.rough = .15; }
      else if (id == 3) { float g = fog(vec3(p.x * 2.2, p.y * 9., p.z * 26.)), f = cloud(vec3(p.x * 9., p.y * 60., p.z * 190.)); m.paint = mix(vec3(.13, .066, .03), vec3(.36, .2, .095), g) * (.72 + .4 * f); float cup = abs(length(p.xz - vec2(.36, .3)) - .041); m.paint *= 1. - .4 * smoothstep(.003, .0008, cup) * smoothstep(.35, .6, cloud(p * 30.)); m.shine = .025; m.rough = .16 + .16 * fog(p * 14.); n = bump(p * vec3(.3, 1, 3), n, 40., .06); }
      else if (id == 4) { m.paint = vec3(.25, .29, .27) * (.7 + .45 * fog(p * 6.)); m.shine = .06; m.rough = .2; }
      else if (id == 7) { m.paint = vec3(.22, .12, .06) * (.55 + .8 * fog(p * vec3(20, 3, 20))); m.shine = .06; m.rough = .2; }
      else if (id == 10) { m.paint = vec3(.012); m.shine = .045; m.rough = .035 + .08 * smoothstep(.5, .75, fog(p * 26.)); m.paint += .02 * smoothstep(.55, .8, fog(p * 50.)) * max(n.y, 0.); n = bump(p, n, 70., .008); }
      else if (id == 11 || id == 13) { vec3 q = phoneAt(p); vec2 t = q.yz - vec2(.0645, .0645), nn = normalize(vec2(.102, .082)); vec2 f = vec2(q.x, dot(t, vec2(nn.y, -nn.x))); float in_; vec2 u = f / .1 + .5; u.y = 1. - u.y; float s = sheet(u, vec4(.5, 0, .25, .25), in_); m.paint = vec3(.74, .7, .6) * (id == 13 ? .9 : s); if (id == 13) { u = f / .036 + .5; u.y = 1. - u.y; m.paint = vec3(.74, .7, .6) * sheet(u, vec4(.75, 0, .125, .125), in_); } m.shine = .04; m.rough = .1; }
      else if (id == 12) { m.paint = vec3(.014); m.shine = .06; m.rough = .05; }
      else if (id == 14) { m.paint = vec3(.4); m.shine = .5; m.rough = .16; }
      else if (id == 15 || id == 16) { m.paint = id == 16 ? vec3(.03, .05, .09) : vec3(.74, .73, .67) * (.86 + .2 * fog(p * 30.)); vec3 c = mugAt(p); if (id == 15) { float chip = smoothstep(.7, .72, fog(p * 75.) + .13 * smoothstep(.012, .0, min(c.y, .088 - c.y)) - .02); m.paint = mix(m.paint, vec3(.03), chip); if (length(c.xz) < .0403 && c.y > .066) m.paint *= mix(vec3(.75, .55, .33), vec3(1), smoothstep(.0725, .08, c.y)); } m.shine = .05; m.rough = .04; }
      else if (id == 17) { vec2 c = mugAt(p).xz; float r = length(c), k = 6.2832 / .0088; m.paint = vec3(.1, .035, .01); m.shine = .035; m.rough = .0; float s = wave * (.62 * sin(k * r) * (1. - .45 * r / .04) + .22 * sin(k * .5 * (c.x + .6 * c.y)) + .16 * sin(k * .62 * (c.x * .5 - c.y))); vec2 g = r > 1e-5 ? c / r : vec2(0); n = normalize(vec3(-g.x * s, 1, -g.y * s)); n = normalize(n - vec3(g.x, 0, g.y) * .5 * smoothstep(.0365, .0395, r)); }
      else if (id == 18) { m.paint = dot(n, d) > 0. ? vec3(.8) : vec3(.06, .1, .085); vec3 s = p - vec3(.592, 1.215, -.03); s.xy *= rot(-.18); float r = .032 + .07 * smoothstep(.07, -.05, s.y); if (abs(s.y) < .056 && length(s.xz) < r && length(p - vec3(.592, 1.2, -.03)) < .14) { m.paint = vec3(.8, .76, .68); m.glow = vec3(1, .72, .4) * 1.4; } m.shine = .07; m.rough = .14; }
      else if (id == 19) { m.paint = vec3(.8); m.glow = vec3(1, .76, .46) * 9.; }
      else if (id == 20) { m.paint = vec3(.2, .27, .23) * (.75 + .4 * fog(p * 20.)); m.paint *= 1. - .3 * smoothstep(.62, .7, fog(p * 16.)); }
      else if (id == 21) { m.paint = vec3(.68, .65, .56) * (.8 + .3 * dice(vec2(floor((p.y - .775) / .006), 3.))); }
      else { vec2 u = (p.xy - vec2(.24, 1.52)) / vec2(.27, .38) + .5; u.y = 1. - u.y; float in_; m.paint = vec3(.78, .74, .64) * sheet(u, vec4(0, .375, .3516, .5), in_); }
    }`;
