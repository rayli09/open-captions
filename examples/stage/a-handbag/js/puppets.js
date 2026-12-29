// Puppets of black card, joined at the shoulder and the jaw. Each looks to the right, feet at 0, about 850 tall.
const T = document.getElementById("theatre"), X = T.getContext("2d"), INK = "#1a0b06", GLOW = "#ffd98a", RED = "#ff7a45";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, rnd = (n) => { const x = Math.sin(n * 127.1 + 5.3) * 43758.5453; return x - Math.floor(x); };
const over = (x) => { x = clamp(x); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; }, drop = (x) => { x = clamp(x); const n = 7.56; return x < .36 ? n * x * x : x < .73 ? n * (x -= .545) * x + .75 : x < .9 ? n * (x -= .818) * x + .9375 : n * (x -= .9545) * x + .984; };
const shape = (d, c = INK) => { X.fillStyle = c; X.fill(new Path2D(d)); }, line = (d, w, c = INK) => { X.strokeStyle = c; X.lineWidth = w; X.lineCap = X.lineJoin = "round"; X.stroke(new Path2D(d)); };
const dot = (x, y, r, c = GLOW, ry = r, a = 0) => { X.fillStyle = c; X.beginPath(); X.ellipse(x, y, r, ry, a, 0, 6.3); X.fill(); };
const at = (x, y, k, a, draw) => { X.save(); X.translate(x, y); X.rotate(a); if (Array.isArray(k)) X.scale(...k); else X.scale(k, k); draw(); X.restore(); };
const HEAD = "M-34,30 C-36,0 -46,-20 -62,-40 C-112,-92 -92,-214 0,-214 C52,-214 74,-184 72,-146 C72,-134 68,-128 72,-120 L104,-88 C102,-78 90,-78 80,-78 C90,-72 92,-62 80,-57 C90,-52 88,-42 78,-37 C86,-26 82,-4 56,-2 C40,0 30,4 30,30 Z";
function head(talk, lady) { shape(HEAD); if (talk > .05) shape(`M100,${-57 - talk * 12} L38,-54 L100,${-55 + talk * 16} Z`, GLOW); shape(lady ? "M30,-132 Q48,-146 66,-130 Q48,-122 30,-132 Z" : "M34,-128 Q50,-140 64,-126 Q48,-120 34,-128 Z", GLOW); dot(54, -130, 5, INK); line(lady ? "M26,-152 Q46,-166 68,-148" : "M30,-146 L66,-150", 5, GLOW); }
function plume(x, y, a, long, t) { at(x, y, 1, a + Math.sin(t * 2.3 + x) * .05, () => { for (let i = 0; i < 26; i++) { const u = i / 25, px = Math.sin(u * 1.5) * long * .5, py = -Math.cos(u * 1.15) * 0 - u * long, w = Math.sin(u * 2.9 + .2) * 46; line(`M${px},${py} q${-w * .7},${-w * .1} ${-w},${w * .5} M${px},${py} q${w * .5},${-w * .5} ${w},${w * .1}`, 6); } line(`M0,0 Q${long * .1},${-long * .6} ${long * .5},${-long}`, 7); }); }
/** Lady Bracknell: `shock` 0 to 1 lifts the hat and the feathers. */
function lady(t, { talk = 0, arm = 0, shock = 0 } = {}) {
  shape("M-40,-590 C-86,-560 -92,-500 -76,-440 C-96,-420 -190,-440 -226,-360 C-250,-250 -240,-120 -262,0 L176,0 C150,-150 110,-330 62,-430 C76,-456 128,-486 116,-540 C108,-580 70,-600 40,-604 Z"); // gown and bustle
  for (let i = 0; i < 11; i++) { dot(-240 + i * 40, -26, 11); dot(-220 + i * 39, -56, 5); } for (let k = 0; k < 3; k++) line(`M${-222 + k * 22},${-330 + k * 74} Q${-60},${-250 + k * 78} ${108 + k * 16},${-296 + k * 80}`, 5, GLOW); for (let i = 0; i < 6; i++) dot(8 + i * 3, -560 + i * 24, 5);
  line("M-34,-596 L-30,-640 M34,-600 L30,-640", 26); for (let i = 0; i < 5; i++) dot(-28 + i * 14, -606, 4.5);
  at(0, -618, 1, -.05 + talk * -.05 - shock * .12, () => { head(talk, true); dot(-66, -120, 46, INK, 56); dot(-20, -58, 6, GLOW, 12);
    at(-10, -186 - shock * 70, 1, -.1 - shock * .2, () => { dot(0, 0, 214, INK, 26, .03); shape("M-110,0 C-118,-84 -70,-104 0,-100 C66,-102 104,-70 98,0 Z"); for (let i = 0; i < 9; i++) dot(-88 + i * 21, -18, 7, i % 2 ? RED : GLOW); plume(-70, -70, -.75 - shock * .4, 230, t); plume(-30, -84, -.25, 280 + shock * 60, t); plume(20, -80, .2 + shock * .4, 220, t);
      shape("M60,-84 C80,-130 130,-140 150,-112 L182,-106 L152,-96 C140,-66 90,-62 60,-84 Z M62,-90 L10,-116 L40,-78 Z"); dot(140, -114, 5); }); });
  at(24, -540, 1, arm, () => { shape("M-26,-10 C-40,60 -10,120 40,150 L150,120 L156,96 L56,92 C40,60 34,20 22,-14 Z"); at(158, 104, 1, -arm, () => { line("M0,0 L26,-84", 7); X.lineWidth = 8; X.strokeStyle = INK; X.beginPath(); X.arc(12, -112, 25, 0, 6.3); X.moveTo(83, -100); X.arc(58, -100, 25, 0, 6.3); X.stroke(); }); });
}
function jack(t, { talk = 0, arm = 0, hat = 0, step = 0 } = {}) {
  for (const s of [-1, 1]) at(s * 12, -330, 1, s * step * .4, () => shape("M-32,0 L30,0 L24,290 L70,308 L72,330 L-14,330 Z"));
  shape("M-54,-592 C-92,-560 -88,-440 -72,-360 L-122,-150 L-60,-160 L-22,-318 L44,-318 C64,-400 84,-520 60,-580 L34,-606 Z"); line("M22,-590 L50,-470 L40,-330", 4, GLOW); for (let i = 0; i < 3; i++) dot(56, -450 + i * 38, 5); dot(24, -520, 9, RED);
  line("M-24,-590 L-22,-630 M22,-590 L20,-630", 26);
  at(0, -614, 1, talk * -.05, () => { head(talk, false); shape("M66,-82 C96,-88 118,-70 128,-88 C126,-58 88,-60 64,-68 Z"); shape("M-88,-140 C-90,-90 -70,-60 -30,-56 L-20,-130 Z"); at(-4, -186 - hat * 90, 1, -.08 + hat * .25, () => { shape("M-120,6 C-124,-12 -96,-14 -84,-12 L-94,-196 C-40,-212 40,-212 92,-196 L80,-12 C96,-14 122,-14 120,6 C60,22 -60,22 -120,6 Z"); line("M-82,-30 L78,-30", 10, GLOW); }); });
  at(-10, -550, 1, arm, () => { shape("M-28,-14 C-36,80 -16,150 26,190 L120,130 L108,104 L38,132 C24,90 24,30 22,-14 Z"); dot(122, 112, 20, INK); });
}
function bag(open = 0, handles = 1, t = 0, baby = 0) {                      // 420 wide, sits on 0
  if (baby > 0) at(0, -230 - baby * 110, 1, Math.sin(t * 3) * .08, () => { dot(0, 0, 74, INK, 70); line("M0,-66 C-6,-104 34,-100 22,-78", 7); dot(-24, -6, 11); dot(26, -6, 11); dot(-22, -4, 5, INK); dot(28, -4, 5, INK); X.strokeStyle = GLOW; X.lineWidth = 6; X.beginPath(); X.arc(2, 18, 18, .2, 2.9); X.stroke(); for (const s of [-1, 1]) at(s * 92, 60, 1, s * .5 + Math.sin(t * 9) * .3 * s, () => { shape("M-14,50 L14,50 L12,-10 L-12,-10 Z"); dot(0, -22, 20, INK); }); });
  if (handles > 0) { X.save(); X.translate(0, -224); X.scale(1, handles); line("M-92,0 C-92,-140 92,-140 92,0", 20); X.restore(); }
  shape("M-168,-236 L168,-236 C178,-180 208,-90 214,-14 C214,0 206,0 196,0 L-196,0 C-206,0 -214,0 -214,-14 C-208,-90 -178,-180 -168,-236 Z"); line("M-172,-206 L172,-206", 5, GLOW); for (let i = 0; i < 17; i++) { dot(-184 + i * 23, -22, 3.4); } shape("M-30,-220 h60 v44 q-30,18 -60,0 Z", GLOW); dot(0, -196, 8, INK); shape("M-4,-194 h8 v18 h-8 Z"); line("M-150,-190 C-160,-130 -186,-70 -188,-40 M150,-190 C160,-130 186,-70 188,-40", 4, GLOW);
}
/** A relation. Any body with any head on it. */
function relation(i, t) { const k = [.78, .55, .84, .4, .7, .62][i % 6]; X.scale(k, k);
  if (i % 6 === 3) { shape("M-150,-120 C-150,-210 60,-200 100,-210 L140,-300 L196,-296 L262,-236 L250,-214 L186,-206 L150,-90 L146,0 L112,0 L104,-90 L-90,-90 L-100,0 L-134,0 Z M-150,-130 L-226,-230 L-206,-240 L-126,-160 Z"); dot(190, -262, 7); return; }
  if (i % 2) { shape("M-40,-590 C-90,-520 -60,-440 -60,-420 C-160,-300 -170,-120 -180,0 L170,0 C150,-150 90,-330 60,-420 C80,-460 90,-560 40,-604 Z"); for (let j = 0; j < 9; j++) dot(-156 + j * 39, -24, 9); } else { shape("M-60,-600 C-150,-540 -150,-300 -104,-250 L-90,0 L-10,0 L0,-220 L14,0 L96,0 L104,-250 C160,-330 120,-560 50,-604 Z"); for (let j = 0; j < 4; j++) dot(84, -480 + j * 50, 7); }
  at(0, -614, 1, Math.sin(t * 6 + i) * .06, () => { head(0, i % 2 === 1); if (i % 6 === 0) { shape("M50,-70 C120,-60 130,60 70,130 C30,90 20,0 30,-50 Z"); dot(0, -206, 90, INK, 34); } if (i % 6 === 1) { dot(-40, -220, 56, INK); dot(-80, -150, 40, INK); } if (i % 6 === 2) { shape("M-120,-186 L116,-186 L60,-200 C60,-300 -70,-300 -70,-200 Z"); shape("M60,-84 q60,-10 70,30 q-40,0 -66,-14 Z"); } if (i % 6 === 4) { shape("M-100,-190 L100,-190 L80,-330 L-84,-330 Z"); } if (i % 6 === 5) { dot(-10, -200, 150, INK, 20); dot(-10, -240, 80, INK, 50); plume(-20, -260, .1, 160, t); } });
}
