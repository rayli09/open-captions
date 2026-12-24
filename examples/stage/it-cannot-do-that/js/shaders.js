// ---------------------------------------------------------------- stuff and light

const NOISE = `
    float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float n2(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
    float f2(vec2 p) { return n2(p) * .5 + n2(p * 2.03 + 7.) * .25 + n2(p * 4.1 + 3.) * .125 + n2(p * 8.3) * .0625; }
    uniform highp sampler3D block; float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float n3(vec3 p) { return texture(block, p / 64.).r; } vec3 v3(vec3 p) { return texture(block, p / 64.).rgb - .5; }`;
