// ---- Solid things: drawn once from the lamp for the shadows and once through the lens, many times a frame. ----
const LENS = `
    uniform vec3 eye, right, up_, ahead, lampX, lampY, lampZ, lampAt; uniform vec4 lens; uniform vec2 jitter, model; uniform float zoom, reach; uniform int fromLamp;
    vec3 turned(vec3 p) { return vec3(p.x * model.x + p.z * model.y, p.y, p.z * model.x - p.x * model.y); }
    vec4 seen(vec3 p) { if (fromLamp == 1) { vec3 q = p - lampAt; return vec4(dot(q, lampX) / reach, dot(q, lampY) / reach, -dot(q, lampZ) / 24., 1); }
      vec3 q = p - eye; float z = dot(q, ahead); return vec4(2. * zoom * (dot(q, right) - lens.x + lens.x * z / lens.z) / 1.77778 + jitter.x * z, 2. * zoom * (dot(q, up_) - lens.y + lens.y * z / lens.z) + jitter.y * z, z * 1.0004 - .1, z); }`;
const SHADE = `
    uniform vec3 eye, lampX, lampY, lampZ, lampAt; uniform float reach, seed; uniform highp sampler2D shadow;
    float lit(vec3 p, vec3 n) { p += n * .010; vec3 q = p - lampAt; vec2 s = vec2(dot(q, lampX), dot(q, lampY)) / reach * .5 + .5; float d = -dot(q, lampZ) / 24. * .5 + .5; if (s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.) return 1.; float a = 0.; for (int i = 0; i < 4; i++) a += texture(shadow, s + (vec2(i & 1, i >> 1) - .5) / 3000.).r > d - .00035 ? .25 : 0.; return a; }`;

const NOISE = `
    float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
    float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
    uniform vec3 sunlight, sky; uniform float gone;
    // The sun comes through a window: four panes, seen from wherever the lamp stands.
    float window(vec3 p) { vec2 q = vec2(dot(p, lampX), dot(p, lampY)) - vec2(gone, .5); vec2 pane = abs(q) - vec2(6.8, 3.4); float s = smoothstep(.16, -.16, max(pane.x, pane.y)); vec2 bar = vec2(abs(abs(q.x) - 2.3), abs(q.y - .2)); return s * mix(.35, 1., smoothstep(.08, .40, bar.x) * smoothstep(.08, .40, bar.y)); }`;
