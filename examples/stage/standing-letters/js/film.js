const { width, height, fps } = stage;
const at = (frame) => frame / fps;
// What stands there, from which frame, and how tall its letters are.
const words = [["WE", 7, 1.2], ["HOPE YOU", 16, 1.05], ["ENJOY IT.", 22, 1.05], ["HELL", 41, 1.4], ["YEAH.", 48, 1.4]];
const back = 72;

const gl = set.getContext("webgl2", { preserveDrawingBuffer: true });
set.width = width; set.height = height;
gl.getExtension("EXT_color_buffer_float");
const build = (code) => {
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.FRAGMENT_SHADER, code],
    [gl.VERTEX_SHADER, "#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }"]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, text.trim()); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program); gl.useProgram(program);
  const give = (name, ...v) => gl[`uniform${v.length}f`](gl.getUniformLocation(program, name), ...v);
  give.use = () => gl.useProgram(program);
  give.sampler = (name, unit) => gl.uniform1i(gl.getUniformLocation(program, name), unit);
  return give;
};
const texture = (unit, wrap, fill, least = gl.LINEAR) => {
  const made = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, made);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, least); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  fill();
  return made;
};
const shoot = build(camera.textContent), develop = build(film.textContent);
shoot.use(); shoot.sampler("board", 1); shoot.sampler("skin", 2);
develop.use(); develop.sampler("light", 3); develop.sampler("guides", 4);
// The camera writes here: light far brighter than a screen, and what it fell on.
const negative = gl.createFramebuffer(), room = () => gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA16F, width, height);
const light = texture(3, gl.CLAMP_TO_EDGE, room, gl.LINEAR_MIPMAP_LINEAR), guides = texture(4, gl.CLAMP_TO_EDGE, room);
gl.bindFramebuffer(gl.FRAMEBUFFER, negative);
[light, guides].forEach((made, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, made, 0));
gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

// Squared distance to the nearest zero, along one line of cells (Felzenszwalb).
function sweep(line) {
  const n = line.length, from = [0], edge = [-1e9, 1e9], out = new Float32Array(n);
  let k = 0;
  for (let q = 1; q < n; q++) {
    let s;
    while ((s = (line[q] + q * q - line[from[k]] - from[k] ** 2) / (2 * (q - from[k]))) <= edge[k]) k--;
    from[++k] = q; edge[k] = s; edge[k + 1] = 1e9;
  }
  for (let q = 0, i = 0; q < n; q++) { while (edge[i + 1] < q) i++; out[q] = (q - from[i]) ** 2 + line[from[i]]; }
  return out;
}
// How far each dot is from the shape whose edge runs where `cover` is a half.
function distance(cover, w, h) {
  const cells = Float32Array.from(cover, (c) => c > 0 ? Math.max(0, .5 - c) ** 2 : 1e8);
  for (let x = 0; x < w; x++) sweep(Float32Array.from({ length: h }, (_, y) => cells[y * w + x])).forEach((v, y) => { cells[y * w + x] = v; });
  for (let y = 0; y < h; y++) cells.set(sweep(cells.slice(y * w, y * w + w)), y * w);
  return cells.map(Math.sqrt);
}

const DOTS = 340, PAD = .12;   // texture dots for one unit of the set, and air around a word
function solid(text, tall) {
  const ink = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  const font = `900 ${tall * DOTS / .7}px Montserrat`;
  ink.font = font; ink.letterSpacing = `${-.02 * tall * DOTS}px`;
  const w = Math.ceil(ink.measureText(text).width + 2 * PAD * DOTS), h = Math.ceil((tall + 2 * PAD) * DOTS);
  ink.canvas.width = w; ink.canvas.height = h;
  ink.font = font; ink.letterSpacing = `${-.02 * tall * DOTS}px`;
  ink.setTransform(1, 0, 0, -1, 0, 0);             // the set's up is the texture's up
  ink.fillText(text, PAD * DOTS, 0);
  const pixels = ink.getImageData(0, 0, w, h).data;
  const cover = Float32Array.from({ length: w * h }, (_, i) => pixels[i * 4 + 3] / 255);
  const outside = distance(cover, w, h), within = distance(cover.map((c) => 1 - c), w, h);
  return { w: w / DOTS, h: h / DOTS, map: texture(0, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0,
    gl.R16F, w, h, 0, gl.RED, gl.FLOAT, outside.map((v, i) => (v - within[i]) / DOTS))) };
}

// The floor: a whiteboard with a plan drawn on it, over what is left of older plans.
function plan() {
  const board = new OffscreenCanvas(4000, 4000).getContext("2d"), old = new OffscreenCanvas(4000, 4000).getContext("2d"), some = (n) => Math.random() * n;
  let ink = old;
  for (const pen of [old, board]) pen.lineCap = pen.lineJoin = "round";
  // A marker: the line wobbles, runs dry along its length and pools where it stops.
  const line = (colour, wide, level, ...p) => {
    ink.strokeStyle = ink.fillStyle = colour;
    const q = p.map((v) => v + some(14) - 7);
    for (let i = 2; i < q.length; i += 2) {
      const [x, y, u, v] = q.slice(i - 2, i + 2), steps = Math.ceil(Math.hypot(u - x, v - y) / 24), bow = some(10) - 5;
      for (let k = 0; k < steps; k++) {
        const a = k / steps, b = (k + 1) / steps, sag = (n) => bow * 4 * n * (1 - n);
        ink.globalAlpha = level * (.72 + .28 * Math.sin(k * 1.1 + i) ** 2 - (a > .7 ? some(.25) : 0)); ink.lineWidth = wide * (.85 + some(.25));
        ink.beginPath(); ink.moveTo(x + (u - x) * a, y + (v - y) * a + sag(a)); ink.lineTo(x + (u - x) * b, y + (v - y) * b + sag(b)); ink.stroke();
      }
      ink.globalAlpha = level; ink.beginPath(); ink.arc(u, v, wide * .62, 0, 7); ink.fill();
    }
  };
  const scrawl = (colour, wide, level, x, y, long) => {               // writing, from too far to read
    const p = []; for (let at = 0; at < long; at += 9 + some(7)) p.push(x + at, y + (p.length % 4 ? 13 : -13) * (.4 + some(.8)));
    if (p.length > 2) { ink.strokeStyle = colour; ink.lineWidth = wide; ink.globalAlpha = level; ink.beginPath(); for (let i = 0; i < p.length; i += 2) ink.lineTo(p[i], p[i + 1]); ink.stroke(); }
  };
  const chart = (level, wide, shift) => {
    for (let row = 0; row < 11; row++) for (let column = 0; column < 11; column++) {
      const x = 90 + column * 360 + shift, y = 90 + row * 360 + shift, colour = (row * 3 + column * 5) % 7 === 0 ? "#c8322c" : "#23489c";
      line(colour, wide, level, x, y, x + 240, y, x + 240, y + 210, x, y + 210, x, y);
      for (let i = 0; i < 3; i++) scrawl(colour, wide * .62, level, x + 35, y + 55 + i * 50, 70 + some(110));
      if (row % 2) line(colour, wide, level, x + 250, y + 100, x + 345, y + 100, x + 320, y + 80, x + 345, y + 100, x + 320, y + 122);
      else line(colour, wide, level, x + 120, y + 220, x + 120, y + 345, x + 98, y + 318, x + 120, y + 345, x + 142, y + 318);
    }
  };
  chart(.13, 12, 170); chart(.08, 13, -95);
  ink = board; ink.fillStyle = "rgb(226 226 222)"; ink.fillRect(0, 0, 4000, 4000);
  ink.filter = "blur(3px)"; ink.drawImage(old.canvas, 0, 0); ink.filter = "none";
  for (let i = 0; i < 170; i++) {                  // where it was wiped: each pass a band of fine streaks
    const x = some(4000), y = some(4000), lift = 60 + some(120), long = 380 + some(300), tone = i % 5 ? "70 84 120" : "150 60 60";
    for (let k = -60; k < 60; k += 5) { ink.globalAlpha = some(.07); ink.strokeStyle = `rgb(${tone})`; ink.lineWidth = 2 + some(5);
      ink.beginPath(); ink.moveTo(x + some(40), y + k); ink.quadraticCurveTo(x + long / 2, y + k - lift, x + long - some(60), y + k * .9); ink.stroke(); }
  }
  chart(1, 9, 0);
  for (let i = 0; i < 900; i++) {                  // scratches, and crumbs off the eraser
    const x = some(4000), y = some(4000), a = some(6.3), long = 20 + some(1) ** 4 * 500;
    ink.globalAlpha = .1 + some(.3); ink.strokeStyle = i % 3 ? "#8d8f94" : "#fff"; ink.lineWidth = .8 + some(.8);
    ink.beginPath(); ink.moveTo(x, y); ink.quadraticCurveTo(x + Math.cos(a) * long * .5, y + Math.sin(a) * long * .5 + some(16), x + Math.cos(a) * long, y + Math.sin(a) * long); ink.stroke();
  }
  ink.fillStyle = "#2b2c33";
  for (let i = 0; i < 5200; i++) { ink.globalAlpha = .25 + some(.6); ink.beginPath(); ink.ellipse(some(4000), some(4000), .8 + some(1) ** 5 * 7, .7 + some(1.6), some(3), 0, 7); ink.fill(); }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink.canvas);
}
texture(1, gl.REPEAT, plan);

// The tile of wear. It repeats without a seam, as its noise does.
const skin = Object.assign(document.createElement("canvas"), { width: 2048, height: 2048 });
stage.shader(skin, `
    float hash(vec2 p) { uvec2 q = uvec2(ivec2(p) + 4096) * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return float(q.x ^ (q.x >> 16u)) / 4294967295.; }
    float noise(vec2 p, vec2 n) { p *= n; vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(mod(i, n)), hash(mod(i + vec2(1, 0), n)), f.x), mix(hash(mod(i + vec2(0, 1), n)), hash(mod(i + 1., n)), f.x), f.y); }
    float fbm(vec2 p, vec2 n) { float v = 0., a = .5; for (int i = 0; i < 7; i++) { v += a * noise(p, n); n *= 2.; p += .37; a *= .5; } return v; }
    void main() {
      float chips = .55 * fbm(at, vec2(9)) + .45 * fbm(at + .5, vec2(46)), hands = fbm(at, vec2(5)) * .6, scrape = 0.;
      for (int i = 0; i < 44; i++) {                                 // fingers, four at a time, and what they knocked it on
        float n = float(i / 4), k = float(i % 4), a = 6.3 * hash(vec2(n, 1)) ; vec2 o = at - vec2(hash(vec2(n, 2)), hash(vec2(n, 3))) - (k - 1.5) * .017 * vec2(cos(a), sin(a)); o -= floor(o + .5);
        o = mat2(cos(a), -sin(a), sin(a), cos(a)) * o; o.y -= .006 * hash(vec2(i, 4)); hands += .5 * smoothstep(1.1, .5, length(o / vec2(.0075, .0125))) * (.7 + .3 * sin(length(o + .01) * 5200.));
        vec2 s = at - vec2(hash(vec2(i, 5)), hash(vec2(i, 6))); s -= floor(s + .5); a = 6.3 * hash(vec2(i, 7)); s = mat2(cos(a), -sin(a), sin(a), cos(a)) * s; float long_ = .01 + .07 * hash(vec2(i, 8));
        scrape = max(scrape, smoothstep(.0008, .0002, abs(s.y + s.x * s.x * 2.)) * smoothstep(long_, long_ * .6, abs(s.x)));
      }
      float peel = .5 * fbm(at, vec2(18)) + .3 * noise(at, vec2(150)) + .12 * noise(at, vec2(330)) - .5 * smoothstep(.6, .7, chips) - .22 * scrape + .2;
      colour = vec4(chips + .19 * scrape, clamp(peel, 0., 1.), clamp(hands, 0., 1.), 1);
    }`)();
texture(2, gl.REPEAT, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, skin); gl.generateMipmap(gl.TEXTURE_2D); }, gl.LINEAR_MIPMAP_LINEAR);

let made;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
stage.draw(async (t) => {
  await document.fonts.load("900 40px Montserrat");
  made ??= words.map(([text, , tall]) => solid(text, tall));
  const frame = Math.floor(t * fps + 1e-4);
  const now = words.findLastIndex(([, from]) => from <= frame), cut = now >= 0 && frame < back;
  set.hidden = !cut;
  // Into the board between them, and back out onto their faces.
  const zoom = frame < back ? 1 + 3.6 * (t / at(7)) ** 3 : 1 + .3 * Math.exp(-(t - at(back)) * 14);
  plate.style.transform = `scale(${zoom})`;
  if (!cut) return;

  const creep = (t - at(7)) / at(65), land = Math.exp(-(t - at(7)) * 16);
  const eye = mix([-3.8 + 1.6 * creep, .9, 13.8 - 4.4 * creep], [0, 9, .6], land), look = mix([0, .62, 0], [0, 0, 0], land);
  shoot.use();
  shoot("eye", ...eye); shoot("look", ...look);
  shoot("focus", Math.hypot(...eye.map((v, i) => v - look[i])) - .2);
  shoot("lens", .05);
  const [front, behind] = [[1, 1], [1, 1], [1, 1], [.35, 4.5], [1.15, 1.6]][now];
  shoot("key", 62 * front, 53 * front, 41 * front); shoot("rim", 40 * behind, 41 * behind, 43 * behind);
  shoot("seed", Math.round(t * 100000) % 65536);
  shoot("size", made[now].w, made[now].h, .32, .05); shoot("which", now);
  stage.says(words[now][0]);       // its light and shadow are everywhere, so no more than when
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, made[now].map);
  gl.viewport(0, 0, width, height);
  gl.bindFramebuffer(gl.FRAMEBUFFER, negative); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.activeTexture(gl.TEXTURE3); gl.generateMipmap(gl.TEXTURE_2D);
  develop.use(); develop("frame", frame); develop("time", t);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.drawArrays(gl.TRIANGLES, 0, 3);
});
