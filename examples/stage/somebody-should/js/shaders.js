const NOISE = `
    const float PI = 3.14159265;
    float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec2 h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
    float fbm(vec2 p, int n) { float s = 0., a = .5, k = 0.; for (int i = 0; i < n; i++) { s += a * noise(p); k += a; a *= .5; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; } return s / k; }
    vec4 cells(vec2 p) { vec2 i = floor(p), who; float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = i + vec2(x, y), q = c + .05 + .9 * h2(c) - p; float d = length(q); if (d < a) { b = a; a = d; who = c; } else if (d < b) b = d; } return vec4(a, b - a, who); }
    float S(float a, float b, float x) { x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }
    mat2 rot(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }`;
// one lamp, one window that shows in what is wet, one cool wall opposite
const ROOM = `
    vec3 room(vec3 d, float r) { float w = .03 + r * .9; vec2 q = vec2(dot(d, normalize(vec3(.76, .65, 0.))), dot(d, normalize(vec3(.35, -.42, .84)))); float front = S(-.1, .3, dot(d, vec3(-.52, .58, .63)));
      float win = S(-.27 - w, -.27 + w, q.x) * S(.27 + w, .27 - w, q.x) * S(.02 - w, .02 + w, q.y) * S(.50 + w, .50 - w, q.y) * front; win *= 1. - .8 * S(.03 + w * .2, .0, abs(q.x)) * S(.6, .0, r) ;
      float strip = S(.10 + w, .02, abs(d.x * .8 + d.y * .35 - .62)); return wall * (.35 + .65 * S(-.8, .9, d.y - d.x * .3)) + win * light * .34 + strip * wall * 3.2; }`;
