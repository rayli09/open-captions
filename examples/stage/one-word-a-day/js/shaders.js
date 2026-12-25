const SHARED = `#version 300 es
    precision highp float; precision highp sampler2D; in vec2 at; out vec4 o;
    const float F = 2290., HOR = 560., EYE = 7.; const vec4 PANE = vec4(101, 96, 975, 1440);
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .25 + noise(p * 4.3 + 3.) * .15 + noise(p * 8.7) * .1; }
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
    float luma(vec3 c) { return dot(c, vec3(.25, .65, .1)); }
    vec2 out_(vec2 P) { return vec2(P.x / 1080., (P.y - 60.) / 1440.); }     // a place on the frame, in the pictures of the pane
  `;
