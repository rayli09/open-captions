// --- One big sheet of relief, lit from the left; flat paper is grey. Tooth, then the
// ripples glue leaves, then a few old folds with the colour rubbed off along them.
const TOOLS = `
    float hash(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 19.) * .2; }`;
