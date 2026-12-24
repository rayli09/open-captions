const PIPE = `
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float hash(float x) { return hash(vec2(x, 7.3)); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    vec3 screen(vec3 c) { c = max(c, 0.); c = mix(c, 1. - exp(-(c - .6) / .4) * .4, step(.6, c)); return mix(12.92 * c, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    float box(vec2 p, vec2 c, vec2 half_, float soft_) { vec2 d = abs(p - c) - half_; return smoothstep(soft_, -soft_, max(d.x, d.y)); }
    // The studio, as anything shiny sees it: one large window of light, two strips with coloured foil, a low one, and the dark between
    vec3 studio(vec2 d) { float up = .5 - .5 * d.y;
      return mix(vec3(.02, .008, .015), vec3(.24, .13, .15), up * up) + 2.4 * vec3(1, .97, .93) * box(d, vec2(-.42, -.52), vec2(.34, .2), .1) + 1.7 * vec3(.60, .82, 1.) * box(d, vec2(.74, -.06), vec2(.07, .6), .07)
        + 1.5 * vec3(1., .62, .74) * box(d, vec2(-.84, .22), vec2(.06, .5), .07) + .9 * vec3(1., .8, .5) * box(d, vec2(.12, .8), vec2(.5, .06), .08); }`;
