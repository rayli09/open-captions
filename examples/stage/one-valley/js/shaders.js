// ---- The table, the paper and the land, seen through a lens ----
const SHADER = `#version 300 es
    precision highp float; precision highp int; precision highp sampler2D;
    in vec2 at; out vec4 colour;
    uniform sampler2D world, east, ridge, valley, print, type;
    uniform vec2 centre, lamp; uniform vec4 region, sheet; uniform float wide, lean, turn, tall, base, frame, focus, spot, wood, creased, wet, lift;
    const vec4 EAST = vec4(-100, 22, 34, 26), RIDGE = vec4(-84.5, 34.2, 4.5, 3.2), VALLEY = vec4(-82.35, 35.72, .55, .38);
    float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; return float(n ^ (n >> 16u)) / 4294967295.; }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
    // Metres above the sea and, over water, degrees from the coast. Each finer sheet lies on the coarser one, its rim feathered.
    vec2 look(sampler2D s, vec4 box, vec2 place, float fine, float size) {
      vec2 uv = (place - box.xy) / box.zw; uv.y = 1. - uv.y; vec3 v = textureLod(s, uv, max(0., log2(fine * size / box.z))).rgb; return vec2(v.r + v.g, v.b);
    }
    float within(vec4 box, vec2 p) { vec2 d = min(p - box.xy, box.xy + box.zw - p) / box.zw; return smoothstep(0., .07, min(d.x, d.y)); }
    vec2 ground(vec2 m, float fine) {
      vec2 p = vec2(m.x, degrees(atan(sinh(radians(m.y)))));
      vec2 h = vec2(0); float e = within(EAST, p), r = within(RIDGE, p), v = within(VALLEY, p);
      if (v < 1. && r < 1.) { if (e < 1.) h = look(world, vec4(-180, -60, 360, 145), vec2(p.x < -180. ? p.x + 360. : p.x, p.y), fine, 4600.); if (e > 0.) h = mix(h, look(east, EAST, p, fine, 4096.), e); }
      if (v < 1. && r > 0.) h = mix(h, look(ridge, RIDGE, p, fine, 4096.), r);
      if (v > 0.) h = mix(h, look(valley, VALLEY, p, fine, 4096.), v);
      return h;
    }
    mat2 spin(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
    // The height of the model, in widths of the view.
    float high(vec2 q, float fine) { return max(0., ground(centre + spin(turn) * q * wide, fine).x - base) * tall; }
    float contour(float h, float step_, float per) { float d = abs(h / step_ - floor(h / step_ + .5)) * step_ / max(per, 1e-4); return smoothstep(1.25, .35, d) * smoothstep(.42, .16, per / step_); }
    vec3 seen(vec3 o, vec3 d, vec2 grain) {
      // Down to the top of the tallest thing, then in small steps to the ground.
      float top = 2300. * tall, far = o.z / -d.z, from = max(0., (o.z - (wide > 90. ? 8000. : wide > 25. ? 5000. : 2300.) * tall) / -d.z), l = from, fine0 = wide / 1920.;
      const int N = 40; float step_ = (far - from) / float(N), before = from; bool hit = false;
      l += step_ * grain.x;
      for (int i = 0; i < N; i++) { vec3 p = o + d * l; if (p.z < high(p.xy, fine0 * max(1., l / 1.6))) { hit = true; break; } before = l; l += step_; }
      if (hit) { float a = before, b = l; for (int i = 0; i < 6; i++) { float k = .5 * (a + b); vec3 p = o + d * k; if (p.z < high(p.xy, fine0)) b = k; else a = k; } l = b; } else l = far;
      vec3 p = o + d * l; vec2 q = p.xy, m = centre + spin(turn) * q * wide; float fine = fine0 * max(.6, l / 1.87);
      vec2 g = ground(m, fine); float h = g.x, e = 1.2 * fine / wide;
      float hx = high(q + vec2(e, 0), fine) - high(q - vec2(e, 0), fine), hy = high(q + vec2(0, e), fine) - high(q - vec2(0, e), fine);
      vec2 slope = vec2(hx, hy) / (2. * e); float per = length(slope) / tall * fine / wide;
      // Paper. Its grain belongs to the map, and grows and is replaced as the camera falls.
      float zoom = log2(900. / wide), z0 = floor(zoom), zf = zoom - z0; vec2 pa = (m - floor(centre)) * exp2(z0);
      float fibre = mix(fbm(pa), fbm(pa * 2. + 31.), zf), blot = mix(fbm(pa * .013), fbm(pa * .026 + 31.), zf);
      vec2 tooth = vec2(noise(pa + 3.) - noise(pa + vec2(3.7, 3.)), noise(pa + 11.) - noise(pa + vec2(11., 11.7))) * .16;
      vec2 edge = min(m - sheet.xy, sheet.zw - m); float out_ = min(edge.x, edge.y);
      vec3 c = vec3(.86, .775, .60) * (.93 + .12 * fibre) * (.9 + .2 * blot), n;
      // Where the sheet was folded.
      vec2 cell = (sheet.zw - sheet.xy) / vec2(6, 3), fold = (fract((m - sheet.xy) / cell + .5) - .5) * cell; vec2 crease = creased * vec2(exp(-abs(fold.x) * 1.6) * sign(fold.x), exp(-abs(fold.y) * 1.6) * sign(fold.y)) * .11 * step(3., out_);
      c *= 1. - creased * .22 * max(smoothstep(.35, .0, abs(fold.x)), smoothstep(.35, .0, abs(fold.y))) * smoothstep(.35, .75, noise(m * 1.7)) * step(3., out_);
      // Tints of height, woods, and what the engraver cut: contours by land, lines that follow the coast by sea.
      // Under the film's words the engraving is quieter, so that they can be read.
      float calm = min(1., 2.2 * textureLod(type, (q - region.xy) / region.zw * vec2(1, -1) + vec2(0, 1), 5.5).a); 
      vec4 ink = texture(print, (q - region.xy) / region.zw * vec2(1, -1) + vec2(0, 1)); float sea = step(.0001, g.y) * smoothstep(1.2, 3., wide);
      vec3 low = vec3(.81, .78, .61), mid = vec3(.87, .76, .57), peak = vec3(.93, .85, .72); float tint = smoothstep(.0, 1., h / (wide > 6. ? 4200. : 2100.));
      c = mix(c, c * mix(mix(low, mid, smoothstep(0., .4, tint)), peak, smoothstep(.4, 1., tint)) / vec3(.83, .77, .62), .8 * (1. - sea));
      float trees = smoothstep(.44, .56, fbm(m * 210.) * .55 + .45 * smoothstep(.04, .3, length(slope)) + .12 * smoothstep(900., 1300., h)) * wood;
      c = mix(c, c * vec3(.60, .76, .60), .8 * trees); c *= 1. - .16 * trees * step(.63, noise(m * 5200.)) * smoothstep(.9, .5, wide);
      c = mix(c, ink.rgb / max(ink.a, .001) * (.9 + .2 * fibre), 0.);
      float brown = 0.; if (wide < 9.) { brown = max(contour(h, 20., per) * .55 * smoothstep(1.1, .55, wide), contour(h, 100., per * .62) * smoothstep(9., 4., wide)); }
      c = mix(c, vec3(.42, .23, .09), .72 * brown);
      float ring = 0.; { float off = g.y / wide * 100.; float k = sqrt(max(off, 0.)) * 3.1, dk = 3.1 / (2. * sqrt(max(off, .02))) * fine / wide * 100.; ring = smoothstep(1.3, .4, abs(fract(k + .5) - .5) / max(dk, 1e-4)) * exp(-off * .35) * sea * smoothstep(0., .25, off); }
      float deep = 0.; if (sea > 0.) {
        float ex = 2.5 * fine; vec2 floor_ = vec2(ground(m + vec2(ex, 0), ex).x - ground(m - vec2(ex, 0), ex).x, ground(m + vec2(0, ex), ex).x - ground(m - vec2(0, ex), ex).x) / (2. * ex) * sea; slope += transpose(spin(turn)) * floor_ * .00008 * smoothstep(400., -1500., h);
        deep = smoothstep(-200., -6500., h); float a = abs(fract(h / 1000. + .5) - .5) * 1000. / max(length(floor_) * fine, 1.); brown = 0.; ring = max(ring, .5 * smoothstep(1.2, .4, a) * step(h, -500.) * smoothstep(.3, .15, length(floor_) * fine / 1000.));
      }
      c = mix(c, mix(vec3(.70, .755, .72), vec3(.53, .635, .65), deep) * (.93 + .12 * fibre) * (.92 + .16 * blot), .88 * sea); c = mix(c, vec3(.18, .36, .43), .5 * ring);
      // Everything printed from the page: borders, rivers, routes, words. The ink sits in the tooth of the paper.
      float bite = ink.a * smoothstep(-.12, .32, fibre - .28 + .5 * ink.a); c = mix(c, ink.rgb / max(ink.a, .001) * (.94 + .1 * fibre), bite * .96);
      // The desk round the sheet.
      float off = smoothstep(.0, .12, -out_); vec2 w = m * vec2(.11, 1.9); vec3 table = vec3(.15, .085, .05) * (.6 + .9 * fbm(w * vec2(1, .35) + fbm(m * .09) * 3.)) * (.8 + .4 * noise(w * vec2(2., 5.)));
      c = mix(c, table, off); c *= 1. - .75 * smoothstep(5., 0., -out_) * off;
      slope *= 1. - .6 * calm; c *= 1. - .6 * calm * wood;
      n = normalize(vec3(-slope * (1. - off) + tooth * (1. - .4 * ink.a) * (1. - off) + spin(-turn) * crease, 1.));
      // One low lamp from the upper left, its shadows, and light from the room.
      vec3 sun = normalize(vec3(spin(-turn) * vec2(-.72, .52), .50)); float lit = max(0., dot(n, sun)) / sun.z, clear_ = 1.;
      vec3 s = vec3(q, max(h - base, 0.) * tall + .0008);
      for (int i = 1; i < 18; i++) { vec3 r = s + sun * .0045 * (float(i) + grain.y - .5) * (1. + float(i) * .16); float over = high(r.xy, fine * 2.) - r.z; clear_ = min(clear_, 1. - smoothstep(-.0006, .0022, over)); if (clear_ <= 0.) break; }
      float hollow = clamp(.5 + (high(q, fine * 2.) - high(q, fine * 48.)) * 13., .0, 1.);
      vec2 thrown = p.xy + sun.xy * (lift - p.z) / sun.z; clear_ = mix(clear_, 1., .5 * calm); clear_ *= 1. - mix(.8, .55, wood) * textureLod(type, (thrown - region.xy) / region.zw * vec2(1, -1) + vec2(0, 1), mix(2., 4.2, wood)).a * step(p.z, lift);
      vec3 light = vec3(1.14, 1.0, .81) * min(lit, 2.) * mix(.12, 1., clear_) * .80 + vec3(.30, .36, .44) * mix(.45, 1.1, hollow) * (.7 + .3 * n.z);
      float pool = length((q - lamp) * vec2(1., 1.25)); light *= mix(1., mix(.24, 1.12, smoothstep(.56, .17, pool)), spot);
      light *= 1.06 - .5 * smoothstep(.35, 1.5, l - 1.87 + abs(q.x) * .5);
      c = pow(c, vec3(1.9)) * light;
      // Light on the water when it rains.
      c += wet * ink.a * step(ink.r, ink.b * .8) * pow(max(0., dot(normalize(sun - d), normalize(vec3(-slope * .4, 1)))), 40.) * vec3(.8, .9, 1.);
      // The film's own words are cut from card and lie over the land, above the hills.
      vec2 over = o.xy + d.xy * (o.z - lift) / -d.z; vec4 card = texture(type, (over - region.xy) / region.zw * vec2(1, -1) + vec2(0, 1));
      vec3 face = card.rgb / max(card.a, .001) * (.95 + .1 * fbm(over * 900.)); face = pow(face, vec3(1.9)) * vec3(1.12, 1.03, .86) * mix(1., mix(.55, 1.05, smoothstep(.56, .17, length(over - lamp))), spot);
      return mix(c, face, card.a);
    }
    void main() {
      vec2 px = at * vec2(1920, 1080); vec3 sum = vec3(0); float c = cos(lean), s = sin(lean); const float F = 1.87;
      vec3 eye = vec3(0, -s, c) * F, right = vec3(1, 0, 0), ahead = vec3(0, s, -c), above = vec3(0, c, s);
      for (int i = 0; i < 5; i++) {
        float a = 6.283 * hash(px + float(i) * 71. + frame * 13.), k = float(i); vec2 jig = vec2(fract(.5 + k * .618), fract(.25 + k * .382 + .2 * k)) - .5, u = (px + jig - vec2(960, 540)) / 1920.;
        vec3 d = normalize(ahead * F + right * u.x - above * u.y), aim = eye + d * (F / dot(d, ahead)) ;
        vec2 lens = focus * sqrt((k + .5) / 5.) * vec2(cos(k * 2.4 + a), sin(k * 2.4 + a)); vec3 o = eye + right * lens.x + above * lens.y;
        sum += seen(o, normalize(aim - o), vec2(hash(px + k * 17. + frame), hash(px + k * 29. + 400. + frame)));
      }
      vec3 v = sum / 5.; vec2 q = at - .5; v *= 1. - .85 * dot(q, q);
      v = v * (1. + v * .12) / (1. + v * .42); v = pow(v, vec3(1. / 2.0)); v = mix(v, v * v * (3. - 2. * v), .35);
      float g = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) g += (hash(px + vec2(x, y) + frame * 131.) - .5) * (x == 0 && y == 0 ? 1. : .35);
      v += g * .034 * (1.1 - v.g); colour = vec4(clamp(v, 0., 1.), 1);
    }`;
