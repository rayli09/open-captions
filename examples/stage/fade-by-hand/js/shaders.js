// ---------------------------------------------------------------- the set: one room photographed three times, by its bulb, by the dawn and by the sun

const SET = `
    uniform sampler2D night, dawn, sunrise; uniform float on, bulb, t, seed;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return v; }
    vec3 kelvin(float k) { k /= 100.; vec3 c = vec3(1., clamp((99.47 * log(k) - 161.1) / 255., 0., 1.), k <= 19. ? 0. : clamp((138.5 * log(k - 10.) - 305.) / 255., 0., 1.)); return pow(c, vec3(2.2)); }
    // Light adds up, but only as light: every picture is first turned back into it.
    vec3 light_(sampler2D it) { return pow(texture(it, at).rgb, vec3(2.2)); }
    void main() {
      // Half on the desk is a quarter of the light; a dimmed filament glows redder.
      float light = on * on, dim = mix(.45, .2, on) * bulb / .45, cool = max(light, .004); vec2 pane = smoothstep(vec2(.246, .12), vec2(.25, .13), at) * smoothstep(vec2(.42, .60), vec2(.416, .59), at); float glass = pane.x * pane.y;
      vec3 red = kelvin(3200. * pow(cool, .124)) / kelvin(3200.); red /= dot(red, vec3(.35, .55, .1)) * .6 + .4; red = mix(red, vec3(1), .55 * smoothstep(.45, .1, at.y) * glass);
      vec3 sun = light_(sunrise) * red * light * mix(vec3(1.46, 1.2, .90), vec3(1.18, 1.12, 1.08), glass);
      // The air is not still: haze drifts through the beam, and a little dust.
      float beam = smoothstep(.40, .47, at.x) * smoothstep(.86, .66, at.x) * smoothstep(.10, .24, at.y) * smoothstep(.90, .70, at.y); vec2 q = at * vec2(16. / 9., 1.);
      sun *= 1. + .55 * beam * (fbm(q * 3.1 + vec2(-t * .05, t * .035)) - .47);
      for (int i = 0; i < 34; i++) { float n = float(i); vec2 m = vec2(.44 + .34 * hash(vec2(n, 1.)), .24 + .50 * hash(vec2(n, 2.))) + .012 * vec2(sin(t * .21 + n * 2.), cos(t * .17 + n * 3.)) + vec2(.0016, .0011) * t; float far = hash(vec2(n, 3.)), size = mix(.0011, .0026, far); sun += vec3(1., .80, .52) * light * mix(.16, .05, far) * smoothstep(size, size * .3, length((at - m) * vec2(16. / 9., 1.))) * smoothstep(-.02, .06, m.y - .16 - (m.x - .44) * .62); }
      vec3 c = sun + light_(dawn) * mix(vec3(1.5, .72, .62), vec3(1), min(1., on * 2.)) * 1.15 * on * (1. - light) + light_(night) * mix(dim * dim, .35 + .65 * dim, glass) * (1. - light);
      float most = max(c.r, max(c.g, c.b)); if (most > .8) c *= (.8 + .2 * (1. - exp(-(most - .8) / .2))) / most;
      colour = vec4(pow(max(c, 0.), vec3(1. / 2.2)) + (hash(at * 1931. + seed) - .5) * .022, 1);
    }`;
