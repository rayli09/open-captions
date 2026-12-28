// The eight things people say at work, the places where Otto does them, and the camera that whips from one to the next. Everything is in metres on one
// white floor; Otto is two metres tall. A beat is 25 pictures.
const pen = film.getContext("2d"), layer = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }), g = layer.getContext("2d"), B = 25 / 60;
const ready = Promise.all([loaded, (async () => { const f = new FontFace("Gab", "url(assets/fonts/gab.woff2)", { weight: "400 900" }); await f.load(); document.fonts.add(f); })()]);
const DARK = 39, LIT = 44, VISIT = 2, ALL = 60, CARD = 65, LAST = 70, POP = 14;
// at: place on the floor; from: beat; zoom: pixels a metre; eye: middle of the picture seen from the place; say: [x, y] of the bubble; words: what is said, what is meant
const PLACES = [
  { id: "run", at: [-22.5, 2], from: 0, zoom: 150, eye: [0, -2.5], say: [0, -4.75], words: ["Hit the ground running!", "Nobody will train you."] },
  { id: "circle", at: [-7.5, 3], from: 6, zoom: 146, eye: [0, -2.5], say: [0, -4.8], words: ["Let’s circle back.", "No."] },
  { id: "pop", at: [7.5, 3], from: 11, zoom: 138, eye: [.2, -2.7], say: [-1.9, -5.75], words: ["Can you make it pop?", "I can’t say what’s wrong."] },
  { id: "needle", at: [22.5, 2], from: 16, zoom: 128, eye: [0, -3.2], say: [0, -6.55], words: ["We need to move the needle.", "Sell more."] },
  { id: "box", at: [22.5, -9.5], from: 21, zoom: 146, eye: [.6, -2.65], say: [.3, -5.1], words: ["Think outside the box.", "That idea was boring."] },
  { id: "ocean", at: [7.5, -9], from: 26, zoom: 132, eye: [-.3, -2.95], say: [-.3, -5.95], words: ["Let’s not boil the ocean.", "Do less."] },
  { id: "flag", at: [-7.5, -9], from: 30, zoom: 146, eye: [.2, -2.5], say: [-2.0, -4.75], words: ["Run it up the flagpole.", "Ask the boss."] },
  { id: "offline", at: [-22.5, -9.5], from: 35, zoom: 146, eye: [0, -2.5], say: [0, -4.8], words: ["Let’s take this offline.", "Not in front of Greg."] },
], ORDER = [7, 6, 5, 4, 3, 2, 1, 0];
const place = Object.fromEntries(PLACES.map((p) => [p.id, p])), wave = (x, f = 1) => Math.sin(x * f), hop = (u) => u > 0 && u < 1 ? 4 * u * (1 - u) : 0;
// squash that rings out after a landing at beat 0
const ring = (u, k = .3) => u < 0 ? 0 : k * Math.exp(-u * 4.5) * Math.cos(u * 13);
const press = (k) => ({ sx: 1 + k * .75, sy: 1 - k });

function text(words, x, y, size, color, weight = 800, align = "center") { g.font = `${weight} ${size * 100}px Gab`; g.letterSpacing = `${-size * 2}px`; g.fillStyle = color; g.textAlign = align; g.save(); g.translate(x, y); g.scale(.01, .01); g.fillText(words, 0, 0); g.restore(); }
const wide = (words, size, weight = 800) => { g.font = `${weight} ${size * 100}px Gab`; g.letterSpacing = `${-size * 2}px`; return g.measureText(words).width / 100; };
/** What somebody says. `k` how far it is open, `plain` 0 to 1 turns it over into what is meant. */
function bubble(x, y, [said, meant], k, plain = 0, size = .82, shown = 1) {
  if (k <= 0) return; const over = plain > .5, words = over ? meant : said, turn = 1 - .3 * hop(plain), w0 = wide(said, size) + size * 1.15, w1 = wide(meant, size) + size * 1.15, w = mix(w0, w1, soft((plain - .3) / .4)), h = size * 1.72;
  g.save(); g.translate(x, y); g.scale(k, k * turn); g.rotate(-.03 * (1 - k)); g.fillStyle = "#1a203a14"; g.beginPath(); g.roundRect(-w / 2 + .03, -h / 2 + .12, w, h, h * .46); g.fill(); g.fillStyle = over ? SUN : BLUE; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, over ? [h * .46, h * .46, h * .46, .08] : [h * .46, h * .46, .08, h * .46]); g.fill();
  const n = over ? words.length : Math.ceil(words.length * shown); wide(words, size); g.beginPath(); text(words.slice(0, n), -wide(words, size) / 2, size * .31, size, over ? INK : "#fff", 800, "left"); g.restore();
}
function scraps(x, y, u, colors, many = 26, far = 4, seed = 1) { if (u <= 0 || u > 3) return; for (let i = 0; i < many; i++) { const a = i * 2.4 + seed, v = far * (.45 + .55 * Math.abs(Math.sin(i * 7.7 + seed))), e = 1 - Math.exp(-u * 3.2); g.save(); g.translate(x + Math.cos(a) * v * e, y + Math.sin(a) * v * .8 * e + 1.5 * u * u); g.rotate(a + u * 3 * (i % 2 ? 1 : -1)); g.globalAlpha = clamp(2.4 - u * 1.2); g.fillStyle = colors[i % colors.length]; g.beginPath(); g.ellipse(0, 0, .3, .15, 0, 0, 7); g.fill(); g.restore(); } }
const puff = (x, y, r, a) => { g.globalAlpha = a; g.fillStyle = "#c9d6ea"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };

// ---------------------------------------------------------------- the eight scenes. u: beats since the scene began; v: beats since the visit in plain words began (or -1)
const SCENE = {
  run(u, v) {
    const land = 4, hit = u - land;
    if (u < 7) { const parts = ["First", "day", "at", "work."], size = 1.5; let x = -wide(parts.join(" "), size) / 2; for (const [i, w] of parts.entries()) { const k = back((u + .5 - i * .28) / .5), q = Math.max(0, hit), a = (i - 1.5) * .9; g.save(); g.translate(x + wide(w, size) / 2 + a * 5 * q, -1.9 - 22 * q); g.rotate(a * q * 1.6); if (k > 0) { g.scale(k, k); text(w, 0, 0, size, INK); } g.restore(); x += wide(w + " ", size); } }
    if (hit > 0 && u < 9) { g.strokeStyle = "#8d93a8"; g.lineWidth = .05; g.lineCap = "round"; const k = out(hit * 3); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .3, r = 1.2 + .9 * (i % 3) * .5; g.beginPath(); g.moveTo(Math.cos(a) * .8, Math.sin(a) * .16); g.lineTo(Math.cos(a + .12) * mix(.8, r * 1.2, k), Math.sin(a + .12) * .24 * mix(.8, r * 1.2, k)); g.lineTo(Math.cos(a) * mix(.8, r * 1.9, k), Math.sin(a) * .24 * mix(.8, r * 1.9, k)); g.stroke(); } }
    if (v >= 0) return otto(g, 0, 0, nod(v, { mouth: -.4 }));
    if (hit < 0) { const f = clamp((u - 3.2) / .8); if (u > 3.1) otto(g, 0, 0, { h: 9 * (1 - f * f), sx: .9, sy: 1.14, look: [0, -1], open: 1, eye: 1.12, mouth: -1 }); }
    else { const go = Math.max(0, u - 5.15), legs = back((u - 4.5) / .3); if (go < 1.1) otto(g, 1.6 * go * go, 0, legs > 0 ? { legs, step: u * 6.5, roll: .16, yaw: .5 * clamp((u - 4.5) * 4), look: [1, 0], mouth: .8, open: .4, sx: 1 + go * .2, sy: 1 - go * .1 } : { ...press(.55 * Math.exp(-hit * 5) + ring(hit, .05)), lid: .5 * Math.exp(-hit * 3), look: [0, 0], mouth: -.6 });
      for (let i = 0; i < 5; i++) if (u > 4.6 + i * .2 && u < 6.6) puff(1.6 * go * go - 1 - i * .5 - go, -.2 - i * .06, .16 + i * .04, .5); }
  },
  circle(u, v) {
    const k = soft((u - 1) / 3.3), a = Math.PI / 2 + k * Math.PI * 2, x = 3.5 * Math.cos(a), y = -1 + 1.0 * Math.sin(a); g.strokeStyle = "#a9b0c6"; g.lineWidth = .1; g.setLineDash([.32, .24]); g.beginPath(); g.ellipse(0, -1, 3.5, 1, 0, Math.PI / 2, Math.PI / 2 + Math.min(k, .9999) * Math.PI * 2); g.stroke(); g.setLineDash([]);
    if (v >= 0) return otto(g, 0, 0, nod(v, { mouth: -.8, look: [0, -.2] }));
    const busy = k > 0 && k < 1, tilt = Math.sin(a); // it goes backwards: the face looks to where it comes from
    if (u > 4.55) return otto(g, 0, 0, { yaw: .7 * clamp((u - 4.55) * 4), roll: .5 * clamp((u - 4.6) * 3), dizzy: 1, step: u * 9, mouth: -.6 });
    otto(g, x, y, { size: 1 + (y + .5) * .05, yaw: busy ? clamp(tilt * 1.1, -1, 1) * soft(k * 12) * soft((1 - k) * 12) : 0, look: busy ? [-tilt, .1] : [0, u < 1 ? .8 : 0], dizzy: k >= .97 ? 1 : 0, step: u * 9, roll: k >= .97 ? .16 * wave(u * 4) : busy ? -.16 * tilt : 0, mouth: k >= .97 ? -.9 : .5, open: busy && Math.floor(u * 2) % 2 ? .5 : 0 });
    if (busy) for (let i = 0; i < 6; i++) { const q = u - 1.25 - i * .5; if (q > 0 && q < .5) { const s = back(q / .15) * .62; g.save(); g.translate(x - 1.5 * Math.sign(x || 1), Math.max(-3.5, y - 2.3) - q * .3); g.scale(s, s); text("beep", 0, 0, .9, "#e2483d", 900); g.restore(); } }
  },
  pop(u, v) {
    const pop = POP - place.pop.from, q = u - pop, bx = 2.7, by = -.62 + .12 * wave(u * 1.7); if (v >= 0) { scatter(); return otto(g, -2.7, 0, nod(v, { mouth: -.6, look: [.6, .2] })); }
    function scatter() { for (let i = 0; i < 17; i++) { g.save(); g.translate(bx - 1 + 3.6 * Math.sin(i * 5.1), .1 + .5 * Math.sin(i * 3.3)); g.rotate(i); g.fillStyle = ["#e8283c", "#ffc22e", "#2b62f3"][i % 3]; g.beginPath(); g.ellipse(0, 0, .2, .07, 0, 0, 7); g.fill(); g.restore(); } }
    if (q < 0) { shadow(g, bx + .5, 0, 1.1, .16); g.strokeStyle = "#8d93a8"; g.lineWidth = .035; g.beginPath(); g.moveTo(bx, by - .9); g.quadraticCurveTo(bx + .2, -.8, bx - .1, 0); g.stroke(); photo(g, "balloon", bx, by, .82 * (1 + .05 * clamp((u - 2.6) * 3)), .05 * wave(u * 1.3)); }
    const jump = clamp((u - 2.35) / (pop - 2.35)), fall = clamp(q / .55), x = mix(-1.7, bx, soft(jump)), h = q < 0 ? .3 * Math.sin(jump * Math.PI / 2) : .3 * (1 - fall * fall), wind = clamp((u - 1.9) / .4) * (jump > 0 ? 0 : 1), pin = back((u - .9) / .45);
    otto(g, x, 0, { h, ...press(.16 * wind + (q > .55 ? ring(q - .55, .14) : -.08 * hop(jump))), look: q > 0 ? [0, 0] : u < .7 ? [-.6, .9] : u < 1.4 ? [.9, .5] : u < 1.9 ? [0, 0] : [.8, .8], lid: q > 0 && q < .3 ? 1 : 0, mouth: q > .5 ? 1 : .6, open: q > .7 ? .6 : 0, yaw: q > 0 ? 0 : .25 * clamp((u - .6) * 3), roll: q > .7 ? .06 * wave(u * 4) : 0 });
    if (pin > 0 && q < .02) photo(g, "pin", x, -h - 3.35 - 2.6 * (1 - pin) + .4 * wind, .42, Math.PI);
    if (q > 0) { scraps(bx, by - 2.6, q, ["#e8283c", "#ff6b76", "#ffc22e", "#2b62f3", "#e8283c"], 15, 5.4); if (q < .5) { const k = out(q * 4); g.strokeStyle = "#e8283c"; g.lineCap = "round"; g.lineWidth = .16 * (1 - q * 2); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.beginPath(); g.moveTo(bx + Math.cos(a) * mix(.6, 2.6, k), by - 2.6 + Math.sin(a) * mix(.6, 2.6, k)); g.lineTo(bx + Math.cos(a) * mix(1.4, 3.1, k), by - 2.6 + Math.sin(a) * mix(1.4, 3.1, k)); g.stroke(); } } }
  },
  needle(u, v) {
    const Z = 1.28, px = 0, py = -.62 * Z, REST0 = -52, hits = [2, 3, 4], up = [-24, 14, 66]; let deg = REST0;
    if (v >= 0) deg = 66; else for (const [i, t] of hits.entries()) if (u >= t) { const q = u - t; deg = mix(i ? up[i - 1] : REST0, up[i], back(q / .3)) - (i < 2 ? 5 * q : 0); }
    const drop = u - 4.62; if (v < 0 && drop > 0) { const k = clamp(drop / .2); deg = mix(66, REST0, k * k) + (k === 1 ? 6 * Math.exp(-(drop - .2) * 6) * Math.abs(wave((drop - .2) * 16)) : 0); }
    photo(g, "gauge", 0, 0, Z); photo(g, "needle", px, py, Z, deg * Math.PI / 180);
    if (v >= 0) return otto(g, -3.2, .5, nod(v, { look: [.7, .5] }));
    const far = [-2.95, -1.35, .3, 1.95]; let x = -2.95, h = 0, k = 0, i = hits.findIndex((t) => u < t + .4); if (i < 0) i = 2; const t = hits[i], j = (u - t + .42) / .84;
    x = mix(i ? far[i] - .15 : far[0], far[i], 1) ; if (j > 0) { x = mix(far[i], far[i + 1], clamp(j)); h = 1.1 * hop(j); } else if (i) x = far[i]; if (u > 4.42) { x = 1.95; k = ring(u - 4.42, .28); } else k = j <= 0 && u > 1.2 ? .24 * clamp((u - t + .75) * 4) : 0;
    if (drop > .18) k = 0; otto(g, x, .5, { h, ...press(k), look: u < 1.2 ? [.2, .9] : [.5, .9], open: h > .5 ? .8 : 0, mouth: u > 4.2 ? 1 : .2, lid: k > .15 ? .4 : 0, yaw: .3 * clamp(u) });
  },
  box(u, v) {
    const hopAt = 2.0, j = clamp((u - hopAt) / .5), q = u - hopAt - .5, inside = v < 0 && j < .5, x = v >= 0 ? 3.7 : mix(-.6, 3.7, soft(j)), shake = v < 0 && u > .5 && u < hopAt ? .05 * wave(u * 26) * (u % 1 < .4 ? 1 : 0) : 0, peep = back((u - .35) / .35);
    const body = () => otto(g, x, v < 0 ? mix(-.2, .25, j) : .25, v >= 0 ? nod(v, { mouth: -.7 }) : { h: 2.3 * hop(j) + (inside ? .55 * peep : 0), size: .92, ...press(q > 0 ? ring(q, .3) : u > 1.65 && j === 0 ? .2 : 0), look: q > 0 ? (u < 3 ? [0, 0] : [-.3, 1]) : [Math.floor(u * 2) % 2 ? .9 : -.9, .4], mouth: q > .5 ? 0 : .3, lid: u > 3.1 && u < 3.25 ? 1 : 0, low: u > 3.2 ? .3 : 0 });
    g.save(); g.translate(-.6 + shake, 0); photo(g, "boxback", 0, 0); g.restore(); if (inside) body(); g.save(); g.translate(-.6 + shake, .38); photo(g, "boxfront", 0, 0); g.restore(); if (!inside) body();
    if (v < 0 && q > .25) { for (let i = 0; i < 2; i++) { const k = back((q - .25 - i * .18) / .3); if (k > 0) { g.fillStyle = "#dfe5f2"; g.beginPath(); g.arc(3.25 - i * .4, -2.35 - i * .4, (.13 + i * .09) * k, 0, 7); g.fill(); } } const k = back((q - .6) / .4); if (k > 0) { g.save(); g.translate(1.75, -3.25); g.scale(k * .8, k * .8); g.fillStyle = "#dfe5f2"; g.beginPath(); for (const [a, b, r] of [[-1.2, .1, .8], [-.4, -.35, .95], [.6, -.3, .9], [1.3, .15, .75], [.4, .4, .9], [-.5, .4, .85]]) { g.moveTo(a + r, b); g.arc(a, b, r, 0, 7); } g.fill(); g.save(); g.beginPath(); g.rect(-2, -1.3, 4, 2.2); g.clip(); photo(g, "boxback", 0, .72, .42); photo(g, "boxfront", 0, .88, .42); g.restore(); g.restore(); } }
  },
  ocean(u, v) {
    const t = v >= 0 ? v + 9 : u, calm = v >= 0 ? .35 : clamp(u + .6), X = 1.6; g.save(); g.translate(X, 0);
    for (let i = 0; i < 9; i++) { const q = (t * .55 + i / 9) % 1, s = Math.sin(i * 4.3); puff(s * 1.5 + .4 * wave(q * 5 + i), -3.1 - q * 3.4, (.3 + q * .6) * calm, .5 * (1 - q) * clamp(q * 5)); }
    photo(g, "pot", 0, 0); const Y = -2.47, sea = (dy, amp, f, ph, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 20 - 1; g.lineTo(a * 1.86, Y - dy - amp * (1 - a ** 8) * (1 + wave(a * f + t * ph)) * .5 * calm); } for (let i = 40; i >= 0; i--) { const a = i / 20 - 1; g.lineTo(a * 1.86, Y + .3 * Math.sqrt(1 - a * a)); } g.fill(); };
    sea(.12, .75, 6, 2.6, "#1d5fbf"); { const a = .35 * wave(t * 1.6), y = Y - .28 - .55 * (1 + wave(a * 6 + t * 2.6)) * .5 * calm; photo(g, "boat", a * 1.7, y + .1, .95, .28 * wave(t * 2.6 + 1) * calm); } sea(-.02, .62, 5, -3, "#3b8be8"); sea(-.16, .3, 7, 3.4, "#7db8f7");
    for (let i = 0; i < 8; i++) { const q = (t * .5 + i * .37) % 1; g.fillStyle = "#3b8be8"; g.beginPath(); g.arc(Math.sin(i * 2.9) * 1.5 + q * Math.sin(i * 5) * .9, Y - .5 - 1.5 * hop(q) * calm, .08, 0, 7); if (calm > .5) g.fill(); } g.restore();
    if (v >= 0) return otto(g, -2.7, .3, nod(v, { mouth: -.3 }));
    otto(g, -2.7, .3, { look: u < 1.3 ? [1, .3] : u < 2.1 ? [-.2, 1] : [0, 0], mouth: u > 2 ? -.9 : .8, yaw: u < 2 ? .4 : 0, lid: u > 2.35 && u < 2.5 ? 1 : 0, ...press(ring(u - 2.1, .16)), eye: u > 2.1 ? 1.1 : 1 });
    const o = back((u - 2.5) / .3); if (o > 0) bubble(-3.0, -3.0, ["Oh.", "Oh."], o, 1, .62);
  },
  flag(u, v) {
    const k = v >= 0 ? 0 : soft((u - 1.9) / 1.7), q = v >= 0 ? 0 : clamp((u - 3.4) * 3); photo(g, "pole", 2.9, 0); if (v >= 0) return otto(g, 0, .3, nod(v, { look: [0, .6] })); const hold = clamp((u - 1.35) / .35);
    const h = k * 5.7 + .1 * hold; g.strokeStyle = "#8d93a8"; g.lineWidth = .04; g.beginPath(); g.moveTo(3.05, -7.9); g.lineTo(3.05 + .06 * wave(u * 9), -h - 1); g.lineTo(3.05, -.4); g.stroke();
    otto(g, mix(-.2, 2.62, soft(hold)), mix(.3, .1, hold), { h: h + .7 * hop(hold), size: .86, sy: 1 + .1 * hop(k), sx: 1 - .06 * hop(k), look: u < 1 ? [.6, 1] : k < 1 && u > 1.8 ? [.2, 1] : [0, 0], mouth: 1, open: k > .05 && k < .95 ? .7 : 0, flag: q, step: u * 9, roll: .05 * wave(u * 5) * clamp(u - 3) });
  },
  offline(u, v) {
    const dark = v < 0 && u >= DARK - 35, out3 = dark || v >= 0, tugs = [1.5, 2.25, 3], last = 3.85; let pull = 0; for (const t of tugs) pull += .35 * hop((u - t + .15) / .5); if (u > 3.5 && v < 0) pull = .9 * into((u - 3.5) / .5); const loose = v >= 0 ? 1.5 : 0, x = 1.7, px = -3.22 + loose;
    g.strokeStyle = "#2a2e39"; g.lineWidth = .24; g.lineCap = "round"; g.beginPath(); g.moveTo(px + 1.5, -.75); if (v >= 0) g.bezierCurveTo(px + 3, -.7, 3.4, .2, 7.4, .75); else { g.lineTo(x + pull * .9 - .9, -.62 - .2 * pull); g.bezierCurveTo(x + 2, -.55, x + 2.6, .35, 7.4, .75); } for (const k of [1, .8, .62]) { g.moveTo(7.4 + .95 * k, .45); g.ellipse(7.4, .45, .95 * k, .3 * k, 0, 0, 6.283); } g.stroke();
    photo(g, "plug", px, .08, .86); photo(g, "socket", -3.6, .1, 1); if (v >= 0) { otto(g, 0, .55, nod(v, { look: v > .7 ? [1, .1] : [0, -.4] })); const k = back((v - .95) / .35); if (k > 0) otto(g, 6.6 - 2.6 * k, .3, { greg: true, look: [-1, .1], mouth: -.3, yaw: -.35, lid: .15, ...press(ring(v - 1.1, .12)) }); return; }
    otto(g, x + pull * .9, .25, { yaw: -.55, roll: .12 + pull * .3, look: [-1, pull > .1 ? -.2 : 0], mouth: -.4, open: .25, lid: pull > .1 ? .45 : 0, low: pull > .1 ? .3 : 0, sx: 1 + pull * .1, sy: 1 - pull * .08 });
  },
};
/** In plain words: Otto listens, understands, and is a little shaken. */
function nod(v, more = {}) { const q = v - .75; return { look: [0, .8], mouth: .1, ...(q > 0 ? { ...press(ring(q, .1)), eye: 1.08, ...more } : {}), lid: q > .55 && q < .68 ? 1 : 0, h: cheer }; }

// ---------------------------------------------------------------- the camera
const middle = (p) => [p.at[0] + p.eye[0], p.at[1] + p.eye[1], p.zoom];
const STOPS = [...PLACES.map((p) => [p.from, middle(p)]), ...ORDER.map((n, i) => [LIT + i * VISIT, middle(PLACES[n]).map((q, j) => { const tall = [2, 3, 5].includes(n); return j === 2 ? q * (tall ? .86 : .92) : j ? q + (tall ? .22 : .5) : q; })]), [ALL, [.3, -5.2, 30.2]]];
const CUTNOW = (b) => STOPS.findLast((s) => b >= s[0] - .3)[0];
let ride = [0, 0]; // how far the camera still is from its place: Otto arrives with it, so on the screen Otto hardly moves
function camera(b) {
  ride = [0, 0];
  let i = STOPS.findLastIndex((s) => b >= s[0] - .3); if (i < 0) i = 0; const [t, to] = STOPS[i], was = STOPS[i - 1]?.[1] ?? to; let [x, y, z] = to;
  if (t === ALL) { const k = soft((b - t + .3) / 1.5); [x, y, z] = to.map((q, j) => mix(was[j], q, k)); }
  else if (i && t !== LIT && b < t + .42) { // it leaves one place and arrives at the next; the empty floor between them would only flash
    const dx = to[0] - was[0], dy = to[1] - was[1], l = Math.hypot(dx, dy), far = Math.abs(dy) > Math.abs(dx) ? 1.4 : 3.6, k = b < t ? far * ((b - t + .3) / .3) ** 2.6 : -far * (1 - (b - t) / .42) ** 3; [x, y, z] = b < t ? was : to; x += dx / l * k; y += dy / l * k; ride = [dx / l * k, dy / l * k];
  }
  z *= 1 + .012 * Math.max(0, b - (b < t ? STOPS[i - 1][0] : t)); if (b > 31.7 && b < 35) { const u = soft((b - 31.9) / 1.7); y -= 5.3 * u; }
  if (b > 4 && b < 5) y += .35 * Math.exp(-(b - 4) * 7) * Math.cos((b - 4) * 34); return [x, y, z];
}
const visit = (n, b) => { const from = LIT + ORDER.indexOf(n) * VISIT; return b >= from ? b - from : -1; };
let cheer = 0; // from far away everybody hops on the beat

// ---------------------------------------------------------------- the switch: the product
function toggle(b) {
  const show = b < ALL ? back((b - 42.2) / .5) : 1 - out((b - ALL + .4) / .4); if (show <= .01 || b < 42.2) return; const inside = b >= LIT, u = (b - LIT) % VISIT, on = b < LIT ? out((b - 43.85) / .15) : b >= ALL - .5 || (b - LIT) < VISIT ? 1 : u < .7 ? (u < .1 ? 1 - u * 10 : 0) : out((u - .7) / .14), night = b < LIT;
  g.save(); g.translate(960, 985 + 150 * (1 - show)); g.fillStyle = night ? "#20232f" : "#ffffff"; g.beginPath(); g.roundRect(-405, -48, 810, 96, 48); if (!night) { g.save(); g.shadowColor = "#1a203a2e"; g.shadowBlur = 30 * S; g.shadowOffsetY = 8 * S; g.fill(); g.restore(); } else g.fill();
  const c = on > .5 ? SUN : BLUE; g.font = "700 44px Gab"; g.letterSpacing = "-.5px"; g.fillStyle = night ? "#8f95aa" : on > .5 ? "#a3a8ba" : INK; g.textAlign = "right"; g.fillText("Office talk", -92, 15); g.fillStyle = on > .5 ? INK : night ? "#8f95aa" : "#a3a8ba"; g.textAlign = "left"; g.fillText("Plain words", 92, 15);
  g.fillStyle = c; g.beginPath(); g.roundRect(-66, -34, 132, 68, 34); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(mix(-32, 32, on), 0, 27, 0, 7); g.fill(); g.restore();
}

function world(b) {
  const [cx, cy, z] = camera(b); g.setTransform(S, 0, 0, S, 0, 0); g.globalAlpha = 1; g.fillStyle = PAPER; g.fillRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-cx, -cy);
  const hw = W / 2 / z + 1, hh = H / 2 / z + 1; { const fade = clamp((z - 40) / 60); if (fade > 0) { g.fillStyle = `rgba(150,158,184,${.42 * fade})`; for (let x = Math.ceil((cx - hw) / 1.5) * 1.5; x < cx + hw; x += 1.5) for (let y = Math.ceil((cy - hh) / 1.5) * 1.5; y < cy + hh; y += 1.5) { g.beginPath(); g.arc(x, y, .035, 0, 7); g.fill(); } } }
  const order = PLACES.map((p, n) => n).sort((a, c) => PLACES[a].at[1] - PLACES[c].at[1]);
  for (const n of order) { const p = PLACES[n], [x, y] = p.at; if (Math.abs(x - cx) > hw + 9 || y - 11 > cy + hh || y + 2 < cy - hh) continue; const v = visit(n, b), u = b - p.from; if (u < 0 && b < p.from) continue; g.save(); g.translate(x, y); if (b >= ALL) cheer = b > ALL + .9 && b < CARD ? .9 * hop((b - ALL - .1 * (n % 4) + .3) % 1) : 0, SCENE[p.id](u, 1.99 + (b - ALL) * .0001, 1); else if (v < 0 && u > 7 && b < LIT) { g.restore(); continue; } else cheer = 0; carry = (b >= CUTNOW(b) && !(v < 0 && p.id === 'box')) || (v < 0 && (p.id === 'run' || p.id === 'circle')) ? [ride[0] * .92, ride[1] * .92] : [0, 0]; SCENE[p.id](u, v); carry = [0, 0]; g.restore(); }
  for (const [n, p] of PLACES.entries()) { const v = visit(n, b), u = b - p.from, begin = p.id === "run" ? 1.75 : .12, [sx, sy] = [p.at[0] + p.say[0], p.at[1] + p.say[1]]; if (Math.abs(sx - cx) > hw + 7 || Math.abs(sy - cy) > hh + 4) continue; g.save();
    if (b >= ALL) { const s = mix(1, 1.42, soft((b - ALL) / 1)); bubble(sx, sy - (p.id === "flag" ? 0 : .3), p.words, s, 1); }
    else if (v >= 0) bubble(sx + ride[0], sy + ride[1], p.words, 1, clamp((v - .62) / .26)); else if (u > begin && u < 7) bubble(sx, sy, p.words, back((u - begin) / .3), 0, p.id === "flag" ? .76 : .82, clamp((u - begin - .05) / .55)); g.restore(); }
  if (b > ALL + 1) for (const [i, w] of ["They", "meant", "this."].entries()) { const size = 4.2, k = back((b - ALL - 1.3 - i * .35) / .4), all = "They meant this."; let x = -wide(all, size) / 2; x += wide(all.split(" ").slice(0, i).join(" ") + (i ? " " : ""), size); if (k > 0) { g.save(); g.translate(x, 8.7 + 3 * (1 - k)); text(w, 0, 0, size, INK, 800, "left"); g.restore(); } }
}
function night(b) { // offline
  const u = b - DARK, eyes = back((u - .55) / .2), p = place.offline, [cx, cy, z] = camera(DARK - .01); g.setTransform(S, 0, 0, S, 0, 0); g.fillStyle = "#0b0c13"; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-cx, -cy); g.translate(...p.at);
  const go = soft((u - 3.55) / .5), jump = clamp((u - 4.1) / .8), x = mix(2.6, .28, go), h = 1.6 * hop(jump), blink = (u > .95 && u < 1.08) || (u > 1.3 && u < 1.42) || (u > 2.9 && u < 3.02); if (eyes > 0) otto(g, x, .25 + .75 * go * 0 + .2 * jump, { dark: 1, h, lid: blink ? 1 : 1 - eyes, look: u < 1.5 ? [u < 1.15 ? -1 : 1, 0] : u < 3.2 ? [-.5, .9] : [mix(-.6, 0, go), -1], yaw: -.2 * (1 - go) }); g.restore();
  const say = [["Nobody", 1.55], ["meant", 1.85], ["any of that.", 2.15]]; g.font = "800 150px Gab"; g.letterSpacing = "-3px"; const all = say.map((s) => s[0]).join(" "); let at = 960 - g.measureText(all).width / 2; g.textAlign = "left"; for (const [w, t] of say) { const k = out((u - t) / .3), gone = clamp((u - 4.6) / .3); if (k > 0) { g.globalAlpha = k * (1 - gone); g.fillStyle = "#f5f5f8"; g.fillText(w, at, 330 + 40 * (1 - k)); g.globalAlpha = 1; } at += g.measureText(w + " ").width; }
}
function flat() { g.setTransform(S, 0, 0, S, 0, 0); g.globalAlpha = 1; g.fillStyle = PAPER; g.fillRect(0, 0, W, H); }
function card(b) { // Otto is the dot on the i
  const u = b - CARD; flat(); g.font = "900 430px Gab"; g.letterSpacing = "-12px"; g.textAlign = "left"; const name = "Pla\u0131nly", w = g.measureText(name).width, x0 = 960 - w / 2, y = 610, before = g.measureText("Pla").width, wi = g.measureText("\u0131").width; let x = x0;
  const land = 1.9; for (const [i, c] of [...name].entries()) { const k = back((u + .25 - i * .07) / .4), bump = u > land && i === 3 ? 34 * Math.exp(-(u - land) * 6) * Math.cos((u - land) * 16) : 0; if (k > 0) { g.save(); g.translate(x, y + 240 * (1 - k) + bump); g.fillStyle = INK; g.fillText(c, 0, 0); g.restore(); } x = x0 + g.measureText(name.slice(0, i + 1)).width; }
  const f = clamp((u - 1.05) / (land - 1.05)), q = u - land, bx = x0 + before + wi / 2 - 6, R = 62; g.save(); g.translate(bx, y - 268 + (q > 0 ? 34 * Math.exp(-q * 6) * Math.cos(q * 16) : 0)); g.scale(R, R); if (u > 1) { g.save(); otto(g, 0, 0, { h: 9 * (1 - f * f) + 1e-3, dark: 0, ...press(q > 0 ? ring(q, .34) : -.1), look: q < 0 ? [0, -1] : u > 3.4 ? [0, -.5] : [0, 0], lid: u > 2.9 && u < 3.05 ? 1 : 0, open: q < 0 ? .8 : 0, mouth: 1 }); g.restore(); } g.restore();
  const tag = "Office talk in. Plain words out."; g.font = "700 88px Gab"; g.letterSpacing = "-1.5px"; const parts = ["Office talk in.", "Plain words out."], tw = g.measureText(tag).width; let tx = 960 - tw / 2; for (const [i, p] of parts.entries()) { const k = out((u - 2.4 - i * .6) / .4); g.globalAlpha = k; g.fillStyle = i ? INK : BLUE; g.fillText(p, tx, 820 + 40 * (1 - k)); g.globalAlpha = 1; tx += g.measureText(p + " ").width; }
}
function last(b) { // Greg writes a mail
  const u = b - LAST, hit = 2.5, q = u - hit; flat(); const z = 150; g.save(); g.translate(960, 900 + (q > 0 ? 16 * Math.exp(-q * 6) * Math.cos(q * 40) : 0)); g.scale(z, z); const slide = q > 0 ? 1.1 * out(q * 2) : 0;
  otto(g, 1.9 + slide, 0, q < 0 ? { look: u < 1.4 ? [-.7, .9] : [-1, .1], mouth: .3, yaw: -.15, lid: u > 1.5 && u < 1.63 ? 1 : 0 } : { eye: 1.2, open: q < 1 ? .9 * Math.exp(-q) : 0, mouth: -1, look: [-.8, .5], roll: .22 * Math.exp(-q * 2), swing: .5 * Math.exp(-q * 2), ...press(ring(q, .2)) });
  otto(g, -2.4, 0, { greg: true, look: q < 0 ? [0, .7] : [1, .1], mouth: q > 0 ? -.7 : .4, lid: q > 0 ? .35 : .15, yaw: q > 0 ? .3 : 0, ...press(ring(q, .18)) });
  const k = back(u / .3), big = q > -.1 ? 1 + .55 * back((q + .1) / .3) : 1; bubble(-.2, -3.75, ["Per my last email…", "READ IT, OTTO."], k * big, clamp((q + .1) / .2), .95, clamp(u / .8)); g.restore();
}
function draw(b) { if (b < CARD) { if (b >= DARK && b < LIT) night(b); else world(b); g.setTransform(S, 0, 0, S, 0, 0); toggle(b); } else if (b < LAST) card(b); else last(b); }
const CUTS = STOPS.slice(1, -1).map((s) => s[0]), cutAfter = (b) => (CUTS.find((c) => c > b + 1e-4) ?? 99) - .0011; // blur never mixes two places
stage.draw(async (t) => {
  await ready; g.imageSmoothingQuality = "high"; const b = t / B, a = camera(b), c = camera(Math.min(b + .02, cutAfter(b))), fast = b < CARD && !(b >= DARK - .1 && b < LIT) ? Math.hypot((a[0] - c[0]) * a[2], (a[1] - c[1]) * a[2]) + Math.abs(a[2] / c[2] - 1) * 900 : 0, open = (b > 3.2 && b < 4) || (b > 5.1 && b < 6), many = fast > 6 ? Math.min(40, Math.ceil(fast / 2.5)) : open || (b > CARD + 1 && b < CARD + 1.9) ? 5 : 1;
  pen.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < many; i++) { const shut = fast > 6 ? .034 : .022; draw(Math.min(b + (many > 1 ? (i / many) * shut : 0), cutAfter(b), b < DARK ? DARK - .001 : b < LIT ? LIT - .001 : b < CARD ? CARD - .001 : 99)); pen.globalAlpha = 1 / (i + 1); pen.drawImage(layer, 0, 0); } pen.globalAlpha = 1;
});
