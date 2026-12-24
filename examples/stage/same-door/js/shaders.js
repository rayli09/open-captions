const NOISE = `
    float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p))); uint h = q.x * 1597334673u ^ q.y * 3812015801u; h = (h ^ (h >> 15)) * 2246822519u; h ^= h >> 13; return float(h & 0xffffffu) / 16777215.; }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float cloud(vec2 p) { return .5 * noise(p) + .25 * noise(p * 2.03 + 7.1) + .15 * noise(p * 4.1 + 3.7) + .1 * noise(p * 8.3 + 1.9); }`;
