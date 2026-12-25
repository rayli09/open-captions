// What every shot is made from: chance, and the bodies a ray can meet.
const TOOLS = `
  uniform float t, frame;
  uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
  float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
  float noise(vec2 p) { vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), u.x), u.y); }
  float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return v; }
  // Clouds as they billow: round heads with creases between them, and smaller ones on top.
  float puffs(vec2 p) { float v = 0., a = .56, sum = 0.; p += .35 * vec2(noise(p * 1.3 + 5.), noise(p * 1.3 + 25.)); for (int i = 0; i < 4; i++) { vec2 g = floor(p), f = p - g; float m = 1.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = vec2(x, y), o = c + .15 + .7 * vec2(hash(g + c), hash(g + c + 171.)) - f; m = min(m, dot(o, o)); } v += a * (1. - m); sum += a; p = mat2(1.7, 1.1, -1.1, 1.7) * p + 7.3; a *= .46; } return v / sum; }
  mat2 turn(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
  // A cone cut off at both ends, from a to b.
  float cone(vec3 p, vec3 a, vec3 b, float ra, float rb) {
    float rba = rb - ra, baba = dot(b - a, b - a), papa = dot(p - a, p - a), paba = dot(p - a, b - a) / baba, x = sqrt(max(papa - paba * paba * baba, 0.));
    float cax = max(0., x - (paba < .5 ? ra : rb)), cay = abs(paba - .5) - .5, k = rba * rba + baba, f = clamp((rba * (x - ra) + paba * baba) / k, 0., 1.);
    float cbx = x - ra - f * rba, cby = paba - f, s = (cbx < 0. && cay < 0.) ? -1. : 1.;
    return s * sqrt(min(cax * cax + cay * cay * baba, cbx * cbx + cby * cby * baba));
  }
  float tube(vec3 p, float y0, float y1, float r0, float r1) { return cone(p, vec3(0, y0, 0), vec3(0, y1, 0), r0, r1); }
  float box(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
`;

// The three things of metal. `kind`: 0 the rocket, 1 the pump wheel on its plans, 2 the block in the dark.
const BODIES = `
  float rocket(vec3 p) {
    vec3 q = vec3(abs(p.x), p.y, abs(p.z)); if (q.z > q.x) q.xz = q.zx;
    float d = tube(p, 0., 4.3, .40, .40);
    d = min(d, tube(p, 4.3, 4.75, .40, .52)); d = min(d, tube(p, 4.75, 6.3, .52, .52)); d = min(d, tube(p, 6.42, 7.9, .46, .46)); d = min(d, tube(p, 6.2, 6.5, .40, .40));
    d = min(d, tube(p, 7.9, 8.15, .46, .60)); d = min(d, tube(p, 8.15, 9.1, .60, .57)); d = min(d, tube(p, 9.1, 9.75, .57, .20)); d = min(d, tube(p, 9.75, 10.7, .07, .045)); d = min(d, tube(p, 10.35, 10.5, .10, .10));
    d = min(d, cone(q, vec3(.86, -.05, 0), vec3(.47, 4.45, 0), .40, .05));                                        // four boosters lean on it
    d = min(d, cone(q, vec3(.86, -.05, 0), vec3(.88, -.42, 0), .15, .27)); d = min(d, tube(p, -.4, 0., .30, .20));  // bells
    vec3 f = q - vec3(1.32, .30, 0); f.y += f.x * .8; d = min(d, box(f, vec3(.26, .32, .018)));                     // fins
    vec3 c = p; c.xz = turn(.6) * c.xz; d = min(d, length(vec2(c.x - .42, c.z)) + max(abs(c.y - 2.2) - 2.1, 0.) - .035); // a pipe
    return d;
  }
  float wheel(vec3 p) {
    float r = length(p.xz), a = atan(p.z, p.x), lie = p.y;
    float d = max(abs(r - 1.55) - .15, abs(lie) - .26); d = min(d, max(abs(r - 1.98) - .30, abs(lie + .16) - .07));
    float n = 6.2831853 / 12., k = mod(a + n * .5, n) - n * .5; vec2 hole = vec2(cos(k), sin(k)) * r - vec2(2.05, 0.); d = max(d, -(length(hole) - .10));
    float b = 6.2831853 / 9., twist = a + .75 * (r - .5); float w = (mod(twist + b * .5, b) - b * .5) * r; d = min(d, max(max(abs(w) * .78 - .045, abs(lie + .03) - .22 + .05 * r), max(r - 1.5, .4 - r)));
    float hub = max(r - .56, abs(lie - .05) - .36); hub = max(hub, -(r - .20)); float h = 6.2831853 / 8., m = mod(a + h * .5, h) - h * .5; hub = max(hub, -(length(vec2(cos(m), sin(m)) * r - vec2(.38, 0.)) - .062));
    d = min(d, hub); vec3 o = p - vec3(2.9, -.05, 1.75); o.xz = turn(.5) * o.xz; d = min(d, max(box(o, vec3(1.5, .5, .62)) - .04, -(length(vec2(mod(o.x + .28, .56) - .28, o.z)) - .19)));
    return d * .8;
  }
  float block(vec3 p) {
    vec2 c = vec2(clamp(floor(p.x + .5), -1., 1.), clamp(floor(p.z + .5), 0., 3.)), o = p.xz - c;
    float d = box(p - vec3(0, -1.5, 1.5), vec3(1.62, 1.48, 2.1)) - .02, r = length(o), bore = r - .39 - .05 * smoothstep(-.07, 0., p.y);
    d = max(d, -bore); vec2 s = vec2(mod(p.x, 1.) - .5, mod(p.z, 1.) - .5); d = max(d, -max(length(s) - .062, -p.y - .5)); if (abs(p.x) < 1.2 && p.z > -.2 && p.z < 3.2) d = min(d, max(length(s) - .11, abs(p.y - .035) - .035));
    return d * .85;
  }
`;

const SHOT = `
  uniform float kind, unit, tilt, roll, lean, still, into, spark; uniform vec2 at_; uniform sampler2D plans, bench;
  ${TOOLS} ${BODIES}
  float body(vec3 p) { return kind < .5 ? rocket(p) : kind < 1.5 ? wheel(p) : block(p); }
  vec3 slope(vec3 p, float e) { vec2 k = vec2(1, -1); return normalize(k.xyy * body(p + k.xyy * e) + k.yyx * body(p + k.yyx * e) + k.yxy * body(p + k.yxy * e) + k.xxx * body(p + k.xxx * e)); }
  float shade(vec3 p, vec3 l, float far) { float s = 1., d = .05; for (int i = 0; i < 26; i++) { float h = body(p + l * d); s = min(s, 14. * h / d); if (s < .01 || d > far) break; d += clamp(h, .03, .4); } return clamp(s, 0., 1.); }

  // The rocket climbs along (cos lean, sin lean). Its point 0, the foot, stands at at_; one unit is its length / 10.
  float seam(float x, float wide) { return smoothstep(wide, wide * .25, abs(x)); }
  vec2 climb(vec2 p, float unit, float lean, float tilt, float roll, vec2 foot, float flame) {
    vec3 ay = vec3(cos(tilt) * cos(lean), cos(tilt) * sin(lean), sin(tilt)), ax = vec3(sin(lean), -cos(lean), 0.), az = cross(ax, ay); mat3 M = mat3(ax, ay, az);
    vec2 o = (p - foot) / unit; vec3 rd = normalize(vec3(o / 40., 1.)), ro = vec3(0, 0, -40.); vec3 q = ro * M, v = rd * M; q.xz = turn(roll) * q.xz; v.xz = turn(roll) * v.xz;
    float s = dot(o, vec2(cos(lean), sin(lean))) / cos(tilt), side = dot(o, vec2(sin(lean), -cos(lean))); if (s < -1.6 || s > 12. || abs(side) > 2.) return vec2(0);
    float d = 36., h = 1.; for (int i = 0; i < 90; i++) { h = body(q + v * d); if (h < .0015 * d * .03 || d > 60.) break; d += h * .95; } if (d > 60. || h > .02) return vec2(0);
    vec3 x = q + v * d, n = slope(x, .004), l = vec3(-.62, .66, -.42) * M; l.xz = turn(roll) * l.xz; l = normalize(l);
    // Where on the skin: round and along, on the core or on one of the boosters, each with its own seams and dirt.
    vec3 k = vec3(abs(x.x), x.y, abs(x.z)); float who = x.x > 0. ? 1. : 2.; if (k.z > k.x) { k.xz = k.zx; who = x.z > 0. ? 3. : 4.; } vec3 way = normalize(vec3(-.39, 4.5, 0.)), rel = k - vec3(.86, -.05, 0.); float up = dot(rel, way), off = length(rel - way * up), y = x.y, r = length(x.xz);
    bool strap = off < .40 - up * .0778 + .02 && y > -.05 && y < 4.5 && r > .42; float a = strap ? atan(k.z, rel.x + up * .0863) + who * 2.1 : atan(x.z, x.x), wide = strap ? max(off, .05) : r; float id = strap ? who : 0.; vec2 skin = vec2(a * wide, y);
    // Black fields, brushed on and worn; a number.
    float ink = 0.; if (!strap && r < .56 && y > 4.8 && y < 6.25) ink = smoothstep(-.02, .02, sin(a * 2.) * (y > 5.5 ? 1. : -1.)); if (!strap && y > 6.45 && y < 6.8) ink = 1.; if (!strap && y > 7.35 && y < 7.85) ink = smoothstep(-.02, .02, sin(a * 2.)); if (strap && y > 2.15 && y < 2.75) ink = 1.; if (y > 9.75) ink = 1.; if (r > 1.27 && y < .9 && y > -.04) ink = step(0., sin(who * 3.3));
    if (!strap && y > 6.86 && y < 7.28) { float w = (mod(a + .4, 1.5707963) - .7853982) * r; ink = max(ink, smoothstep(.012, .004, abs(abs(w) - .075) - .024) * step(6.91, y) * step(y, 7.23)); }
    float wear = fbm(skin * vec2(16., 11.) + id * 9.), brush = fbm(skin * vec2(9., 6.) + 3.); ink *= smoothstep(.20, .36, wear + .10); float paint = mix(.80, .10 + .06 * brush, ink);
    // Sheets of metal, no two of one white, with seams that are nearly closed and rivets along them.
    vec2 sheet = vec2(strap ? .42 : .52, strap ? .61 : .47), cell = floor(vec2(skin.x / sheet.x + .37 * floor(y / sheet.y), y / sheet.y)), in_ = (fract(vec2(skin.x / sheet.x + .37 * floor(y / sheet.y), y / sheet.y)) - .5) * sheet; paint *= .90 + .16 * hash(cell + id * 31.);
    float shut = .35 + .65 * noise(skin * 5. + id); paint *= 1. - .30 * shut * max(seam(sheet.x * .5 - abs(in_.x), .010), seam(sheet.y * .5 - abs(in_.y), .012)); vec2 riv = vec2(mod(in_.x, .045) - .0225, sheet.y * .5 - abs(in_.y) - .030); paint *= 1. - .22 * smoothstep(.011, .004, length(riv));
    float box_ = max(abs(in_.x) - .07, abs(in_.y + .04) - .05); if (hash(cell + 7. + id) > .72) paint *= 1. - .34 * seam(box_, .009) - .10 * step(box_, 0.);
    // Ribs where the stages meet and hoops at the foot; both catch the light.
    float ribs = strap ? 0. : max(max(step(4.32, y) * step(y, 4.74), step(6.26, y) * step(y, 6.46)), step(7.92, y) * step(y, 8.13)); vec3 round_ = normalize(vec3(-x.z, 0., x.x)); n = normalize(n + round_ * ribs * .55 * sin(a * 58.)); paint *= 1. - .25 * ribs * (.5 + .5 * sin(a * 58. + 1.6));
    float hoop = strap ? step(.28, y) * step(y, 1.55) : step(.3, y) * step(y, 1.2); float turnd = mod(y, .158) - .079; n = normalize(n + vec3(0, 1, 0) * hoop * .8 * seam(turnd, .030) * sign(turnd)); paint *= 1. - .38 * hoop * seam(turnd - .012, .016);
    n = normalize(n + .10 * (vec3(fbm(skin * 6. + id), fbm(skin * 6. + 20.), fbm(skin * 6. + 40.)) - .5));
    // Dirt runs along it: streaks from every ring, soot from below; and frost where the cold tank is.
    paint *= .84 + .26 * fbm(vec2(a * 3. + id * 5., y * .7)); paint *= 1. - .20 * smoothstep(.56, .80, noise(vec2(a * 13. + id * 5., y * .5 + 7.))) * noise(vec2(a * 3., y * 1.7 + id)); float cold = strap ? 0. : smoothstep(.9, 1.5, y) * smoothstep(4.2, 3.6, y); paint = mix(paint, .88, cold * .75 * smoothstep(.40, .62, fbm(skin * vec2(5., 2.4) + 13.)));
    paint *= mix(1., .42, smoothstep(1.7, -.1, y) * smoothstep(.28, .70, fbm(vec2(a * 6. + id, y * 1.6) + 9.))); if (y < -.04) paint = .16 + .14 * smoothstep(.02, .0, abs(y + .40)) + .06 * sin(y * 90.);
    float sun = max(dot(n, l), 0.) * shade(x + n * .01, l, 5.), fire = flame * max(-n.y * .7 + .5, 0.) / (1. + .55 * max(y + .4, 0.) * max(y + .4, 0.)), edge = pow(1. - abs(dot(n, v)), 3.), hollow = clamp(body(x + n * .16) / .16, 0., 1.) * .6 + clamp(body(x + n * .45) / .45, 0., 1.) * .4;
    return vec2(paint * (.115 * hollow + 1.18 * sun + 1.5 * fire * hollow) + .10 * edge * (.3 + sun) * hollow + .28 * (1. - ink * .5) * pow(max(dot(reflect(v, n), l), 0.), 14.) * sun, 1.);
  }

  // Sky, vapour, fire. Film sees the fire as nothing but white.
  float launch(vec2 p) {
    vec2 ahead = vec2(cos(lean), sin(lean)), o = (p - at_) / unit; float s = dot(o, ahead) / cos(tilt), q = dot(o, vec2(sin(lean), -cos(lean))), far = -s;
    float sky = .085 + .055 * smoothstep(1.6, -1.2, p.x) + .02 * p.y; sky *= .86 + .28 * fbm(p * 1.3 + 5.);
    // Air is squeezed to mist where it runs round the widest places: a bell with a bright lip in front, open behind.
    float out_ = abs(q), lip = 4.3 - .16 * out_ * out_ + 1.3 * (fbm(vec2(q * .9, t * 1.2)) - .5), back = lip - s, thread = .5 + .55 * (noise(vec2(s * .22 + t * 1.2, q * 1.1 + 7.)) - .5) + .30 * (noise(vec2(s * .6 + t * 2., q * 2.3 + 2.)) - .5);
    sky += (q < 0. ? .34 : .24) * smoothstep(-.7, 1.1, back) * exp(-max(back, 0.) * .30) * smoothstep(.1, 1.2, out_) * smoothstep(5.6, 1.4, out_ + .25 * max(back, 0.)) * (.25 + 1.2 * thread);
    vec2 b = climb(p, unit, lean, tilt, roll, at_, 1.); float c = mix(sky, b.x, b.y);
    // Mist and smoke torn off along the hull, more of it on the side the wind comes from.
    vec2 w = vec2(s * .62 + t * 4., q * 1.35); float torn = smoothstep(.38, 1., puffs(w * .9)), hull = smoothstep(3.3, -.6, s) * smoothstep(-3.2 - .4 * far, -.7, q) * smoothstep(.45, -.7, q); c = mix(c, .50 + .45 * torn, clamp(hull * smoothstep(.25, .80, torn), 0., .85));
    // What burns lights the air in front of the hull as well: it pales towards its foot.
    c = mix(c, .90, .50 * smoothstep(1.7, -.7, s) * smoothstep(1.9, .3, abs(q)) * (.3 + 1. * noise(vec2(s * .9 + t * 3., q * 1.3))));
    if (s < 1.2) {
      float wide = 1.02 + .19 * max(far, 0.), much = .42 + .13 * max(far, 0.), n = smoothstep(.40, 1., puffs(vec2(s * .62 + t * 3.2, q * .80 + 4.))), d = abs(q) - wide - (n - .45) * 1.25 * much, thin = .17 + .30 * pow(noise(vec2(s * 1.1 + t * 3., q)), 2.);
      float fire = smoothstep(thin, -thin, d) * smoothstep(-.10, -.85, s + .5 * (n - .5)), lump = smoothstep(.35, 1., puffs(vec2(s * .85 + t * 3.6, q * 1.05 + 9.))), smoke = smoothstep(1.15 + .1 * far, -.05, d + .7 * (.5 - lump)) * smoothstep(.9, -1.6, s) * (.20 + .62 * lump);
      c = mix(c, .34 + .42 * lump, clamp(smoke, 0., .85)); c = mix(c, 2.4, fire); c += .20 * exp(-max(d, 0.) * 2.2) * smoothstep(1., -.8, s);
    }
    return c;
  }

  // The planet: night on the upper left, a thin bright day along its edge.
  const vec2 MID = vec2(-2.103, 3.385); const float ROUND = 4.523;
  float inside(vec2 p) { return ROUND - length(p - MID); }
  float world(vec2 p) {
    float d = inside(p); vec2 o = p - MID; float along = atan(o.x, -o.y) * ROUND + t * .012;
    float rough = fbm(vec2(along * 1.1, d * 9.)), c = .004 + (d < 0. ? 1.02 * exp(-pow(-d / .052, 1.25)) + .018 * exp(d / .16) : 0.);
    if (d >= 0.) {
      float edge = .135 + .010 * (noise(vec2(along * .7, 3.)) - .5), day = smoothstep(edge + .012, edge - .035, d), haze = .20 * exp(-max(d - edge, 0.) / .20) * (.75 + .5 * rough); c = mix(haze + .010, 1.02 - .10 * smoothstep(.02, .13, d), day);
      // Ridges of cloud, seen flat: thin, dark, sharp on the side of the sun and gone on the other.
      float deep = smoothstep(edge + .01, edge + .5, d), lift = d * mix(26., 58., deep) + 6. * fbm(vec2(along * .55, d * 2.)) + 1.4 * fbm(vec2(along * 2.6, d * 9.)), row = floor(lift), in_ = fract(lift), much = smoothstep(.55, .85, noise(vec2(along * .9 + row * 7.7, row * 3.1))) * step(edge + .02, d);
      c *= 1. - .62 * much * smoothstep(0., .10, in_) * smoothstep(.75, .12, in_); c += .030 * much * smoothstep(.10, .0, in_); c *= mix(1., .45 + .9 * fbm(vec2(along * 2.2, d * 30.)), .55 * deep);
    }
    // Two threads of exhaust, still in the sun, and the rocket at their end: the same one, a hundred times further away.
    vec2 ahead = vec2(cos(lean), sin(lean)), q = p - at_; float s = -dot(q, ahead), side = dot(q, vec2(sin(lean), -cos(lean)));
    if (s > 0.) for (float i = -1.; i < 2.; i += 2.) { float w = .0022 + .0040 * s, off = side - i * .034 * s - .004 * s * (noise(vec2(s * 7. + i * 9., 2.)) - .5); c = mix(c, .95, .92 * exp(-off * off / (w * w)) * smoothstep(.0, .05, s) * exp(-s * .22)); c += .07 * exp(-abs(off) / (.02 + .03 * s)) * smoothstep(0., .22, s); }
    vec2 b = climb(p, unit, lean, tilt, roll, at_, 0.); return mix(c, b.x * .35, b.y);
  }

  vec2 onPlans(vec2 p) {
    // One pump wheel, black against the sheet it was drawn on.
    vec2 q = turn(-.38) * (p - vec2(.02, -.34)) / unit; vec3 f = normalize(vec3(.16, -.66, .70)), r = normalize(cross(vec3(0, 1, 0), f)), u = cross(f, r), ro = r * q.x + u * q.y - f * 9., rd = normalize(f + (r * q.x + u * q.y) * .035);
    ro.y += .0; float d = 4., h = 1.; for (int i = 0; i < 100; i++) { h = body(ro + rd * d); if (h < .001 || d > 16.) break; d += h; }
    float floor_ = (-.62 - ro.y) / rd.y; vec3 l = normalize(vec3(.75, .52, .42));
    // Cast metal: a broad sheen, pores, oil in the corners, and the lathe only faintly. The lens is on the hub.
    if (h < .01 && d < floor_) {
      vec3 x = ro + rd * d, n = slope(x, .006); n = normalize(n + .22 * (vec3(fbm(x.xz * 7. + x.y * 5.), fbm(x.xz * 7. + 20.), fbm(x.xz * 7. + 40. + x.y * 5.)) - .47) + .05 * (vec3(noise(x.xz * 46.), noise(x.xz * 46. + 9.), noise(x.zy * 46.)) - .5));
      float hollow = clamp(body(x + n * .10) / .10, 0., 1.) * clamp(body(x + n * .35) / .35 + .25, 0., 1.), s = max(dot(n, l), 0.) * shade(x + n * .01, l, 3.), shine = max(dot(reflect(rd, n), l), 0.), worn = fbm(x.xz * 3.1 + 5.), rim = pow(1. - abs(dot(n, rd)), 3.);
      float c = .006 + hollow * (.030 + s * .085 * (.4 + 1.2 * worn) + pow(shine, 5.) * .20 * (.4 + worn) * smoothstep(0., .1, s) + pow(shine, 40.) * 1.1 * smoothstep(0., .1, s) + rim * .13 * max(n.x + .4, 0.) + .06 * pow(max(n.y, 0.), 3.) * worn);
      return vec2(c * (1. - .45 * smoothstep(.62, .80, fbm(x.xz * 2.2 + 30.))), clamp(abs(d - 8.6) - .35, 0., 4.) * 3.2);
    }
    vec3 x = ro + rd * floor_; vec2 on = turn(.55) * vec2(x.x, -x.z) * .118 + vec2(.47, .50); float ink = texture(plans, clamp(on, 0., 1.)).r, fold = min(abs(fract(on.x * 4. + .02) - .5), abs(fract(on.y * 4. + .31) - .5)), paper = .74 * (.84 + .22 * fbm(x.xz * 1.1) + .10 * (noise(x.xz * 38.) - .5)) * (1. - .16 * smoothstep(.45, .75, fbm(x.xz * .6 + 4.))) * (1. - .22 * smoothstep(.012, .0, fold)) * (1. - .30 * smoothstep(.60, .70, fbm(x.xz * .9 + 50.)) * smoothstep(.80, .70, fbm(x.xz * .9 + 50.)));
    float s = shade(x + vec3(0, .02, 0), l, 3.); return vec2(paper * mix(.05 + .30 * noise(x.xz * 9.), 1., pow(ink, 1.5)) * mix(.07, 1., s), clamp(abs(floor_ - 8.6) - .35, 0., 5.) * 3.2);
  }

  vec2 inDark(vec2 p) {
    vec2 q = turn(.16) * (p - vec2(-.05, -.74)) / unit; vec3 f = normalize(vec3(-.24, -.40, .86)), r = normalize(cross(vec3(0, 1, 0), f)), u = cross(f, r), ro = r * q.x + u * q.y - f * 8. + vec3(0, 0, .7), rd = normalize(f + (r * q.x + u * q.y) * .06);
    float d = 3., h = 1.; for (int i = 0; i < 110; i++) { h = body(ro + rd * d); if (h < .001 || d > 18.) break; d += h; }
    float c = .004, lens = 0.; if (h < .01) {
      vec3 x = ro + rd * d, n = slope(x, .004), l = normalize(vec3(.30, .50, .82)); float grit = fbm(x.xz * 9.), worn = .35 + 1.1 * fbm(x.xz * 2.3 + 3.); n = normalize(n + .16 * (vec3(grit, fbm(x.xz * 9. + 20.), fbm(x.zy * 9. + 40.)) - .47)); vec3 m = reflect(rd, n);
      float look = max(dot(m, l), 0.), side = max(dot(m, normalize(vec3(.9, .25, .1))), 0.), rim = pow(1. - abs(dot(n, rd)), 3.), hollow = clamp(body(x + n * .12) / .12, 0., 1.);
      c = .005 + hollow * (.075 * pow(look, 3.) * worn + 1.5 * pow(look, 30.) * worn + .7 * pow(side, 12.) * worn + .05 * rim * worn + .045 * max(n.y, 0.) * worn * smoothstep(3.6, .3, abs(x.z - 1.2))); c *= smoothstep(-1.7, -.1, x.y) * (1. - .6 * smoothstep(.55, .75, fbm(x.xz * 1.7 + 11.))); lens = clamp(abs(d - 7.7) - .45, 0., 4.) * 4.;
    }
    // Drops of oil and filings in the air, most of them out of focus: small discs, a few of them drawn out by their speed.
    for (float i = 0.; i < 30.; i++) { vec2 o = p - vec2(mix(-1.7, 1.75, hash(vec2(i, 1.))), mix(-.75, .85, pow(hash(vec2(i, 2.)), 1.5))) - vec2(.5 * (hash(vec2(i, 5.)) - .3), .35 * (hash(vec2(i, 6.)) - .5)) * spark; float big = hash(vec2(i, 3.)); o = turn(6.3 * hash(vec2(i, 7.))) * o; if (big > .86) o.x -= clamp(o.x, -.045, .045); float w = mix(.0022, .0085, big * big); c += (.10 + .75 * pow(hash(vec2(i, 4.)), 4.)) * smoothstep(w, w * .55, length(o)) * mix(1., .35, big); }
    return vec2(c, lens);
  }

  // A fuse, and what it is about to reach.
  float fuse(vec2 p) {
    float x = p.x + 1.8, line = -.70 + .055 * x * x * x * .28 + .012 * sin(x * 9.); vec2 tip = vec2(-.62 + spark * 1.1, -.36 + spark * .52), q = turn(-.62) * (p - tip); float c = .006;
    float way = clamp((p.x + 1.8) / (tip.x + 1.8), 0., 1.), y = mix(-.68, tip.y - .06, way * way * way); if (p.x < tip.x - .04) { float d = p.y - y; c += (.18 + .55 * way) * exp(-d * d / (7e-5 * (.5 + way))) * (.55 + .8 * noise(vec2(p.x * 60., 3.))); }
    vec2 e = q / vec2(.23, .115 + spark * .1); e.y /= max(.12, 1. - .55 * e.x); float r = length(e), n = .25 + .55 * fbm(q * vec2(10., 13.) - vec2(t * 7., 2.)) + .10 * noise(q * 31.); c += smoothstep(1.05, .55, r + (n - .5) * .5) * (.12 + 1.5 * smoothstep(.40, .72, n)); c += .05 * exp(-r * 1.3); return c;
  }

  void main() {
    vec2 p = vec2((at.x * 2. - 1.) * 1.7777778, 1. - 2. * at.y), two; float c, lens = 0.;     // lens: how far out of focus, in pixels
    if (still < .5) c = fuse(p);
    else if (still < 1.5) { c = into < 1. ? launch(p) : 0.; if (into > 0.) {
        // The lower edge of the fire is already the edge of the planet: outside it goes dark first, inside it the rocket is lost last.
        float d = inside(p), band = smoothstep(-.03, .02, d) * smoothstep(.55 - .3 * into, .22 - .1 * into, d), dark = smoothstep(0., .45, into); c = c * mix(1., band, dark) * (1. - smoothstep(.45, 1., into)); c = max(c, 0.); } }
    else if (still < 2.5) c = world(p);
    else if (still < 3.5) { vec2 u = (at - .5) / unit + .5 + at_; vec4 b = texture(bench, u); c = .92 * b.r * b.r; }
    else if (still < 4.5) { two = onPlans(p); c = two.x; lens = two.y; }
    else { two = inDark(p); c = two.x; lens = two.y; }
    colour = vec4(sqrt(clamp(c, 0., 2.5) / 2.5), clamp(lens / 24., 0., 1.), 0, 1);
  }`;

// Lens, film and printer, the same for every shot: this is what makes one film of them.
const CAMERA = `
  const float GRAIN = .052;
  uniform sampler2D shot, next, word, plans; uniform float mixed_, soft, crush, negative, ghost, bright, words; uniform vec2 weave;
  ${TOOLS}
  float light(sampler2D s, vec2 u) { float x = texture(s, clamp(u, .001, .999)).r; return x * x * 2.5; }
  float both(vec2 u) { float a = light(shot, u); return mixed_ > 0. ? max(a, light(next, u) * mixed_) : a; }
  void main() {
    vec2 px = vec2(1. / 1920., 1. / 1080.), u = at + weave * px; float c = 0., glow = 0.;
    // The lens: always a little soft, and softer where the picture says so. The same rays for every point, or they would add a grain of their own.
    float blur = max(soft, 2.3) + (mixed_ > 0. ? 0. : texture(shot, u).g * 24.), sum = 0.;
    for (float i = 0.; i < 56.; i++) { float r = sqrt((i + .5) / 56.), a = i * 2.39996, w = blur < 4. ? exp(-1.6 * r * r) : 1.; c += w * both(u + vec2(cos(a), sin(a)) * r * blur * px); sum += w; } c /= sum;
    // Halation: light goes through the film, comes back from behind it and spreads.
    float swing = 6.28 * noise(at * vec2(1920, 1080) * .31); for (float i = 0.; i < 44.; i++) { float r = (i + .5) / 44., a = i * 2.39996 + swing; glow += max(both(u + vec2(cos(a), sin(a)) * r * r * 260. * px) - .45, 0.) * (1. - .8 * r); } c += glow / 44. * .40;
    // Other pictures of the same reel shine through.
    if (ghost > 0.) { float g = 0., k = 0.; for (float i = 0.; i < 14.; i++) { float a = i * 2.39996; vec2 o = vec2(cos(a), sin(a)) * sqrt((i + .5) / 14.) * 5. * px; g += 1. - texture(plans, (u + o) * vec2(1.15, .85) + vec2(-.25 + .16 * t, .10)).r; k += 1. - texture(plans, (u.yx + o) * vec2(.5, .8) + vec2(.55, -.12 * t + .62)).r; } c += ghost * (.20 * g + .22 * k * smoothstep(.35, .7, noise(u * vec2(5., 3.) + floor(t * 10.)))) / 14.; }
    if (crush > 0.) c = mix(c, 1.5 * smoothstep(.26, .42, c), crush);
    if (words > 0.) { float w = 0.; for (float i = 0.; i < 12.; i++) { float a = i * 2.39996; w += texture(word, u + vec2(cos(a), sin(a)) * sqrt((i + .5) / 12.) * words * px).a; } c = mix(c, .97, w / 12.); }
    c *= bright; c *= 1. - .30 * dot(at - .5, at - .5) * 1.7;
    c = 1. - exp(-c * 1.75); c = pow(c, .60); c = smoothstep(-.02, 1.03, c); if (negative > .5) c = 1. - c * .97;
    // Grain. Its size and strength were measured on the reference: clumps about 4 pixels across, none in the deepest black or in burnt white, most in between.
    vec2 g = at * vec2(1920, 1080) + vec2(hash(vec2(frame, 1.)), hash(vec2(frame, 2.))) * 900.; float grain = 0.; for (float i = 0.; i < 5.; i++) grain += noise(turn(.7 + i * 1.13) * g / (3.5 + .42 * i) + i * 57.) - .5; grain += .5 * (noise(turn(.3) * g / 12. + 400.) - .5);
    c += GRAIN * grain * 4. * c * (1. - c) * smoothstep(-.01, .05, c) * smoothstep(1., .82, c) * (1. + .8 * smoothstep(.25, .05, c));
    for (float i = 0.; i < 5.; i++) { vec2 o = (at - vec2(hash(vec2(i, frame)), hash(vec2(i + 9., frame)))) * vec2(1920, 1080); o = turn(6.3 * hash(vec2(i + 20., frame))) * o; o.y += .02 * o.x * o.x * (hash(vec2(i, frame + 7.)) - .5); float on = step(.62, hash(vec2(i + 30., frame))); c += on * .35 * smoothstep(1.8, .4, length(o * vec2(.12 + .8 * hash(vec2(i + 50., frame)), 1.))); }
    float x = 1920. * (.72 + .01 * noise(vec2(t * 3., 1.))) ; c += .035 * smoothstep(1.2, .2, abs(at.x * 1920. - x)) * step(.4, noise(vec2(at.y * 9., frame)));
    colour = vec4(vec3(mix(.034, .952, clamp(c, 0., 1.))), 1);
  }`;
