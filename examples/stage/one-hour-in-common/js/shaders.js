const CODE = `#version 300 es
  precision highp float; precision highp int; out vec4 colour;
  uniform vec3 eye, right, down, into; uniform float half_, far, open_, frame, count, macro; uniform vec2 focus; uniform vec4 rect;
  uniform sampler2D ink, tooth, cookie;
  uniform vec4 bar[2], slip[3]; uniform vec3 tall[2], paint[2]; uniform float slipz[3];
  uniform vec3 to[3], glow[3]; uniform vec4 shape[3];   // the way to the light, or where the lamp stands; its colour; edge, softness, slant, shadow softness
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float box(vec2 p, vec2 c, vec2 h, float r) { vec2 d = abs(p - c) - h + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
  vec3 way(int i, vec3 p) { return i == 1 ? normalize(to[1] - p) : to[i]; }
  // How much of a light gets past the two carets and the slips.
  float past(int i, vec3 p, vec3 l) {
    vec2 run = l.xy / max(l.z, .05); float s = shape[i].w, lit = 1.;
    for (int k = 0; k < 2; k++) {
      float top = tall[k].x, foot = tall[k].y; if (top < .3 || top + foot - p.z < .3) continue;
      float z = abs(run.x) < 1e-3 ? 0. : clamp((bar[k].x - p.x) / run.x, max(0., foot - p.z), top + foot - p.z); vec2 q = p.xy + run * z;
      float r = .25 + s * z, dx = abs(q.x - bar[k].x) - bar[k].w, dy = abs(q.y - bar[k].y) - bar[k].z;
      lit *= 1. - (1. - smoothstep(-r, r, dx)) * (1. - smoothstep(-r, r, dy)) * smoothstep(0., 3., top);
    }
    for (int k = 0; k < 3; k++) { float z = slipz[k] - p.z; if (z < .5) continue; float r = .6 + s * z * 1.4; lit *= 1. - smoothstep(r, -r, box(p.xy + run * z, slip[k].xy, slip[k].zw, 3.)); }
    return lit;
  }
  float falls(int i, vec3 p) {
    vec4 s = shape[i];
    if (i == 0) { float d = p.x - s.x + (p.y - 540.) * s.z; float bars = textureLod(cookie, vec2((d + 700.) / 1500., p.y / 1500. + .1), 5.2).r; return smoothstep(s.y, -s.y, d) * mix(.72, 1.08, bars) * (1. - .28 * smoothstep(-900., 200., d)); }
    if (i == 1) { float d = length((p.xy - vec2(1560., 470.)) * vec2(1., 1.12)) - s.x; vec3 q = to[1] - p; return smoothstep(s.y, -s.y, d) * pow(760. / length(q), 1.1) * mix(q.z / length(q), .62, .7) * 1.5; }
    float d = s.x - p.x + (p.y - 540.) * s.z; vec4 c = textureLod(cookie, vec2((p.x - 700. + (p.y - 540.) * .35) / 1500., (p.y - (p.x - 960.) * .1 + 120.) / 1500.), 2.2);
    return smoothstep(s.y, -s.y, d) * mix(.16, 1., c.g);
  }
  vec3 under(vec3 p, vec3 n, vec3 v, vec3 stuff, float gloss) {
    vec3 sum = stuff * (vec3(.017, .022, .050) + vec3(.10, .135, .20) * glow[2].x * smoothstep(shape[2].x - 500., shape[2].x + 300., p.x));
    for (int i = 0; i < 3; i++) {
      if (glow[i].x + glow[i].z < .002) continue;
      vec3 l = way(i, p); float f = falls(i, p); if (f < .002) continue; f *= past(i, p + n * .1, l);
      float d = max(dot(n, l), 0.) / max(l.z, .2); d = mix(1., d, .85);
      sum += glow[i] * f * (stuff * d + gloss * pow(max(dot(n, normalize(l + v)), 0.), 70.));
    }
    return sum;
  }
  vec3 look(vec3 o, vec3 d) {
    float s = -o.z / d.z, z = 0.; vec3 p = o + d * s; int slab = -1;
    for (int k = 0; k < 3; k++) if (slipz[k] > .5) { float u = (slipz[k] - o.z) / d.z; vec3 q = o + d * u; if (box(q.xy, slip[k].xy, slip[k].zw, 3.) < 0.) { slab = k; p = q; s = u; } }
    int hit = -1; vec3 n = vec3(0., 0., 1.);
    for (int k = 0; k < 2; k++) {
      if (tall[k].x < .3) continue; vec3 c = vec3(bar[k].x, bar[k].y, tall[k].y + tall[k].x * .5), h = vec3(bar[k].w, bar[k].z, tall[k].x * .5), i = 1. / d, a = (c - h - o) * i, b = (c + h - o) * i, lo = min(a, b), hi = max(a, b);
      float near = max(max(lo.x, lo.y), lo.z), end = min(min(hi.x, hi.y), hi.z);
      if (near < end && near > 0. && near < s) { s = near; hit = k; p = o + d * s; n = near == lo.x ? vec3(-sign(d.x), 0., 0.) : near == lo.y ? vec3(0., -sign(d.y), 0.) : vec3(0., 0., 1.); if (n.z > .5) n = normalize(vec3((p.x - c.x) / h.x * .9, 0., 1.)); else n = normalize(n + vec3(0., 0., .25 + .6 * smoothstep(.55, 1., (p.z - tall[k].y) / tall[k].x))); }
    }
    if (hit >= 0) return under(p, n, -d, paint[hit], .55) + paint[hit] * .05;
    vec2 uv = (p.xy - rect.xy) / (rect.zw - rect.xy); vec3 stuff = texture(ink, uv).rgb;
    vec2 e = .7 / (rect.zw - rect.xy); float g = stuff.g; vec2 dent = vec2(texture(ink, uv + vec2(e.x, 0.)).g - g, texture(ink, uv + vec2(0., e.y)).g - g);
    vec3 a = texture(tooth, p.xy / 210. + float(slab) * .37).rgb, b = texture(tooth, p.yx / 57.).rgb;
    float dry = smoothstep(.05, .7, g); n = normalize(vec3((a.xy - .5) * (.7 + .9 * macro) + (b.xy - .5) * .9 * macro - dent * 1.1 * macro, 1.));
    stuff *= mix(1., .93 + .14 * a.z, dry); for (int k = 0; k < 2; k++) { float d = max(abs(p.x - bar[k].x) - bar[k].w, abs(p.y - bar[k].y) - bar[k].z); if (tall[k].x < 2.5 && slab < 0) stuff = mix(stuff, paint[k], tall[k].z * smoothstep(.4, -.4, d)); }
    return under(p, n, -d, stuff * (slab < 0 ? .84 : .98), mix(.05, 0., dry));
  }
  void main() {
    vec3 sum = vec3(0.); float n = count, turn = hash(gl_FragCoord.xy + frame * 7.13) * 6.283, set = hash(gl_FragCoord.yx + frame * 3.7);
    for (float i = 0.; i < n; i++) {
      float r = sqrt((i + set) / n), a = turn + i * 2.39996; vec2 lens = r * vec2(cos(a), sin(a)) * open_, px = gl_FragCoord.xy + vec2(fract(set + i * .7549), fract(turn + i * .5698)) - .5;
      vec2 q = (px / vec2(1920., 1080.) * 2. - 1.) * vec2(1., -.5625) * half_; vec3 d = into + right * q.x + down * q.y, aim = eye + d * far, o = eye + right * lens.x + down * lens.y;
      sum += min(look(o, normalize(aim - o)), vec3(3.));
    }
    vec3 c = sum / n; vec2 v = gl_FragCoord.xy / vec2(1920., 1080.) - .5; c *= 1. - .35 * dot(v, v);
    c = 1. - exp(-c * 2.35); c = mix(vec3(dot(c, vec3(.25, .65, .1))), c, .94); c = pow(max(c, 0.), vec3(1. / 2.2)); c = .022 + c * .965;
    float grain = hash(gl_FragCoord.xy + frame * 17.31) + hash(floor(gl_FragCoord.xy * .5) + frame * 5.71 + 80.) - 1.; colour = vec4(c + grain * .028 * (.5 + c.g * (1. - c.g) * 3.), 1.);
  }`;
