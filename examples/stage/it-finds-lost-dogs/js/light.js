// The light behind the words: folds of colour that flow, drawn by a small WebGL2 shader. power 0 to 1 is how awake the room is, mood 0 is warm, 1 is fresh.
const lamp = document.createElement("canvas"); [lamp.width, lamp.height] = innerHeight > innerWidth ? [540, 960] : [960, 540]; const gl = lamp.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
const tint = (c) => `vec3(${[1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255).toFixed(4))})`, [W0, W1, D0, D1] = BORED.light.map(tint), [F0, F1, S0, S1] = AWAKE.light.map(tint);
const SHADER = `#version 300 es
precision highp float; uniform float t, power, mood, kick; out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fold(vec2 p) { return noise(p) * .62 + noise(p * 2.03 + 7.) * .28 + noise(p * 4.1 + 3.) * .1; }
void main() {
  vec2 p = gl_FragCoord.xy / vec2(${lamp.width}., ${lamp.height}.); p.x = (p.x - .5) * ${innerHeight > innerWidth ? "1." : "1.78"}; vec2 q = vec2(p.x * 1.15 + .25 * sin(t * .5 + p.y * 2.4), p.y * .8 - t * .16);
  float a = fold(q + 1.4 * fold(q * .9 + t * .13)), c = fold(q * vec2(1.7, .8) + vec2(4. - t * .11, t * .2)); // folds of silk, bent by other folds
  float edge = pow(1. - abs(a * 2. - 1.), 3.2), veil = smoothstep(.34, .82, c), height = smoothstep(.12, 1.05, p.y + .16 * sin(p.x * 2.2 + t * .6));
  vec3 warm = mix(${W0}, ${W1}, veil), deep = mix(${D0}, ${D1}, a), fresh = mix(${F0}, ${F1}, veil), sea = mix(${S0}, ${S1}, a * .8);
  vec3 hue = mix(mix(deep, warm, edge * .8 + veil * .35), mix(sea, fresh, edge * .8 + veil * .35), mood);
  float glow = (edge * .95 + veil * .55) * height * (.16 + 1.05 * power) * (1. + .22 * kick); vec3 col = vec3(.039, .024, .07) + mix(vec3(dot(hue, vec3(.3, .5, .2))) * vec3(.5, .55, .9), hue, smoothstep(.0, .4, power)) * glow;
  col = 1. - exp(-1.55 * col); col += (hash(gl_FragCoord.xy + fract(t) * 91.) - .5) * .022; o = vec4(col, 1.);
}`;
const make = (kind, text) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, prog = gl.createProgram();
gl.attachShader(prog, make(gl.VERTEX_SHADER, "#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }")); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, SHADER)); gl.linkProgram(prog); gl.useProgram(prog); gl.viewport(0, 0, lamp.width, lamp.height);
const knob = Object.fromEntries(["t", "power", "mood", "kick"].map((n) => [n, gl.getUniformLocation(prog, n)])); function light(t, power, mood, kick) { gl.uniform1f(knob.t, t); gl.uniform1f(knob.power, power); gl.uniform1f(knob.mood, mood); gl.uniform1f(knob.kick, kick); gl.drawArrays(gl.TRIANGLES, 0, 3); return lamp; }
