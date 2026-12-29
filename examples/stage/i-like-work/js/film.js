// Old office film, printed in two inks. Each phrase is punched on a label maker and stuck on what it is about.
await document.fonts.load("700 60px Tape");
const clamp = (x) => Math.min(1, Math.max(0, x)), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const paint = stage.shader(document.getElementById("print"), `
  uniform sampler2D plate; uniform vec3 ink; uniform float zoom, cx, cy;
  float dots(vec2 p, float a, float size, float v) { float c = cos(a), s = sin(a); vec2 q = mat2(c, -s, s, c) * p / size; vec2 g = fract(q) - .5; float r = length(g); float want = sqrt(clamp(v, 0., 1.)) * .74; return smoothstep(want + .07, want - .07, r) * step(.012, v); }
  float light(vec2 p) { return dot(texture(plate, p).rgb, vec3(.333)); }
  void main() {
    vec2 p = (at - vec2(cx, cy)) / zoom + vec2(cx, cy); float l = light(p); vec2 px = at * vec2(1080., 1920.);
    float a = dots(px, .785, 11., smoothstep(.92, .12, l)), b = dots(px, .26, 11., smoothstep(.40, .02, l) * 1.35);
    vec3 paper = vec3(.965, .925, .85); vec3 c = mix(paper, ink, a * .96); c = mix(c, c * vec3(.10, .08, .13), b); colour = vec4(c, 1.); }`);
const SMALL = "ilI.,’'j-", BIG = "mwMW";
const labels = LABELS.map(([cue, say, x, y, tilt, size, c]) => ({ cue, say, x, y, tilt, size, c })); let from = 0;
for (const l of labels) { l.at = stage.cue(l.cue, from); from = l.at + .01; const words = l.say.split(" "), said = stage.words.filter((w) => w.start >= l.at - .02);
  l.el = document.createElement("div"); l.el.className = "tape"; l.el.ariaLabel = l.say; l.el.innerHTML = "<div><p></p></div>"; const p = l.el.querySelector("p"); l.times = [];
  words.forEach((w, i) => { const s = said[i], up = w.toUpperCase(); [...(i ? " " : ""), ...up].forEach((ch, k, all) => { const b = document.createElement("b"); b.textContent = ch === " " ? "\u00a0" : ch; b.className = ch === " " ? "_" : SMALL.toUpperCase().includes(ch) || SMALL.includes(ch) ? "i" : "MW".includes(ch) ? "w" : ""; p.append(b); l.times.push(s.start - .03 + k / all.length * Math.min(.22, s.end - s.start)); }); });
  l.el.style.cssText = `left:${l.x}px;top:${l.y}px;font-size:${l.size}px;--c:${l.c};transform:rotate(${l.tilt}deg)`; document.body.append(l.el); l.wide = [0, ...[...p.children].map((b) => b.offsetLeft + b.offsetWidth)]; l.full = p.offsetWidth; const max = 1010 - Math.max(0, l.x - 20); if (Math.abs(l.tilt) < 45 && l.full > max) { l.fit = max / l.full; } else l.fit = 1; }
const shotAt = (t) => SHOTS.findLastIndex(([s]) => t >= s - .001);
labels.forEach((l) => { l.shot = shotAt(l.at + .05); l.gone = SHOTS[l.shot + 1]?.[0] ?? 1e9; l.box = l.el.firstChild; });
const M = document.getElementById("marks").getContext("2d");
function print(x, y, a, k, c) { M.save(); M.translate(x, y); M.rotate(a); M.scale(k, k); M.strokeStyle = c; M.lineWidth = 7; M.lineCap = "round"; for (let i = 0; i < 9; i++) { const r = 12 + i * 13; M.setLineDash([40 + i * 23, 9, 70 + i * 11, 14]); M.lineDashOffset = i * 31; M.beginPath(); M.ellipse(Math.sin(i) * 3, i * 2, r * .72, r, .1, i > 5 ? 2.5 : 0, i > 5 ? 7 : 6.28); M.stroke(); } M.restore(); }
stage.draw((t) => {
  const s = shotAt(t), on = t - SHOTS[s][0], end = (SHOTS[s + 1]?.[0] ?? stage.duration) - SHOTS[s][0];
  paint({ plate: stage.image("plate"), ink: rgb(SHOTS[s][1]), zoom: 1.02 + .07 * on / end, cx: .5, cy: .45 });
  M.clearRect(0, 0, 1080, 1920);
  if (s === 10) for (let i = 0; i < 9; i++) { const a = 24.0 + i * .17; if (t > a) print([200, 820, 520, 240, 900, 620, 140, 760, 420][i], [330, 260, 620, 820, 760, 1010, 1130, 1180, 230][i], i * 1.3, 1.1 + (i % 3) * .3, "#17171add"); }
  if (s === 9) { const [a, b, year] = DRAWERS; for (let i = 0; i < 12; i++) { const at = a + i * (b - a) / 13; if (t < at) continue; const x = 500 + (i % 3) * 190 + (i * 37 % 23), y = 700 + Math.floor(i / 3) * 215 + (i * 53 % 31); M.save(); M.translate(x, y); M.rotate(Math.sin(i * 5) * .09); M.shadowColor = "#0008"; M.shadowBlur = 8; M.shadowOffsetY = 5; M.fillStyle = i % 2 ? "#17171a" : "#c4161c"; M.fillRect(-84, -34, 168, 68); M.shadowBlur = M.shadowOffsetY = 0; M.fillStyle = "#fff4"; M.fillRect(-84, -34, 168, 6); M.fillStyle = "#fbfbf4"; M.font = "700 46px Tape"; M.textAlign = "center"; M.fillText(String(year + i * 5), 0, 17); M.restore(); } }
  for (const l of labels) { const show = t >= l.times[0] && t < l.gone && l.shot === s; l.el.style.display = show ? "" : "none"; if (!show) continue; const n = l.times.filter((x) => t >= x).length, done = n === l.times.length, u = clamp((t - l.times.at(-1)) / .12), jolt = n && !done ? (Math.floor(t * 24) % 2 ? 2 : 0) : 0; l.box.style.width = (done ? l.full : l.wide[n] + l.size * .3) + "px"; l.el.style.transform = `translate(${jolt}px,${done ? 0 : -6}px) rotate(${l.tilt + (done ? 0 : -1.2)}deg) scale(${l.fit * (done ? 1 + .07 * (1 - u) : 1.05)})`; }
});
