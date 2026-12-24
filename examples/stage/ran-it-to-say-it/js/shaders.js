// Air: thickest at the ground, and lit by the city under it.
const AIR = `
    uniform sampler2D light; uniform float thick;
    vec3 lamps(vec2 p, float lod) { return textureLod(light, (p - CORNER) / SPAN, lod).rgb; }
    float through(vec3 p) { const float TALL = 420.; vec3 d = p - eye; float far = length(d), a = exp(-max(eye.z, 0.) / TALL), b = exp(-max(p.z, 0.) / TALL), dz = eye.z - p.z; return exp(-thick * far * (abs(dz) < 1. ? a : TALL * abs(b - a) / abs(dz))); }
    vec3 haze(vec3 c, vec3 p) { float t = through(p); vec3 glow = lamps(p.xy, 7.) * .5 + lamps(p.xy + (eye.xy - p.xy) * .12, 8.) * .5; return c * t + (1. - t) * (glow * vec3(.030, .036, .043) + vec3(.0030, .0085, .0118)); }`;
// ---------------------------------------------------------------- what everything is made of

// Close by the light comes from the finer picture with shadows in it.
const FIELD = `uniform sampler2D fine, kerbs, kinds; uniform vec4 beam; uniform vec3 beamto;
    vec3 lit(vec2 p, float px) { float lod = max(0., log2(px / 1.75)); vec2 q = (p - NEAR) / NEARBY; float e = max(abs(q.x), abs(q.y)); vec3 far = lamps(p, lod); return e > .98 ? far : mix(textureLod(fine, q * .5 + .5, max(0., log2(px / .1875))).rgb, far, smoothstep(.86, .98, e)); }
    vec2 kerb(vec2 p) { return textureLod(kerbs, (p - CORNER) / SPAN, 0.).rg; }
    // The runner's torch: a soft cone on the ground in front of him.
    vec3 torch(vec3 p) { vec3 d = p - beam.xyz; float l = length(d), c = dot(d / l, beamto); return vec3(.92, .97, 1.) * beam.w * pow(max(0., c), 26.) * exp(-l * .10) / (1.2 + l * l) ; }
    const vec3 SKY = vec3(.024, .070, .092);`;
