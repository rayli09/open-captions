// ---- Solid things: drawn once from the lamp for the shadows and once through the lens, many times a frame. ----
const LENS = `
    uniform vec3 eye, right, up_, ahead, lampX, lampY, lampZ, lampAt; uniform vec4 lens; uniform vec2 jitter, model; uniform float zoom, reach; uniform int fromLamp;
    vec3 turned(vec3 p) { return vec3(p.x * model.x + p.z * model.y, p.y, p.z * model.x - p.x * model.y); }
    vec4 seen(vec3 p) { if (fromLamp == 1) { vec3 q = p - lampAt; return vec4(dot(q, lampX) / reach, dot(q, lampY) / reach, -dot(q, lampZ) / 24., 1); }
      vec3 q = p - eye; float z = dot(q, ahead); return vec4(2. * zoom * (dot(q, right) - lens.x + lens.x * z / lens.z) / 1.77778 + jitter.x * z, 2. * zoom * (dot(q, up_) - lens.y + lens.y * z / lens.z) + jitter.y * z, z * 1.0004 - .1, z); }`;
const SHADE = `
    uniform vec3 eye, lampX, lampY, lampZ, lampAt; uniform float reach, seed; uniform highp sampler2D shadow, dome; uniform vec3 domeX, domeY, domeZ;
    float lit(vec3 p, vec3 n) { p += n * .010; vec3 q = p - lampAt; vec2 s = vec2(dot(q, lampX), dot(q, lampY)) / reach * .5 + .5; float d = -dot(q, lampZ) / 24. * .5 + .5; if (s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.) return 1.; float a = 0.; vec2 sp = fract(sin(vec2(dot(gl_FragCoord.xy, vec2(12.99, 78.23)), dot(gl_FragCoord.xy, vec2(39.35, 11.14))) + seed * 7.1) * 43758.5) - .5; for (int i = 0; i < 4; i++) { sp = i == 2 ? fract(sp * 7.31 + .37) - .5 : vec2(-sp.y, sp.x) * (i == 0 ? 1. : .98); a += texture(shadow, s + sp * .0055).r > d - .0007 ? .25 : 0.; } return a; }
    // How much of the sky a place sees: each pass looks from another part of it, and the passes add up.
    float open_(vec3 p, vec3 n) { float k = dot(n, domeZ); if (k <= 0.) return 0.; p += n * .03; vec3 q = p - lampAt; vec2 s = vec2(dot(q, domeX), dot(q, domeY)) / reach * .5 + .5; float d = -dot(q, domeZ) / 24. * .5 + .5, a = 0.; vec2 sp = fract(sin(vec2(dot(gl_FragCoord.xy, vec2(12.99, 78.23)), dot(gl_FragCoord.xy, vec2(39.35, 11.14))) + seed * 3.7) * 43758.5) - .5; if (s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.) a = 1.; else for (int i = 0; i < 4; i++) a += texture(dome, s + sp * .009 + (vec2(i & 1, i >> 1) - .5) * .006).r > d - .0011 ? .25 : 0.; return a * min(2., k / max(.25, dot(domeZ, vec3(0, .8, .6)))); }`;

const NOISE = `
    float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
    float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
    uniform vec3 sunlight, sky; uniform float night;`;
// ---- What the sheets are made of. `tooth` is the height of the card's surface, `dots` the stencil-brush shading that is printed on it. ----
const CARD = `
    float tooth(vec2 e) { return fbm(e * vec2(66., 50.)) * .55 + n2(e * vec2(22., 150.)) * .20 + n2(e * 190.) * .20 + fbm(e * 1.4) * 1.1; }
    float dots(vec2 e, float much) { float a = 0.; for (int k = 0; k < 2; k++) { vec2 g = e * (k == 0 ? 78. : 121.) + float(k) * 31.7, i = floor(g); vec2 c = i + .3 + .4 * vec2(h1(i + 3.1), h1(i + 9.7)); a = max(a, step(h1(i + 5.3), much) * smoothstep(.40, .22, length(g - c) / (.55 + .6 * h1(i + 1.7)))); } return a; }`;
