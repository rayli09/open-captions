// ---------------------------------------------------------------- the one who talks
// A stick of butter on a shelf in a fridge, worked out ray by ray: a handful of rounded boxes and balls, bent a little by noise.
// `open` is the fridge door (the light), `cut` how far the slice has come away, `melt` how soft it is, `dark` puts the lamp out.
const PAT = `${HEAD}
  in vec2 at; out vec4 colour; uniform vec2 size; uniform float t, open, cut, fall, melt, dark, talk, wide, jump, near, blink, up, blade;
  float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
  float stick(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
  float join(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
  mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  // The body stands on y = 0; the front, where the face is, looks to +z. The slice comes off on its left.
  vec3 body(vec3 p) { p.y -= jump; p.xz = turn(.42 + .05 * sin(t * 1.7)) * p.xz; p.xy = turn(.045 * sin(t * 5.2) * talk) * p.xy; float sq = 1. + .035 * sin(t * 10.4) * talk; p.y /= sq; return p; }
  vec2 less(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
  float wob(vec3 p) { return .018 * (noise(p.xy * 5. + p.z * 3.) + noise(p.zy * 4. + p.x * 5.) - 1.); }
  vec2 scene(vec3 p) { // distance, and what it is: 1 butter, 2 dark, 3 shelf, 4 walls, 5 things in the fridge, 6 blade, 7 white of an eye
    vec2 d = vec2(p.y + .02, 3.); d = less(d, vec2(5.2 - abs(p.x), 4.)); d = less(d, vec2(p.z + 3.2, 4.)); d = less(d, vec2(4.4 - p.y, 4.));
    if (p.z > -1.1) d = less(d, vec2(p.z + 1.3, 4.)); else { d = less(d, vec2(box(p - vec3(-3.1, 1.25, -2.0), vec3(.62, 1.25, .5), .14), 5.)); d = less(d, vec2(min(length((p - vec3(2.75, .55, -2.0))) - .56, length(p - vec3(3.75, .42, -1.75)) - .43), 5.1)); d = less(d, vec2(max(length(p.xz - vec2(-1.45, -2.2)) - .42, abs(p.y - .7) - .72) - .05, 5.2)); d = less(d, vec2(box(p - vec3(1.0, .34, -2.3), vec3(.75, .36, .42), .08), 5.3)); }
    vec3 q = body(p); float w = wob(q); float low = smoothstep(1.2, 0., q.y) * melt;
    if (blade < 3.) { vec3 k = q - vec3(-.37, blade + 3.75, .0); d = less(d, vec2(box(k, vec3(.02, 3., .66), .018), 6.)); }
    vec3 a = q - vec3(.17, .86 - .05 * melt, 0); float main_ = box(a, vec3(.53 + .10 * low, .74, .50 + .10 * low), .07 + .05 * melt) + w; float whole = box(q - vec3(0, .86 - .05 * melt, 0), vec3(.70 + .10 * low, .74, .50 + .10 * low), .07 + .05 * melt) + w; float b = cut > 0. ? main_ : whole;
    if (cut > 0.) { vec3 s = q - vec3(-.53 - .30 * cut, 0, .0); s.xy = turn(-fall * 1.42) * s.xy; s -= vec3(0, .86, 0); d = less(d, vec2(box(s, vec3(.165, .74, .50), .05) + w, 1.)); }
    for (float i = -1.; i < 2.; i += 2.) { b = join(b, stick(q, vec3(.17 + i * .24, .16, .05), vec3(.17 + i * .26, .05, .16), .085), .08); float lift = up * (.55 + .1 * sin(t * 13. + i)); vec3 sh = vec3(.17 + i * .50 - (i < 0. && cut <= 0. ? .36 : 0.), .78, .18); b = join(b, stick(q, sh, sh + vec3(i * .25, -.20 + lift, .16), .075), .07); }
    b = min(b, max(length(q.xz) - 1.05 * melt - .0, abs(q.y) - .02 * melt) + 9. * step(melt, .01)); d = less(d, vec2(b, 1.));
    float shut = mix(1., .08, blink); for (float i = -1.; i < 2.; i += 2.) { vec3 e = q - vec3(.17 + i * .19, 1.13, .515 + .06 * low); d = less(d, vec2((length(e / vec3(.075, .10 * shut * wide, .045)) - 1.) * .04, 2.)); d = less(d, vec2(length(e - vec3(-.022, .035 * shut, .042)) - .020 * shut, 7.)); }
    float say = talk * (.35 + .65 * abs(sin(t * 15.) * sin(t * 6.3 + 1.))); vec3 m = q - vec3(.17, .87, .52 + .06 * low); d = less(d, vec2((length(m / vec3(.075 + .03 * (wide - 1.), .018 + .085 * max(say, (wide - 1.) * 1.4), .04)) - 1.) * .022, 2.));
    return d; }
  vec3 slope(vec3 p) { vec2 e = vec2(.0015, -.0015); return normalize(e.xyy * scene(p + e.xyy).x + e.yyx * scene(p + e.yyx).x + e.yxy * scene(p + e.yxy).x + e.xxx * scene(p + e.xxx).x); }
  void main() {
    vec2 s = (at - .5) * vec2(size.x / size.y, 1.); float in_ = near; vec3 eye = mix(vec3(-.5, 1.55, 9.2), vec3(.12, 1.18, 4.1), in_) + vec3(.03 * sin(t * .9), .02 * sin(t * 1.3), 0), aim = mix(vec3(0, 1.35, 0), vec3(.02, .80, 0), in_), z = normalize(aim - eye), x = normalize(cross(z, vec3(0, 1, 0))), y = cross(x, z), d = normalize(z * 1.55 + x * s.x + y * s.y);
    float r = 2.; vec2 h = vec2(0); for (int i = 0; i < 90; i++) { h = scene(eye + d * r); if (h.x < .0012 * r || r > 24.) break; r += h.x * .9; }
    vec3 p = eye + d * r, n = slope(p), lamp = vec3(1.4, 3.9, 1.7), l = normalize(lamp - p), v = -d; float far = length(lamp - p), k = max(0., dot(n, l)), sh = 1.; { float a = .04; for (int i = 0; i < 26; i++) { float q = scene(p + l * a).x; sh = min(sh, .5 + .5 * q / (a * .11)); if (sh < 0. || a > far) break; a += clamp(q, .03, .3); } sh = clamp(sh, 0., 1.); sh *= sh * (3. - 2. * sh); }
    float ao = 1.; for (int i = 1; i < 5; i++) { float a = .07 * float(i); ao -= (a - scene(p + n * a).x) * .9 / float(i); } ao = clamp(ao, .15, 1.);
    float light = k * sh * 11. / (far * far + 2.), sky = .5 + .5 * n.y; vec3 c; int w = int(h.y + .05); float own = h.y - float(w);
    if (w == 1) { vec3 deep = vec3(.86, .50, .09), gold = vec3(1., .79, .29), pale = vec3(1., .93, .62); float lit = clamp(light * .95 + .20 * sky * ao, 0., 1.); lit += .10 * (1. - abs(dot(n, v))); c = lit < .5 ? mix(deep * .75, gold, lit * 2.) : mix(gold, pale, min(1., lit * 2. - 1.)); c *= mix(vec3(.72, .48, .24), vec3(1), ao); vec3 hv = normalize(l + v); c += vec3(1., .96, .85) * pow(max(0., dot(n, hv)), mix(40., 160., melt)) * mix(.22, .7, melt) * sh; vec3 q = body(p); if (cut > 0. && q.x < -.35 && n.x < -.6) c *= vec3(1.02, 1.0, .92); }
    else if (w == 2) { c = vec3(.10, .045, .02) * (.4 + light) + .5 * pow(max(0., dot(n, normalize(l + v))), 60.); }
    else if (w == 7) c = vec3(1.);
    else if (w == 6) c = mix(vec3(.34, .40, .46), vec3(.95, .97, 1.), smoothstep(-.4, .9, dot(reflect(d, n), normalize(vec3(.3, .7, .5))))) * (.5 + .6 * light);
    else if (w == 3) { float g = smoothstep(.03, .0, abs(fract(p.x * 2.6) - .5)) * step(p.z, 5.); c = vec3(.66, .79, .86) * (light * 1.0 + .22 * ao * sky) * (1. - .28 * g); vec3 m = reflect(d, n); float rr = .05; vec2 hh = vec2(9); for (int i = 0; i < 34; i++) { hh = scene(p + m * rr + n * .02); if (hh.x < .01 || rr > 5.) break; rr += hh.x; } if (hh.x < .02 && int(hh.y + .05) == 1) c += vec3(1., .74, .24) * .26 * exp(-rr * 1.1); }
    else if (w == 4) { c = vec3(.70, .82, .90) * (light * .95 + .24 * ao); c *= 1. - .10 * smoothstep(.05, .0, abs(fract(p.y * 1.05 + .1) - .5)); }
    else { vec3 own_ = own < .05 ? (p.y > 1.7 ? vec3(.16, .33, .80) : vec3(.95, .95, .93)) : own < .15 ? vec3(.86, .13, .08) : own < .25 ? (p.y > 1.25 ? vec3(.92, .78, .22) : vec3(.55, .74, .30)) : vec3(.92, .56, .60); c = own_ * (light * 1.05 + .24 * ao) + .25 * pow(max(0., dot(n, normalize(l + v))), 50.) * sh; }
    c *= mix(.0, 1., open) ; float spot = exp(-dot(p - vec3(0, .8, 0), p - vec3(0, .8, 0)) * .55); c *= mix(1., spot * (w == 1 || w == 2 || w == 7 ? 1.1 : .16), dark); c = c / (1. + .22 * c); c *= 1. - .45 * dot(at - .5, at - .5) * 2.; colour = vec4(pow(clamp(c, 0., 1.), vec3(.88)), 1);
  }`;

function talker(width = 1280) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height: width * 9 / 16 }), gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
  const make = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, FLAT)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, PAT)); gl.linkProgram(p); gl.useProgram(p); gl.uniform2f(gl.getUniformLocation(p, "size"), canvas.width, canvas.height);
  return { canvas, draw(look) { for (const [k, v] of Object.entries({ t: 0, open: 1, cut: 0, fall: 0, melt: 0, dark: 0, talk: 0, wide: 1, jump: 0, near: 1, blink: 0, up: 0, blade: 9, ...look })) gl.uniform1f(gl.getUniformLocation(p, k), v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.finish(); } };
}
