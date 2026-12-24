const NOISE = `
    const float PI = 3.14159265;
    float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
    float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
    float n3(vec3 p) { float i = floor(p.z), f = fract(p.z); f = f * f * (3. - 2. * f); return mix(n2(p.xy + i * 37.17), n2(p.xy + (i + 1.) * 37.17), f); }
    float fbm(vec2 p) { return n2(p) * .5 + n2(p * 2.13 + 7.) * .28 + n2(p * 4.37 + 3.) * .22; }
    float fbm3(vec3 p) { return n3(p) * .55 + n3(p * 2.1 + 5.) * .28 + n3(p * 4.3 + 9.) * .17; }
    mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }`;
