const NOISE = `
    float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
    float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    vec3 h33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
    float n2(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
    float n3(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + 1.), f.x), f.y), f.z); }
    float f3(vec3 p) { return n3(p) * .5 + n3(p * 2.03 + 7.) * .25 + n3(p * 4.1 + 3.) * .125 + n3(p * 8.3) * .0625; }
    vec4 seeds(vec3 p) { vec3 i = floor(p), f = p - i; vec4 b = vec4(9., 0, 0, 0); for (int z = -1; z < 2; z++) for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec3 c = vec3(x, y, z), r = h33(i + c), q = c + .15 + r * .7 - f; float d = dot(q, q); if (d < b.x) b = vec4(d, r); } return vec4(sqrt(b.x), b.yzw); }`;

// What every thing goes through: its own bending, then its place, then the lens.
const BEND = `
    layout(location=0) in vec3 a_p; layout(location=1) in vec3 a_n; layout(location=2) in vec4 a_x; layout(location=3) in vec4 a_c;
    uniform int kind, holds; uniform vec3 at, facing; uniform mat3 turn; uniform float now, lift, since, swell; uniform vec4 beat, tips[2], film; uniform vec3 heldAt;
    // How far a point is outside the thing held, and which way out: what the skin is pressed flat against.
    float outside(vec3 p, out vec3 n) {
      p -= heldAt; n = vec3(sign(p.x), 0, 0);
      if (holds == 1) return max(abs(p.x) - 51.6, abs(p.y) - 32.);
      if (holds == 2) { float w = 21.9 * (1. - .0052 * p.y - .00006 * p.y * p.y), k = length(vec3(p.x / w, p.y / 28.6, p.z / w)); n = normalize(vec3(p.x / w / w, p.y / 28.6 / 28.6, p.z / w / w)); return (k - 1.) * w; }
      if (holds == 3) { float k = length(p / vec3(10.3, 15., 10.3)); n = normalize(p / vec3(106., 225., 106.)); return (k - 1.) * 10.3; }
      return 99.;
    }
    vec3 press(vec3 p, vec3 n) {
      vec3 o; float d = outside(p, o); if (d > 9.) return p;
      p += (n - o * dot(n, o)) * swell * exp(-max(d, 0.) * max(d, 0.) / 5.) * .55;             // what gives way in front comes out at the sides
      return d < 0. ? p - o * d : p;
    }
    // The bubble: round and trembling while it is free; between the fingers the film that stretched() in the sums has worked out, trembling a moment longer.
    uniform vec4 held, along[9];                                                           // held: widest, narrowest, where the ring stops it, how far it has gone over from round
    vec3 soap(vec3 d) {
      float c = d.x, a = acos(clamp(abs(c), 0., 1.)), l2 = 1.5 * c * c - .5, l3 = d.y * (2.5 * d.y * d.y - 1.5), shake = film.y * l2 + film.z * l3; vec3 p = d * film.x * (1. + shake); if (held.w <= 0.) return p;
      float R = held.x, r = held.y, u = clamp((1.5707963 - a) / (1.5707963 - .115), 0., 1.) * 32., i = min(floor(u), 31.), h = held.z / 32., f = u - i; int k = int(i);
      vec3 q = vec3(i * h, i * h + h, u * h), y = sqrt((R * R + r * r) * .5 + (R * R - r * r) * .5 * cos(q)), go = (R * r + y * y) / (2. * y) * h; float x0 = along[k >> 2][k & 3], x1 = along[k + 1 >> 2][k + 1 & 3];
      float x = mix(x0, x1, f * f * (3. - 2. * f)) + f * (1. - f) * ((1. - f) * go.x - f * go.y), wide = y.z * min(1., a / .115) * (1. + shake * smoothstep(.115, .6, a));
      return mix(p, vec3(c < 0. ? -x : x, d.yz / max(length(d.yz), 1e-5) * wide), held.w);
    }
    vec3 hinged(vec3 p, vec4 x) {                                                          // a wing: swept back about y, beaten about x, a little bent
      float side = x.x, flap = mix(beat.x, beat.z, x.y), sweep = mix(beat.y, beat.w, x.y); p.y += .55 * sin(x.w * 3.) * (1. - x.z * .5) - .9 * x.z * x.z + (x.y < .5 ? .25 : 0.);
      p.z *= side; if (x.y > .5) p.x *= 1. - .68 * smoothstep(.4, 1.1, sweep); p = vec3(p.x * cos(sweep) - p.z * sin(sweep), p.y, p.z * cos(sweep) + p.x * sin(sweep)); p = vec3(p.x, p.y * cos(flap) + p.z * sin(flap), p.z * cos(flap) - p.y * sin(flap));
      p += mix(vec3(2.0, 6.9, 1.5), vec3(-1.2, 6.2, 1.5), x.y); p.z *= side; return p;
    }
    vec3 put(out vec3 n) {
      vec3 p = a_p; n = a_n;
      if (kind == 1) { vec3 N = normalize(turn * n), t = normalize(abs(N.y) < .9 ? cross(N, vec3(0, 1, 0)) : cross(N, vec3(1, 0, 0))), b = cross(N, t); p = turn * p + at; vec3 q = press(p, N); n = normalize(cross(press(p + t * .05, N) - q, press(p + b * .05, N) - q)); return q; }
      if (kind == 2) {                                                                     // a hair, pushed aside by a fingertip
        if (a_x.w > .5) for (int i = 0; i < 2; i++) { vec3 q = p + heldAt - tips[i].xyz; float d = length(q) - tips[i].w; if (d < 0.) p -= normalize(q) * d * .96; }
        if (a_x.w < .5) p += .05 * sin(now * vec3(5., 6.3, 4.1) + a_p.zxy * 3. + a_c.x * 9.) * a_x.z;
        p = turn * p + at; n = normalize(turn * n); vec3 s = cross(n, facing); p += s / max(length(s), .05) * a_x.x * a_x.y; return p; }
      if (kind == 3) { vec3 t = normalize(abs(n.y) < .9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), b = cross(n, t), d = normalize(p); vec3 q = soap(d); n = normalize(cross(soap(normalize(d + t * .012)) - q, soap(normalize(d + b * .012)) - q)); return q + at; }
      if (kind == 4) { float t = since - a_x.x, k = film.x; if (t < 0.) return vec3(0, -9999, 0); float s = (1. - exp(-t * k)) / k, slow = film.y; p += n * s + vec3(0, -1, 0) * slow * (t - s) + film.z * vec3(sin(t * 3. + a_x.z * 20.), 0, cos(t * 2.3 + a_x.w * 20.)) * (.3 + a_x.z) * t; n = a_c.xyz; return p + at + a_c.xyz * a_x.y * (.7 + .6 * fract(a_c.w * vec3(.31, .57, .83))); }
      if (kind == 5) { float e = .05; vec3 q = hinged(p, a_x), u = hinged(p + vec3(e, 0, 0), a_x), v = hinged(p + vec3(0, 0, e), a_x); n = normalize(cross(v - q, u - q)); p = q; }
      p = turn * p + at; n = normalize(turn * n); return p;
    }`;
