// The same number makes the words: `heard` in the shader reads a picture of them, sharp at 0, smeared, doubled, torn and cut the further one is off.
const HEARD = `
    float heard(sampler2D words, vec2 uv, vec4 voice, float off, float seed) {
      float a = abs(off), slow = floor(seed / 3.), strip = floor(uv.y * 7. + slow * .37), torn = step(.70, hash(vec2(strip, slow + 40.))) * (hash(vec2(strip, slow)) - .5);
      uv.x += off * .030 + a * (.075 * (noise(vec2(uv.y * 26., seed * 1.7)) - .5) + .012 * (hash(vec2(floor(uv.y * 150.), seed)) - .5) + .20 * a * torn) + a * .008 * sin(uv.y * 21. + seed);
      float ink = 0., sum = 0.;
      for (int i = -6; i <= 6; i++) { float k = float(i) / 6., g = exp(-1.6 * k * k); ink += g * dot(textureGrad(words, uv + vec2(k * a * .050, 0), vec2(.0006 + a * .008, 0), vec2(0, .0022 + a * .010)), voice); sum += g; }
      float ghost = dot(textureGrad(words, uv + vec2(off * .13, a * .05), vec2(.004, 0), vec2(0, .02)), voice);
      ink = max(ink / sum * (1. + a), ghost * smoothstep(0., .12, a) * .50);
      float gate = smoothstep(-.15, .15, noise(vec2(uv.x * 4. + seed * .31, uv.y * 7. + seed * .23)) + .55 - a * 1.5);
      return pow(min(ink, 1.), 1. + 2.2 * smoothstep(0., .25, a)) * gate * (1. - .8 * a * hash(vec2(floor(uv.x * 420.), floor(uv.y * 100.)) + seed));
    }`;
const NOISE = `
    float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p))); uint h = q.x * 1597334673u ^ q.y * 3812015801u; h = (h ^ (h >> 15)) * 2246822519u; h ^= h >> 13; return float(h & 0xffffffu) / 16777215.; }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float cloud(vec2 p) { return .5 * noise(p) + .25 * noise(p * 2.03 + 7.1) + .15 * noise(p * 4.1 + 3.7) + .1 * noise(p * 8.3 + 1.9); }`;
