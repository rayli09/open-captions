const HEAD = `#version 300 es
  precision highp float; precision highp int; const float TAU = 6.2831853;
  uniform vec3 cam; uniform vec2 size; uniform vec4 crease, pull; uniform sampler2D press;
  float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334677u, 3812015801u); uint n = (q.x ^ q.y) * 1597334677u; n ^= n >> 15; n *= 2246822519u; n ^= n >> 13; return float(n) / 4294967296.; }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3; a *= .5; } return s; }
  mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  vec2 world(vec2 q) { return cam.xy + (q - .5 * size) / cam.z; }
  vec2 board(vec2 p) { return (p - cam.xy) * cam.z + .5 * size; }
  // How the cloth lies: creases until the iron has passed, folds that a tight seam pulls, and a dimple wherever a thread goes in.
  float ride(vec2 p) {
    float h = 0., a = crease.x * smoothstep(-30., 140., p.x - crease.y);
    if (a > 0.) { vec2 q = mat2(.8, .6, -.6, .8) * (p * .0042 + (vec2(noise(p * .003 + 7.), noise(p * .003 + 31.)) - .5) * 1.7); q.y *= .5;
      float r = 2. * noise(q * 1.5 + 3.) - 1., s = 2. * noise(q * 3.3 + 11.) - 1.; h += a * (exp(-r * r * 14.) + .32 * exp(-s * s * 9.) + .5 * noise(p * .002)); }
    if (pull.x > 0.) { float d = abs(p.x - pull.y), y = p.y + (noise(p * .006) - .5) * 60.; h += pull.x * exp(-d / pull.z) * smoothstep(0., 46., d) * pow(.5 + .5 * cos(TAU * y / pull.w), 2.); }
    return h - texture(press, board(p) / size).r;
  }`;
