const TOOLS = `
    float hash(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { const mat2 turn = mat2(1.7, 1.2, -1.2, 1.7); float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = turn * p + 7.; a *= .5; } return v / .94; }
    mat2 spin(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
    float bar(float x, float wide, float blur) { return smoothstep(wide + blur, wide - blur, abs(x)); }
    // Hairs and crumbs, as they lie on everything.
    float dirt(vec2 p) {
      float d = 0.; for (int i = 0; i < 2; i++) { vec2 r = p + float(i) * 531., c = floor(r / 150.), o = r - (c + .2 + .6 * vec2(hash(c + 4.), hash(c + 9.))) * 150.; if (hash(c + 1.) > .4) continue; float a = 6.28 * hash(c + 3.); o = spin(a) * o; o.y += .02 * (hash(c + 7.) - .3) * o.x * o.x; d = max(d, smoothstep(1.3, .3, abs(o.y)) * smoothstep(22. * hash(c + 5.), 3., abs(o.x)) * .8); }
      vec2 c = floor(p / 23.), o = p - (c + .2 + .6 * vec2(hash(c + 14.), hash(c + 19.))) * 23.; return max(d, step(.8, hash(c + 21.)) * smoothstep(.4, -.6, length(o) - 1.7 * hash(c + 25.)));
    }`;
