// What every shot is made from: chance, and a turn.
const TOOLS = `
  uniform float t, frame;
  uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
  float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
  float noise(vec2 p) { vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), u.x), u.y); }
  float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return v; }
  // Clouds as they billow: round heads with creases between them, and smaller ones on top.
  float puffs(vec2 p) { float v = 0., a = .56, sum = 0.; p += .35 * vec2(noise(p * 1.3 + 5.), noise(p * 1.3 + 25.)); for (int i = 0; i < 4; i++) { vec2 g = floor(p), f = p - g; float m = 1.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = vec2(x, y), o = c + .15 + .7 * vec2(hash(g + c), hash(g + c + 171.)) - f; m = min(m, dot(o, o)); } v += a * (1. - m); sum += a; p = mat2(1.7, 1.1, -1.1, 1.7) * p + 7.3; a *= .46; } return v / sum; }
  mat2 turn(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
`;

// The shots. Everything a camera could have seen is a picture from assets; here it is placed, lit up to what film would have made of it, and set moving.
const SHOT = `
  uniform float unit, lean, still, into, spark, cell, side_, gain; uniform vec2 at_; uniform sampler2D rocket, fire, earth, room;
  ${TOOLS}
  float linear(float v) { return pow(v, 2.2); }

  // The rocket climbs along (cos lean, sin lean). Its foot stands at at_; one unit is its length / 10.7. The photograph is cut out, straight up, 450 x 2669.
  vec2 climb(vec2 p, float bright) {
    vec2 o = (p - at_) / unit; float s = dot(o, vec2(cos(lean), sin(lean))), q = dot(o, vec2(sin(lean), -cos(lean))); vec2 u = vec2(.518 + .035 * s / 10.7 + q / 1.804, 1. - s / 10.7);
    if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return vec2(0); vec4 b = textureLod(rocket, u, max(0., log2(2669. / (10.7 * unit * 540.)))); return vec2(bright * linear(b.r), b.a);
  }

  float plume(vec2 u, float n, float lod) { if (u.x < .01 || u.x > .99 || u.y < .004 || u.y > .994) return 0.; return textureLod(fire, (vec2(mod(n, 7.), floor(n / 7.)) + u) / vec2(7, 5), lod).r * smoothstep(1., .93, u.y); }

  // Sky, fire, rocket. Film sees the fire as nothing but white.
  float launch(vec2 p) {
    vec2 o = (p - at_) / unit; float s = dot(o, vec2(cos(lean), sin(lean))), q = dot(o, vec2(sin(lean), -cos(lean))), far = -s;
    float sky = .085 + .055 * smoothstep(1.6, -1.2, p.x) + .02 * p.y; sky *= .86 + .28 * fbm(p * 1.3 + 5.); float c = sky;
    // The exhaust: 35 pictures of 540 x 580 in one sheet, 7 across. Behind it the same again, later, larger and grey: that is its smoke.
    float round_ = far - .55 * q * q, open_ = mix(5., 34., smoothstep(-.9, 6., far)), smoke = plume(vec2(.532 - side_ * q / open_, (far + 1.) / 17.), mod(cell + 17., 35.), 1.) * smoothstep(-1., .8, far), f = plume(vec2(.532 + side_ * q / 12.5, (far + .25) / 11.5), cell, 0.);
    c = mix(c, .05 + .42 * pow(smoke, 3.5) * (.45 + .9 * puffs(vec2(s * .42 + t * 2.4, q * .55))), .94 * smoothstep(.10, .60, smoke)); c = mix(c, .55 + 2.1 * pow(f, 5.), smoothstep(.10, .50, f) * smoothstep(-.35, .5, far - .25 * q * q)); vec2 near = vec2(max(s + .6, 0.) * .55, max(abs(q) - .7 - .16 * max(far, 0.), 0.)); c += .20 * exp(-length(near) * 1.3);
    vec2 b = climb(p, gain); c = mix(c, b.x, b.y);
    // What burns lights the air in front of the hull as well: it pales towards its foot.
    c += .85 * exp(-abs(s + .1) * 1.5) * exp(-q * q * .7);
    return c;
  }

  // The planet. The picture is its edge unrolled, across along the edge, down towards its middle, 540 points to one unit, beginning .13 outside it.
  const vec2 MID = vec2(-2.103, 3.385); const float ROUND = 4.523;
  float inside(vec2 p) { return ROUND - length(p - MID); }
  float world(vec2 p) {
    float d = inside(p); vec2 o = p - MID; float along = atan(o.x, -o.y) * ROUND + t * .012;
    float v = texture(earth, vec2((along - .28) / 4.42, (d + .1296) / 2.28)).r, c = 1.15 * linear(v) * smoothstep(-.004, .02, d);
    // The thin air over the edge glows by itself. The film was exposed for the night below it, so it burns.
    float day = smoothstep(-.030, .012, d) * smoothstep(.135, .085, d); c = mix(c, .95 + .3 * v, day) + (d < 0. ? .30 * exp(d / .045) + .02 * exp(d / .2) : .22 * exp(-max(d - .11, 0.) / .10) * step(.085, d));
    c *= mix(1., .34, smoothstep(.12, .75, d)) * mix(1., .5, smoothstep(.9, 2.1, d));
    // Two threads of exhaust, still in the sun, and the rocket at their end: the same one, a hundred times further away.
    vec2 ahead = vec2(cos(lean), sin(lean)), q = p - at_; float s = -dot(q, ahead), side = dot(q, vec2(sin(lean), -cos(lean)));
    if (s > 0.) for (float i = -1.; i < 2.; i += 2.) { float w = .0022 + .0040 * s, off = side - i * .034 * s - .004 * s * (noise(vec2(s * 7. + i * 9., 2.)) - .5); c = mix(c, .95, .92 * exp(-off * off / (w * w)) * smoothstep(.0, .05, s) * exp(-s * .22)); c += .07 * exp(-abs(off) / (.02 + .03 * s)) * smoothstep(0., .22, s); }
    vec2 b = climb(p, 3.); return mix(c, b.x, b.y);
  }

  // A fuse, and what it is about to reach.
  float fuse(vec2 p) {
    float x = p.x + 1.8, line = -.70 + .055 * x * x * x * .28 + .012 * sin(x * 9.); vec2 tip = vec2(-.62 + spark * 1.1, -.36 + spark * .52), q = turn(-.62) * (p - tip); float c = .006;
    float way = clamp((p.x + 1.8) / (tip.x + 1.8), 0., 1.), y = mix(-.68, tip.y - .06, way * way * way); if (p.x < tip.x - .04) { float d = p.y - y; c += (.18 + .55 * way) * exp(-d * d / (7e-5 * (.5 + way))) * (.55 + .8 * noise(vec2(p.x * 60., 3.))); }
    vec2 e = q / vec2(.23, .115 + spark * .1); e.y /= max(.12, 1. - .55 * e.x); float r = length(e), n = .25 + .55 * fbm(q * vec2(10., 13.) - vec2(t * 7., 2.)) + .10 * noise(q * 31.); c += smoothstep(1.05, .55, r + (n - .5) * .5) * (.12 + 1.5 * smoothstep(.40, .72, n)); c += .05 * exp(-r * 1.3); return c;
  }

  // Drops of oil and filings in the air, most of them out of focus: small discs, a few of them drawn out by their speed.
  float dust(vec2 p) {
    float c = 0.; for (float i = 0.; i < 30.; i++) { vec2 o = p - vec2(mix(-1.7, 1.75, hash(vec2(i, 1.))), mix(-.75, .85, pow(hash(vec2(i, 2.)), 1.5))) - vec2(.5 * (hash(vec2(i, 5.)) - .3), .35 * (hash(vec2(i, 6.)) - .5)) * spark; float big = hash(vec2(i, 3.)); o = turn(6.3 * hash(vec2(i, 7.))) * o; if (big > .86) o.x -= clamp(o.x, -.045, .045); float w = mix(.0022, .0085, big * big); c += (.10 + .75 * pow(hash(vec2(i, 4.)), 4.)) * smoothstep(w, w * .55, length(o)) * mix(1., .35, big); } return c;
  }

  void main() {
    vec2 p = vec2((at.x * 2. - 1.) * 1.7777778, 1. - 2. * at.y); float c;
    if (still < .5) c = fuse(p);
    else if (still < 1.5) { c = into < 1. ? launch(p) : 0.; if (into > 0.) {
        // The lower edge of the fire is already the edge of the planet: outside it goes dark first, inside it the rocket is lost last.
        float d = inside(p), band = smoothstep(-.03, .02, d) * smoothstep(.55 - .3 * into, .22 - .1 * into, d), dark = smoothstep(0., .45, into); c = c * mix(1., band, dark) * (1. - smoothstep(.45, 1., into)); c = max(c, 0.); } }
    else if (still < 2.5) c = world(p);
    else c = gain * linear(texture(room, (at - .5) / unit + .5 + at_).r) + (spark > 0. ? dust(p) : 0.);
    colour = vec4(sqrt(clamp(c, 0., 2.5) / 2.5), 0, 0, 1);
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
    float blur = max(soft, 2.3) , sum = 0.;
    for (float i = 0.; i < 56.; i++) { float r = sqrt((i + .5) / 56.), a = i * 2.39996, w = blur < 4. ? exp(-1.6 * r * r) : 1.; c += w * both(u + vec2(cos(a), sin(a)) * r * blur * px); sum += w; } c /= sum;
    // Halation: light goes through the film, comes back from behind it and spreads.
    float swing = 6.28 * noise(at * vec2(1920, 1080) * .31); for (float i = 0.; i < 44.; i++) { float r = (i + .5) / 44., a = i * 2.39996 + swing; glow += max(both(u + vec2(cos(a), sin(a)) * r * r * 260. * px) - .45, 0.) * (1. - .8 * r); } c += glow / 44. * .40;
    // Other pictures of the same reel shine through.
    if (ghost > 0.) { float g = 0., k = 0.; for (float i = 0.; i < 14.; i++) { float a = i * 2.39996; vec2 o = vec2(cos(a), sin(a)) * sqrt((i + .5) / 14.) * 5. * px; g += 1. - texture(plans, (u + o) * vec2(1.15, .85) + vec2(-.25 + .16 * t, .10)).r; k += 1. - texture(plans, (u.yx + o) * vec2(.5, .8) + vec2(.55, -.12 * t + .62)).r; } c += ghost * (.20 * g + .22 * k * smoothstep(.35, .7, noise(u * vec2(5., 3.) + floor(t * 10.)))) / 14.; }
    if (crush > 0.) c = mix(c, 1.5 * smoothstep(.17, .30, c), crush);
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
