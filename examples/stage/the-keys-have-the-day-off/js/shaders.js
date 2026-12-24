const NOISE = `
    float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
    float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float n2(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
    float f2(vec2 p) { return n2(p) * .5 + n2(p * 2.03 + 7.) * .25 + n2(p * 4.1 + 3.) * .125 + n2(p * 8.3) * .0625; }
    float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float n3(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + 1.), f.x), f.y), f.z); }`;
const LENS = `
    uniform vec3 right, up, ahead; uniform vec4 lens; uniform vec2 shift, jig;             // lens: x, y, focus, tangent of half the height
    vec4 see(vec3 p) { vec3 q = p - eye; float x = dot(q, right), y = dot(q, up), z = dot(q, ahead); vec2 a = (vec2(x, y) - lens.xy + lens.xy * z / lens.z) / lens.w; const float n = 1.5, f = 900.; return vec4(a + (shift + jig) * z, (f + n) / (f - n) * z - 2. * f * n / (f - n), z); }`;
const CROWN = `
    // The crown of the splash: a skin thrown up around the hole, higher in some places, gone after a second.
    float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); } uniform vec3 hole; vec3 crownAt(float a, float h) { float T = since, r0 = 1.15 + 3.4 * (1. - exp(-T * 2.6)), hi = max(0., 19. * T - 27. * T * T); float f = .60 + .16 * sin(a * 3. + 1.) + .10 * sin(a * 7. + 2. * sin(a * 2.)); float j = a * 3.02 + .35 * sin(a * 2. + 1.); f += (.25 + .55 * h1(floor(j))) * exp(-pow((fract(j) - .5) / .17, 2.)) * smoothstep(.04, .3, T);
      float y = h * hi * f, r = r0 + (.55 + .9 * T) * h * h * (1. + .25 * sin(a * 3. + 1.)) - .5 * h * (1. - h); return hole + vec3(r * cos(a), y, r * sin(a)); }`;
