const NOISE = `
    uint mixed(uvec2 q) { q = q * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; return n ^ (n >> 15); }
    float rnd(vec2 p) { ivec2 i = ivec2(floor(p)); return float(mixed(uvec2(i + 32768)) & 0xffffffu) / 16777215.; }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + 1.), f.x), f.y); }`;
