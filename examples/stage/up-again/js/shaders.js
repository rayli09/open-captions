// What every shot is made from: chance, and the bodies a ray can meet.
const TOOLS = `
  uniform float t, frame;
  uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
  float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
  float noise(vec2 p) { vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), u.x), u.y); }
  float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return v; }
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
  vec2 climb(vec2 p, float unit, float lean, float tilt, float roll, vec2 foot, float flame) {
    vec3 ay = vec3(cos(tilt) * cos(lean), cos(tilt) * sin(lean), sin(tilt)), ax = vec3(sin(lean), -cos(lean), 0.), az = cross(ax, ay); mat3 M = mat3(ax, ay, az);
    vec2 o = (p - foot) / unit; vec3 rd = normalize(vec3(o / 40., 1.)), ro = vec3(0, 0, -40.); vec3 q = ro * M, v = rd * M; q.xz = turn(roll) * q.xz; v.xz = turn(roll) * v.xz;
    float s = dot(o, vec2(cos(lean), sin(lean))) / cos(tilt), side = dot(o, vec2(sin(lean), -cos(lean))); if (s < -1.6 || s > 12. || abs(side) > 2.) return vec2(0);
    float d = 36., h = 1.; for (int i = 0; i < 90; i++) { h = body(q + v * d); if (h < .0015 * d * .03 || d > 60.) break; d += h * .95; } if (d > 60. || h > .02) return vec2(0);
    vec3 n3 = q + v * d, n = slope(n3, .004), l = vec3(-.62, .66, -.42) * M; l.xz = turn(roll) * l.xz; l = normalize(l);
    float a = atan(n3.z, n3.x), y = n3.y, r = length(n3.xz);
    // Paint: white, with the black fields by which a roll is seen from the ground; seams, streaks and soot.
    float ink = 0.; if (r < .56 && y > 4.8 && y < 6.25) ink = step(0., sin(a * 2.) * (y > 5.5 ? 1. : -1.)); if (y > 6.45 && y < 6.8) ink = 1.; if (y > 7.3 && y < 7.85) ink = step(0., sin(a * 2.)); if (r > .5 && y < 4.4 && y > 2.1 && y < 2.75) ink = 1.; if (y > 9.75) ink = 1.; if (r > .62 && y < .85 && y > -.04) ink = step(0., sin(a * 4. + .8));
    float paint = mix(.80, .045, ink); paint *= 1. - .5 * smoothstep(.030, .012, abs(mod(y + .22, .74) - .37)) * step(0., y); paint *= .78 + .36 * fbm(vec2(a * 7., y * .8)); paint *= 1. - .16 * step(.86, hash(vec2(a * 9., y * 6.))); paint *= mix(1., .55, smoothstep(1.4, -.1, y) * fbm(vec2(a * 5., y * 2.) + 9.) * 1.6); if (y < -.04) paint = .10;
    float sun = max(dot(n, l), 0.) * shade(n3 + n * .01, l, 5.), fire = flame * max(-n.y * .7 + .5, 0.) / (1. + .55 * max(y + .4, 0.) * max(y + .4, 0.)), edge = pow(1. - abs(dot(n, v)), 3.);
    return vec2(paint * (.055 + 1.25 * sun + 1.5 * fire) + .16 * edge * (.3 + sun) + .5 * pow(max(dot(reflect(v, n), l), 0.), 30.) * sun, 1.);
  }

  // Sky, vapour, fire. Film sees the fire as nothing but white.
  float launch(vec2 p) {
    vec2 ahead = vec2(cos(lean), sin(lean)), o = (p - at_) / unit; float s = dot(o, ahead) / cos(tilt), q = dot(o, vec2(sin(lean), -cos(lean))), far = -s;
    float sky = .085 + .055 * smoothstep(1.6, -1.2, p.x) + .02 * p.y; sky *= .86 + .28 * fbm(p * 1.3 + 5.);
    // Air is squeezed to mist where it runs round the widest places: a bell with a bright lip in front, open behind.
    float out_ = abs(q), lip = 4.3 - .16 * out_ * out_ + 1.3 * (fbm(vec2(q * .9, t * 1.2)) - .5), back = lip - s, thread = fbm(vec2(s * .35 + t * 1.6, q * 2.6 + 7.));
    sky += (q < 0. ? .34 : .24) * smoothstep(-.55, .9, back) * exp(-max(back, 0.) * .30) * smoothstep(.1, 1.2, out_) * smoothstep(5.6, 1.4, out_ + .25 * max(back, 0.)) * (.35 + 1.1 * thread);
    vec2 b = climb(p, unit, lean, tilt, roll, at_, 1.); float c = mix(sky, b.x, b.y);
    // Mist and smoke torn off along the hull, more of it on the side the wind comes from.
    vec2 w = vec2(s * .75 + t * 4., q * 1.9); float torn = fbm(w + 2.5 * fbm(w * .6 + 3.)), hull = smoothstep(3.6, -.6, s) * smoothstep(-3.2 - .4 * far, -.7, q) * smoothstep(.55, -.5, q); c = mix(c, .74, clamp(hull * smoothstep(.44, .74, torn) * 1.15, 0., .92));
    if (s < 1.2) {
      float wide = 1.02 + .19 * max(far, 0.), much = .42 + .13 * max(far, 0.), n = fbm(vec2(s * .8 + t * 4.5, q * 1.15 + 4.)), d = abs(q) - wide + (n - .5) * 2.6 * much;
      float fire = smoothstep(.30, -.30, d) * smoothstep(-.10, -.85, s + .5 * (n - .5)), smoke = smoothstep(1.5 + .1 * far, -.2, d) * smoothstep(.9, -1.6, s) * (.25 + .9 * fbm(vec2(s * 1.3 + t * 5., q * 2. + 9.)));
      c = mix(c, .62, clamp(smoke, 0., .85)); c = mix(c, 2.4, fire); c += .55 * exp(-max(d, 0.) * 1.5) * smoothstep(1., -.8, s);
    }
    return c;
  }

  // The planet: night on the upper left, a thin bright day along its edge.
  const vec2 MID = vec2(-2.103, 3.385); const float ROUND = 4.523;
  float inside(vec2 p) { return ROUND - length(p - MID); }
  float world(vec2 p) {
    float d = inside(p); vec2 o = p - MID; float along = atan(o.x, -o.y) * ROUND + t * .012;
    float rough = fbm(vec2(along * 1.1, d * 22.)), streak = fbm(vec2(along * 1.7 + 3., d * 60. + 2. * rough));
    float c = .010 + (d < 0. ? 1.05 * exp(d / .030) + .05 * exp(d / .11) : 0.);
    if (d >= 0.) { float day = exp(-pow(max(d - .085, 0.) / .075, 1.25)), dusk = exp(-d / .30); c += 1.05 * day * (1. - .10 * rough) + .20 * dusk * (.35 + 1.1 * rough); c *= 1. - .60 * smoothstep(.55, .70, streak) * smoothstep(.12, .35, d); c *= mix(1., .55 + .9 * streak, smoothstep(.1, .4, d)); }
    // Two threads of exhaust, still in the sun, and the rocket at their end: the same one, a hundred times further away.
    vec2 ahead = vec2(cos(lean), sin(lean)), q = p - at_; float s = -dot(q, ahead), side = dot(q, vec2(sin(lean), -cos(lean)));
    if (s > 0.) for (float i = -1.; i < 2.; i += 2.) { float w = .0022 + .0040 * s, off = side - i * .034 * s - .004 * s * (noise(vec2(s * 7. + i * 9., 2.)) - .5); c = mix(c, .95, .92 * exp(-off * off / (w * w)) * smoothstep(.0, .05, s) * exp(-s * .22)); c += .07 * exp(-abs(off) / (.02 + .03 * s)); }
    vec2 b = climb(p, unit, lean, tilt, roll, at_, 0.); return mix(c, b.x * .35, b.y);
  }

  float onPlans(vec2 p) {
    // One pump wheel, black against the sheet it was drawn on.
    vec2 q = turn(-.38) * (p - vec2(.02, -.34)) / unit; vec3 f = normalize(vec3(.16, -.66, .70)), r = normalize(cross(vec3(0, 1, 0), f)), u = cross(f, r), ro = r * q.x + u * q.y - f * 9., rd = normalize(f + (r * q.x + u * q.y) * .035);
    ro.y += .0; float d = 4., h = 1.; for (int i = 0; i < 100; i++) { h = body(ro + rd * d); if (h < .001 || d > 16.) break; d += h; }
    float floor_ = (-.62 - ro.y) / rd.y; vec3 l = normalize(vec3(.75, .52, .42));
    if (h < .01 && d < floor_) { vec3 x = ro + rd * d, n = slope(x, .003); float s = max(dot(n, l), 0.) * shade(x + n * .01, l, 3.), mill = .5 + .5 * sin(length(x.xz) * 190.) * fbm(x.xz * 3.), look = pow(max(dot(reflect(rd, n), l), 0.), 9.), rim = pow(1. - abs(dot(n, rd)), 4.); return .004 + s * .016 * (.5 + fbm(x.xz * 9.)) + look * (.55 + .45 * mill) * 1.5 * smoothstep(0., .1, s) + rim * .22 * max(n.x + .3, 0.) + .5 * pow(max(dot(n, l), 0.), 14.) * smoothstep(0., .1, s) * (.6 + .4 * mill); }
    vec3 x = ro + rd * floor_; vec2 on = turn(.55) * vec2(x.x, -x.z) * .118 + vec2(.47, .50); float ink = texture(plans, clamp(on, 0., 1.)).r, paper = .80 * (.93 + .12 * fbm(x.xz * 1.3)) * (1. - .10 * smoothstep(.5, .8, fbm(x.xz * .5 + 4.)));
    float s = shade(x + vec3(0, .02, 0), l, 3.); return paper * mix(.02, 1., pow(ink, 1.6)) * mix(.05, 1., s);
  }

  float inDark(vec2 p) {
    vec2 q = turn(.16) * (p - vec2(-.05, -.74)) / unit; vec3 f = normalize(vec3(-.24, -.40, .86)), r = normalize(cross(vec3(0, 1, 0), f)), u = cross(f, r), ro = r * q.x + u * q.y - f * 8. + vec3(0, 0, .7), rd = normalize(f + (r * q.x + u * q.y) * .06);
    float d = 3., h = 1.; for (int i = 0; i < 110; i++) { h = body(ro + rd * d); if (h < .001 || d > 18.) break; d += h; }
    float c = .006; if (h < .01) { vec3 x = ro + rd * d, n = slope(x, .003), l = normalize(vec3(.30, .50, .82)); float look = pow(max(dot(reflect(rd, n), l), 0.), 26.), side = pow(max(dot(reflect(rd, n), normalize(vec3(.9, .25, .1))), 0.), 14.); float worn = .55 + .7 * fbm(x.xz * vec2(3., 34.)); c = .006 + look * 5. * worn + side * 1.5 * worn + .016 * max(n.y, 0.) * worn; c *= smoothstep(-1.6, -.2, x.y); }
    // Filings fly off somewhere on the right.
    for (float i = 0.; i < 34.; i++) { vec2 from = vec2(1.05, -.55), way = vec2(cos(2.0 + 1.9 * hash(vec2(i, 1.))), sin(2.0 + 1.9 * hash(vec2(i, 1.)))); float g = fract(hash(vec2(i, 2.)) + spark * (1.2 + hash(vec2(i, 3.)))), v = 1.9 * hash(vec2(i, 4.)) + .3; vec2 a = from + way * v * g - vec2(0, .7 * g * g), e = normalize(way * v - vec2(0, 1.4 * g)), o = p - a; float s = clamp(dot(o, e), -.03, 0.); c += (1. - g) * 1.3 * exp(-dot(o - e * s, o - e * s) / 1.4e-5); }
    return c;
  }

  // A fuse, and what it is about to reach.
  float fuse(vec2 p) {
    float x = p.x + 1.8, line = -.70 + .055 * x * x * x * .28 + .012 * sin(x * 9.); vec2 tip = vec2(-.62 + spark * 1.1, -.36 + spark * .52), q = turn(-.62) * (p - tip); float c = .006;
    float way = clamp((p.x + 1.8) / (tip.x + 1.8), 0., 1.), y = mix(-.68, tip.y - .06, way * way * way); if (p.x < tip.x - .04) { float d = p.y - y; c += (.18 + .55 * way) * exp(-d * d / (7e-5 * (.5 + way))) * (.55 + .8 * noise(vec2(p.x * 60., 3.))); }
    vec2 e = q / vec2(.23, .115 + spark * .1); e.y /= max(.12, 1. - .55 * e.x); float r = length(e), n = fbm(q * vec2(9., 17.) - vec2(t * 20., 0)); c += smoothstep(1.05, .55, r + (n - .5) * .5) * (.12 + 1.5 * smoothstep(.40, .72, n)); c += .05 * exp(-r * 1.3); return c;
  }

  void main() {
    vec2 p = vec2((at.x * 2. - 1.) * 1.7777778, 1. - 2. * at.y); float c;
    if (still < .5) c = fuse(p);
    else if (still < 1.5) { c = into < 1. ? launch(p) : 0.; if (into > 0.) {
        // The lower edge of the fire is already the edge of the planet: outside it goes dark first, inside it the rocket is lost last.
        float d = inside(p), band = smoothstep(-.03, .02, d) * smoothstep(.55 - .3 * into, .22 - .1 * into, d), dark = smoothstep(0., .45, into); c = c * mix(1., band, dark) * (1. - smoothstep(.45, 1., into)); c = max(c, 0.); } }
    else if (still < 2.5) c = world(p);
    else if (still < 3.5) { vec2 u = (at - .5) / unit + .5 + at_; float b = texture(bench, u).r; c = .92 * b * b; }
    else if (still < 4.5) c = onPlans(p);
    else c = inDark(p);
    colour = vec4(vec3(sqrt(clamp(c, 0., 2.5) / 2.5)), 1);
  }`;

// Lens, film and printer, the same for every shot: this is what makes one film of them.
const CAMERA = `
  uniform sampler2D shot, next, word, plans; uniform float mixed_, soft, crush, negative, ghost, bright, words; uniform vec2 weave;
  ${TOOLS}
  float light(sampler2D s, vec2 u) { float x = texture(s, clamp(u, .001, .999)).r; return x * x * 2.5; }
  float both(vec2 u) { float a = light(shot, u); return mixed_ > 0. ? max(a, light(next, u) * mixed_) : a; }
  void main() {
    vec2 px = vec2(1. / 1920., 1. / 1080.), u = at + weave * px; float c = 0., glow = 0.;
    float turn_ = 6.28 * hash(at * vec2(1920, 1080)); float blur = max(soft, 1.1);
    for (float i = 0.; i < 40.; i++) { float r = sqrt((i + .5) / 40.), a = i * 2.39996 + turn_; c += both(u + vec2(cos(a), sin(a)) * r * blur * px); } c /= 40.;
    for (float i = 0.; i < 30.; i++) { float r = (i + .5) / 30., a = i * 2.39996 + turn_; glow += max(both(u + vec2(cos(a), sin(a)) * r * r * 230. * px) - .55, 0.) * (1. - .75 * r); } c += glow / 30. * .34;
    // Other pictures of the same reel shine through.
    if (ghost > 0.) { float g = 1. - texture(plans, u * vec2(1.15, 1.15) + vec2(-.25 + .16 * t, .02)).r, k = 1. - texture(plans, u.yx * vec2(.7, 1.) + vec2(.1, -.12 * t + .3)).r; c += ghost * (.10 * g + .07 * k * step(.45, noise(u * vec2(7., 4.) + floor(t * 10.)))); }
    if (crush > 0.) c = mix(c, 1.5 * smoothstep(.26, .42, c), crush);
    if (words > 0.) { float w = 0.; for (float i = 0.; i < 12.; i++) { float a = i * 2.39996; w += texture(word, u + vec2(cos(a), sin(a)) * sqrt((i + .5) / 12.) * words * px).a; } c = mix(c, .97, w / 12.); }
    c *= bright; c *= 1. - .30 * dot(at - .5, at - .5) * 1.7;
    c = 1. - exp(-c * 1.75); c = pow(c, .60); c = smoothstep(-.02, 1.03, c); if (negative > .5) c = 1. - c * .97;
    // Grain, clumped, strongest between black and white; dust that stays for one picture; a scratch that wanders.
    vec2 g = at * vec2(1920, 1080) + frame * vec2(37., 91.); float grain = .55 * (noise(g * .52) - .5) + .45 * (noise(g * .23 + 40.) - .5); c += grain * (.075 + .34 * c * (1. - c));
    for (float i = 0.; i < 5.; i++) { vec2 o = (at - vec2(hash(vec2(i, frame)), hash(vec2(i + 9., frame)))) * vec2(1920, 1080); o = turn(6.3 * hash(vec2(i + 20., frame))) * o; o.y += .02 * o.x * o.x * (hash(vec2(i, frame + 7.)) - .5); float on = step(.62, hash(vec2(i + 30., frame))); c += on * .5 * smoothstep(1.8, .4, length(o * vec2(.12 + .8 * hash(vec2(i + 50., frame)), 1.))); }
    float x = 1920. * (.72 + .01 * noise(vec2(t * 3., 1.))) ; c += .035 * smoothstep(1.2, .2, abs(at.x * 1920. - x)) * step(.4, noise(vec2(at.y * 9., frame)));
    colour = vec4(vec3(mix(.022, .955, clamp(c, 0., 1.))), 1);
  }`;
