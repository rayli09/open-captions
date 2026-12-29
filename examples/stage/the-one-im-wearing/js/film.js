// Somebody draws on her car while she talks: white and yellow paint on roof and window, felt pen on the dress.
const CUTS = [0, 2.583, 4.708, 5.375, 6.875, 8.333, 10.417, 11.833, 99];
const cut = (t) => CUTS.findLastIndex((c) => t >= c - .001);
const smoothstep = (a, b, x) => smooth((x - a) / (b - a));
const sheets = { glass: [], cloth: [] };
// A stroke belongs to one cut and one thing that moves (roof, car, skirt), and is drawn between two moments.
function draw(on, ride, from, to, parts, until) {
  const hop = 22, k = cut(from), speed = (to - from) / parts.reduce((s, p) => s + p.length + hop, -hop);
  for (const p of parts) { sheets[on].push({ ...p, ride, from, to: from += p.length * speed, until: until ?? CUTS[k + 1] }); from += hop * speed; }
}
const said = [], lineWidth = (text, size) => [...text].reduce((s, c) => s + (ALPHABET[c][0] + 17) * size / 100, 0);
function write(on, ride, text, from, to, x, y, tall, style = {}, until) {
  // A line that is too wide gets narrower letters, up to a point, and then smaller ones.
  const size = Math.min(tall, (style.fit ?? (on === "cloth" ? 600 : 1010 - x)) / lineWidth(text, 1)), grow = Math.min(1.45, tall / size);
  said.push([from, text]); const parts = [], turn = (style.turn || 0) * Math.PI / 180, x0 = x, y0 = y;
  for (const [i, c] of [...text].entries()) {
    const [w, d] = ALPHABET[c];
    if (d) for (const s of strokes(d, { nib: size * .19, ...style, x, y: y + wobble(i, y) * size * .03, size: size * (1 + wobble(i, x) * .04), lean: .08 + wobble(i, x + y) * .03 })) {
      if (grow > 1) for (const p of s.points) p.y = y0 + (p.y - y0) * grow;
      if (turn) for (const p of s.points) { const a = p.x - x0, b = p.y - y0; p.x = x0 + a * Math.cos(turn) - b * Math.sin(turn); p.y = y0 + a * Math.sin(turn) + b * Math.cos(turn); }
      parts.push(s);
    }
    x += (w + 17) * size / 100;
  }
  draw(on, ride, from, to, parts, until);
}
const Y = { ink: YELLOW }, RED = { ink: 1 }, BLACK = { ink: 0 };
const ring = (cx, cy, rx, ry, style) => { const p = []; for (let i = 0; i <= 26; i++) { const a = -2.2 + i / 26 * 7.1, g = 1 + i * .004; p.push(`${i ? "L" : "M"}${cx + Math.cos(a) * rx * g} ${cy + Math.sin(a) * ry * g}`); } return strokes(p.join(""), { nib: 13, ...style }); };

// 1. "So I sold this dress. This one. The one I'm wearing."
write("glass", "roof", "SO I", 0, .12, 60, 62, 118);
write("glass", "roof", "SOLD", .32, .72, 400, 50, 172, Y);
write("glass", "roof", "THIS DRESS", .76, 1.36, 60, 262, 104);
write("cloth", "skirt", "SOLD", 0, .001, 520, 1330, 290, { ...RED, nib: 40, turn: -8, fit: 530 });
draw("glass", "car", 1.44, 1.8, strokes("M620 960C760 900 960 950 940 1140M880 1080C900 1105 922 1130 938 1150C958 1125 985 1100 1010 1082", { nib: 20, ink: YELLOW }));
write("glass", "car", "THIS ONE", 1.46, 1.95, 640, 838, 92, Y);
write("cloth", "skirt", "THE ONE", 2.0, 2.25, 560, 1640, 84, { ...BLACK, turn: -9 });
write("cloth", "skirt", "I’M WEARING", 2.25, 2.58, 540, 1758, 84, { ...BLACK, turn: -9, fit: 470 });

// 2. "I put it up this morning for after the wedding."
write("glass", "roof", "I PUT IT UP", 2.6, 3.1, 60, 60, 128);
write("glass", "roof", "THIS MORNING", 3.12, 3.72, 60, 232, 88, Y);
draw("glass", "roof", 3.2, 3.7, strokes("M900 190C905 130 1000 130 1006 190M860 196L1050 194M953 105L953 66M880 130L852 100M1026 130L1054 98", { nib: 11, ink: YELLOW }));
write("cloth", "skirt", "SOLD", 2.583, 2.584, 505, 1290, 290, { ...RED, nib: 40, turn: -8, fit: 545 });
write("cloth", "skirt", "FOR AFTER", 3.76, 4.2, 520, 1620, 100, { ...BLACK, turn: -9, fit: 500 });
write("cloth", "skirt", "THE WEDDING", 4.2, 4.68, 510, 1765, 90, { ...BLACK, turn: -9, fit: 480 });

// 3. "After."
write("glass", "roof", "AFTER!", 4.72, 5.0, 70, 60, 270, { ...Y, nib: 40 });
draw("glass", "roof", 5.02, 5.24, strokes("M60 392C360 372 700 380 1010 366M960 410C700 418 380 420 120 434", { nib: 22, ink: YELLOW }));
write("cloth", "skirt", "SOLD", 4.708, 4.709, 505, 1300, 290, { ...RED, nib: 40, turn: -8, fit: 545 });

// 4. "And it went out on all my accounts at once,"
write("glass", "lens", "AND IT WENT OUT", 5.38, 5.9, 50, 60, 104);
write("glass", "lens", "ON ALL MY", 5.92, 6.2, 50, 215, 92, Y);
write("glass", "lens", "ACCOUNTS", 6.2, 6.5, 420, 335, 128, { ...Y, nib: 24 });
write("glass", "lens", "AT ONCE", 6.5, 6.8, 560, 825, 110);

// 5. "and it sold in four minutes."
write("glass", "lens", "AND IT SOLD IN", 6.88, 7.35, 50, 40, 88);
write("glass", "lens", "4 MINUTES", 7.36, 8.05, 50, 165, 210, { ...Y, nib: 32 });
write("cloth", "skirt", "SOLD", 6.875, 6.876, 480, 1310, 290, { ...RED, nib: 40, turn: -8, fit: 570 });
draw("cloth", "skirt", 7.0, 7.4, ring(760, 1420, 330, 235, { ink: 1, nib: 24 }));

// 6. "And she's here. That's her. She's got cash."
write("glass", "lens", "AND SHE’S", 8.36, 8.66, 50, 40, 116);
write("glass", "lens", "HERE!", 8.66, 8.95, 50, 190, 200, { ...Y, nib: 32 });
draw("glass", "car", 9.02, 9.4, ring(850, 640, 250, 380, { ink: YELLOW, nib: 20 }));
write("glass", "lens", "THAT’S HER", 9.1, 9.55, 655, 1050, 105, { ...Y, fit: 385 });
draw("glass", "car", 9.68, 9.95, ring(795, 835, 130, 100, { nib: 15 }));
write("cloth", "skirt", "SOLD", 8.333, 8.334, 440, 1330, 250, { ...RED, nib: 40, turn: -8, fit: 610 });
write("cloth", "skirt", "SHE’S GOT", 9.66, 9.96, 420, 1640, 90, { ...BLACK, turn: -9 });
write("cloth", "skirt", "$CASH$", 9.96, 10.35, 420, 1750, 130, { ...BLACK, nib: 24, turn: -9, fit: 540 });

// 7. "And I'm getting married at two."
write("glass", "roof", "AND I’M GETTING", 10.44, 10.9, 50, 50, 110, { fit: 720 });
write("glass", "roof", "MARRIED", 10.92, 11.25, 50, 195, 175, { ...Y, nib: 29, fit: 720 });
write("glass", "car", "AT 2", 11.28, 11.55, 660, 960, 190, { ...Y, nib: 28 });
draw("glass", "roof", 11.4, 11.7, [...ring(900, 190, 88, 88, { nib: 13 }), ...strokes("M900 190L900 128M900 190L948 162", { nib: 13 })]);
write("cloth", "skirt", "SOLD", 10.417, 10.418, 480, 1330, 290, { ...RED, nib: 40, turn: -8, fit: 570 });

// 8. The end: she waves.
write("cloth", "skirt", "SOLD", 11.833, 11.834, 450, 1290, 290, { ...RED, nib: 40, turn: -8, fit: 600 });
draw("glass", "car", 11.95, 12.2, strokes("M690 560C660 590 655 630 670 665M650 530C605 580 600 640 620 690M830 560C850 585 856 610 850 640", { nib: 13, ink: YELLOW }));
write("glass", "car", "HI!", 12.0, 12.3, 480, 380, 150, { ...Y, nib: 26 });

const world = document.querySelector("#cam"), card = document.querySelector("#card"), pic = card.firstElementChild, ui = [];
const pad = () => new OffscreenCanvas(1080, 1920).getContext("2d"), wet = pad(), cloth = pad(), mask = pad();
let rides, ready = false;
const shine = stage.shader(ink, `
    uniform sampler2D paint;
    const vec2 px = 1. / vec2(1080, 1920);
    float tall(vec2 p, float lod) { return textureLod(paint, at + p * px, lod).g; }
    void main() {
      vec4 here = texture(paint, at); float there = here.a, thick = here.g / max(there, .01), wet = here.b / max(there, .01);
      vec2 fine = vec2(tall(vec2(1, 0), 0.) - tall(vec2(-1, 0), 0.), tall(vec2(0, 1), 0.) - tall(vec2(0, -1), 0.));
      vec2 body = vec2(tall(vec2(3, 0), 1.5) - tall(vec2(-3, 0), 1.5), tall(vec2(0, 3), 1.5) - tall(vec2(0, -3), 1.5));
      vec3 n = normalize(vec3(-.62 * fine - .55 * body, 1)), lamp = normalize(vec3(-.55, -.65, .6));
      float rim = smoothstep(1., .55, textureLod(paint, at, 2.).a);
      vec3 white = mix(vec3(.9, .88, .82), vec3(1., .985, .94), smoothstep(.3, .75, thick)) * mix(vec3(1), vec3(.93, .9, .85), rim);
      vec3 yellow = mix(vec3(.95, .64, .03), vec3(1., .83, .1), smoothstep(.3, .75, thick)) * mix(vec3(1), vec3(.93, .8, .55), rim);
      vec3 seen = mix(white, yellow, here.r / max(there, .01)) * (.5 + .5 * max(dot(n, lamp), 0.) / lamp.z);
      float e = mix(26., 70., wet), top = normalize(lamp + vec3(0, 0, 1)).z;
      seen += max(pow(max(dot(n, normalize(lamp + vec3(0, 0, 1))), 0.), e) - pow(top, e), 0.) * mix(.3, 1.7, wet) * vec3(1., .97, .9);
      there *= mix(.88, .985, smoothstep(.3, .7, thick));
      float shadow = .4 * textureLod(paint, at - vec2(3, 6) * px, 2.2).a + .28 * textureLod(paint, at - vec2(6, 12) * px, 3.5).a;
      colour = vec4(clamp(seen, 0., 1.) * there, there + shadow * (1. - there));
    }`);
// Felt pen on net: flat, a little uneven, darker where the pen went twice.
function felt(g, { points, ink, nib, seed }, part) {
  const last = Math.max(1, Math.round(part * (points.length - 1)));
  g.strokeStyle = ink ? "rgb(214 22 38)" : "rgb(26 24 34)"; g.lineCap = "round"; g.lineJoin = "round";
  for (let h = 0; h < 5; h++) { const o = (h - 2) * nib * .19; g.lineWidth = nib * .42; g.globalAlpha = .62; g.beginPath(); for (let i = 0; i <= last; i++) { const p = points[i]; g.lineTo(p.x + o * .82 + wobble(seed + h, i * .4) * nib * .03, p.y - o * .57); } g.stroke(); }
  g.globalAlpha = 1;
}
stage.draw(async (t) => {
  if (!ready) {
    rides = await (await fetch("assets/track.json")).json(); await document.fonts.load("600 24px Flex"); await document.fonts.load("900 24px Flex");
    for (const [a, b] of [[14, 22], [36, 84]]) for (let n = a; n <= b; n++) { const i = new Image(); i.src = `assets/ui/${n}.jpg`; await i.decode(); ui[n] = i; }
    ready = true;
  }
  const f = Math.min(326, Math.round(t * 24)), k = cut(t), into = t - CUTS[k];
  const on = (g, ride) => { const m = rides[ride]?.[f] ?? [1, 0, 0, 0]; g.setTransform(m[0], m[1], -m[1], m[0], m[2], m[3]); };
  for (const g of [wet, cloth]) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); }
  for (const [name, g] of [["glass", wet], ["cloth", cloth]]) for (const s of sheets[name]) {
    if (t < s.from - .001 || t >= s.until - .001) continue;
    const u = clamp((t - s.from + 1 / 24) / Math.max(.001, s.to - s.from)); on(g, s.ride);
    name === "glass" ? pull(g, s, u, 1 - smooth((t - s.to) / 1)) : felt(g, s, u);
  }
  // She is in front of everything: her arm lies on the dress, her head before the roof.
  const her = stage.image("subject");
  for (const g of [wet, cloth]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "destination-out"; g.drawImage(her, 0, 0); g.globalCompositeOperation = "source-over"; }
  const s = skirt.getContext("2d"); s.clearRect(0, 0, 1080, 1920); s.drawImage(cloth.canvas, 0, 0);
  shine({ paint: wet.canvas });
  // The product: a real screen, stuck on the dress.
  const c = t - 5.42; card.style.display = c >= 0 && t < 6.87 ? "" : "none";
  if (card.style.display === "") {
    const n = c < .42 ? Math.round(c / .42 * 8) + 14 : Math.min(84, Math.round(36 + (c - .42) / .8 * 48)), q = ui[n]; if (pic.src !== q.src) { pic.src = q.src; await pic.decode(); }
    const z = c < .42 ? .8 : .72; pic.style.width = 760 * z + "px"; pic.style.left = c < .42 ? "-24px" : "2px"; pic.style.top = (c < .42 ? -20 : -20) + "px";
    const e = 1 - (1 - clamp(c / .17)) ** 3; card.style.transform = `translateY(${(1 - e) * 500}px) rotate(${3 - 5 * e}deg) scale(${1.02 - .02 * e})`;
  }
  // The camera leans in on the short ones, and is knocked by the big words.
  const z = [1, 1, 1.1, 1, 1, 1, 1, 1][k] + into * .012, hit = [.36, 4.72, 7.36, 8.66, 10.92].reduce((a, b) => t >= b ? a + Math.exp(-(t - b) * 12) * .018 : a, 0), zz = z + hit;
  world.style.transform = `translate(${540 * (1 - zz)}px, ${(k === 2 ? 500 : 860) * (1 - zz)}px) scale(${zz})`;
  lab.textContent = "AI-generated people" + (card.style.display === "" ? "\nReal PubNio screen, test accounts, sped up" : "");
  for (const [from, text] of said) if (t >= from && cut(from) === k) stage.says(text);
  end.style.display = t >= 12.15 ? "" : "none";
});
function clamp(x) { return Math.min(1, Math.max(0, x)); }
