// ---------------------------------------------------------------- how a dot is drawn

// Each dot is a real ball worked out per pixel: soft rubber, light from the upper left, its neighbours' shade, and a face
// painted on it that turns with the ball. No textures and no meshes.
const Z = Math.min(1, innerWidth / SW); // a small draft is drawn small, which is much faster
const dotsCanvas = Object.assign(document.getElementById("dots"), { width: Math.round(W * Z), height: Math.round(H * Z) }), gl = dotsCanvas.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true });
const NEAR = 9, MOST = 640;
const VERTEX = `#version 300 es
in vec2 corner; in vec4 place, face, look, coat; uniform float shade;
out vec2 at; flat out vec4 vplace, vface, vlook, vcoat; flat out int me;
void main() { vplace = place; vface = face; vlook = look; vcoat = coat; me = gl_InstanceID; float r = place.z; vec2 big = shade > .5 ? vec2(1.9) : vec2(1.0 + abs(place.w)) + 2. / r; at = corner * big;
  vec2 p = place.xy + at * r + (shade > .5 ? vec2(.34, .5) * r : vec2(0)); gl_Position = vec4(p.x / ${W / 2}. - 1., 1. - p.y / ${H / 2}., 0, 1); }`;
const FRAGMENT = `#version 300 es
precision highp float; in vec2 at; flat in vec4 vplace, vface, vlook, vcoat; flat in int me; uniform float shade, dusk; uniform highp sampler2D near; out vec4 color;
// place: x, y, r, squash. face: look x, look y, open, size of the mouth. look: spin, layer, kind, rush. coat: colour, alpha
void main() {
  float r = vplace.z, q = vplace.w; vec2 wide = vec2(1. + q * .55, 1. - q);
  if (shade > .5) { float d = length(at / wide); float a = smoothstep(1.55, .35, d) * .20 * vcoat.a * (1. - vlook.w); color = vec4(vec3(.16, .07, .10) * a, a); return; }
  vec2 e = at / wide; float d = length(e), px = 1. / (r * min(wide.x, wide.y) * ${Z.toFixed(4)}); float cover = clamp((1. - d) / px + .5, 0., 1.); if (cover <= 0.) discard;
  float z = sqrt(max(0., 1. - d * d)); vec3 n = normalize(vec3(e.x, -e.y, z + .0001));
  vec3 L = normalize(vec3(-.42, .74, .62)); float lit = dot(n, L), key = smoothstep(-.55, 1., lit); key = key * key * (1.6 - .6 * key);
  // Shade from whoever is close: a cone of sky is taken away by each neighbour.
  float open = 1.; for (int i = 0; i < ${NEAR}; i++) { vec4 o = texelFetch(near, ivec2(i, me), 0); if (o.w <= 0.) break; vec3 v = o.xyz - n * .98; float l = length(v); vec3 u = v / max(l, .001); float size = min(1., o.w / max(l, .35)); size *= size;
    open *= 1. - .62 * size * clamp(dot(n, u) * 1.2 + .25, 0., 1.); vec3 c = o.xyz - n; float along = dot(c, L); if (along > 0.) { float miss = length(c - L * along); open *= 1. - .5 * smoothstep(o.w * 1.15, o.w * .45, miss); } }
  vec3 base = vcoat.rgb, deep = base * base * vec3(.62, .34, .46) * .9, warm = min(vec3(1), base * 1.10 + vec3(.05, .055, .03));
  float level = key * mix(.35, 1., open); vec3 c = mix(deep, base, smoothstep(0., .55, level)); c = mix(c, warm, smoothstep(.55, 1., level) * .8);
  c += base * vec3(.9, .55, .5) * .16 * pow(1. - z, 2.) * smoothstep(.3, -.8, n.y) * open;                       // light thrown up by the paper
  c *= mix(.52, 1., open);
  vec3 h = normalize(L + vec3(0, 0, 1)); float shine = pow(max(0., dot(n, h)), 22.) * .13 + pow(max(0., dot(n, h)), 160.) * .16; c += shine * mix(.2, 1., open);
  float fuzz = pow(1. - z, 3.5); c = mix(c, warm + .05, fuzz * .22 * smoothstep(-.3, .8, n.y));
  // The face, painted on.
  vec3 g = normalize(vec3(vface.x, vface.y, sqrt(max(.02, 1. - dot(vface.xy, vface.xy))))); vec3 right = normalize(cross(vec3(0, 1, 0), g)), up = cross(g, right); float s = sin(vlook.x), k = cos(vlook.x); vec3 r2 = right * k + up * s; up = up * k - right * s; right = r2;
  if (dot(n, g) > .0) {
    vec2 f = vec2(dot(n, right), dot(n, up)); float p = px * 1.25, side = sign(f.x), hero = step(.5, vlook.z); vec2 half_ = mix(vec2(.088, .165), vec2(.105, .19), hero); vec2 m = vec2(abs(f.x) - mix(.27, .25, hero), f.y - .06);
    float o = vface.z, wideOpen = max(0., o - 1.); vec2 size = half_ * (1. + wideOpen * .55); float ink;
    float lid = clamp(o, 0., 1.); vec2 hs = vec2(size.x * mix(1.25, 1., lid), max(.024, size.y * lid)); float el = (length(m / hs) - 1.) * min(hs.x, hs.y);
    vec2 a = m + vec2(0., .05); float curve = abs(a.y + .02 - (a.x * a.x) * 5.5) - .021; curve = max(curve, abs(a.x) - .125); float shut = smoothstep(.22, .08, lid);
    ink = mix(clamp(.5 - el / p, 0., 1.), clamp(.5 - curve / p, 0., 1.), shut);
    vec3 eye = mix(vec3(.13, .035, .06), vec3(1., .985, .95), hero); eye *= mix(1., mix(.6, 1., open) * (.72 + .28 * key), hero); c = mix(c, eye, ink * vcoat.a);
    // A window in the eye.
    float spark = clamp(.5 - (length((f - vec2(side * mix(.27, .25, hero) - .028, .06 + size.y * .42)) / vec2(1., 1.15)) - .03) / p, 0., 1.) * (1. - shut) * lid * (1. - hero); c = mix(c, vec3(1., .96, .94), spark * .92);
    if (vface.w > .01) { vec2 q_ = f - vec2(0., -.27); float mo = (length(q_ / vec2(1., .9)) - vface.w); c = mix(c, eye, clamp(.5 - mo / p, 0., 1.)); }
  }
  c *= mix(vec3(1), vec3(.80, .74, .86), dusk); if (vlook.y > .5) c *= vec3(.62, .55, .60);
  c = mix(c, vcoat.rgb * mix(vec3(1), vec3(.80, .74, .86), dusk), vlook.w);                                  // in a rush its light and shade blur into one
  color = vec4(c * cover, cover) * vcoat.a;
}`;
const program = (() => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; })();
gl.useProgram(program);
{ const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); const a = gl.getAttribLocation(program, "corner"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); }
const DATA = new Float32Array(MOST * 16), dataBuffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dataBuffer); gl.bufferData(gl.ARRAY_BUFFER, DATA.byteLength, gl.DYNAMIC_DRAW);
["place", "face", "look", "coat"].forEach((name, i) => { const a = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(a, 1); });
const NEARS = new Float32Array(MOST * NEAR * 4), nearTexture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, nearTexture); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
const uni = (n) => gl.getUniformLocation(program, n), U = { shade: uni("shade"), dusk: uni("dusk") };
gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

// list: { x, y, r, q, look: [x, y], open, mouth, spin, layer, hero, rush, coat: [r, g, b], a }, back to front.
function drawDots(list, dusk) {
  gl.viewport(0, 0, dotsCanvas.width, dotsCanvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); list = list.filter((o) => o && o.y < H + o.r * 2.5 && o.y > -o.r * 2.5 && o.r > .5 && o.a !== 0).slice(0, MOST); if (!list.length) return; NEARS.fill(0);
  const cell = 160, grid = new Map(), key = (x, y) => Math.floor(x / cell) + 200 * Math.floor(y / cell); list.forEach((o) => { const c = key(o.x, o.y); (grid.get(c) || grid.set(c, []).get(c)).push(o); });
  list.forEach((o, i) => {
    const reach = o.r > 90 ? 2 : 1, all = []; for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) for (const p of grid.get(key(o.x + a * cell, o.y + b * cell)) || []) if (p !== o) { const dz = ((o.layer || 0) - (p.layer || 0)) * 58, d = Math.hypot(p.x - o.x, p.y - o.y, dz) - p.r - o.r; if (d < o.r * .9) all.push([d - (dz > 0 ? 25 : 0), p, dz]); }
    all.sort((a, b) => a[0] - b[0]).slice(0, NEAR).forEach(([, p, dz], k) => NEARS.set([(p.x - o.x) / o.r, -(p.y - o.y) / o.r, dz / o.r, p.r / o.r * (p.a ?? 1)], (i * NEAR + k) * 4));
    // Squashed dots keep standing where they stand.
    DATA.set([o.x, o.y + o.r * (o.q || 0) * .95, o.r, o.q || 0, o.look[0], o.look[1], o.open, o.mouth || 0, o.spin || 0, o.layer || 0, o.hero ? 1 : 0, o.rush || 0, ...o.coat, o.a ?? 1], i * 16);
  });
  gl.bindTexture(gl.TEXTURE_2D, nearTexture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NEAR, MOST, 0, gl.RGBA, gl.FLOAT, NEARS); gl.bindBuffer(gl.ARRAY_BUFFER, dataBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, DATA); gl.uniform1f(U.dusk, dusk);
  if (list.length < 330 && list.length) { gl.uniform1f(U.shade, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length); }
  gl.uniform1f(U.shade, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length);
}
