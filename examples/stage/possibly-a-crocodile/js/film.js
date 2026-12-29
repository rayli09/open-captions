let N = 0;
const landed = (s) => s < 0 ? out(-s * 2, 1.5) : s < .5 ? .10 * Math.sin(s / .5 * Math.PI) * (1 - s) : 0;    // how high a thing is, it lands at 0 and hops once
const camera = (s, seed, zoom = .925) => { const j = s > 0 ? Math.exp(-s * 5) * 16 : 0; c.translate(MID, Y / 2); c.rotate((luck(seed) - .5) * .05); const z = zoom + (s > 0 ? .02 * Math.exp(-s * 4) : 0); c.scale(z, z); c.translate(-MID + Math.sin(N * 2.3) * j, -Y / 2 + Math.cos(N * 2.9) * j); };
const fits = (t, size, font, weight = 400) => { c.font = `${weight} ${size}px ${font}`; return size * Math.min(1, (X - 130) / c.measureText(t).width); };
const caption = (one, two, s, at, pace = 1.15) => { const [y1, y2] = TALL ? [1400, 1580] : [868, 1000]; if (s >= 0 && one) { c.save(); const k = out(s * 4); c.globalAlpha = clamp(s * 6); c.translate(MID, y1 + 24 * (1 - k)); text(one, 0, 0, fits(one, TALL ? 96 : 74, "Print", 700), 1, { font: "Print", weight: 700 }); c.restore(); } if (two) text(two, MID, y2, fits(two, TALL ? 168 : 136, "Hand"), (s - at) / pace); };
// In a tall picture a thing and its lines are made as large as the width allows, and stand over the words. `fit` is [where its middle is in the wide picture, how much larger].
function fitOf(q) { if (q.fit) return q.fit; let a = 0, b = 10, d = 0, e = 10; q.lines.forEach((l) => l.p.forEach(([x, y]) => { a = Math.min(a, x); b = Math.max(b, x); d = Math.min(d, y); e = Math.max(e, y); })); const u = q.u; const k = Math.max(.72, Math.min(1.3, 920 / ((b - a) * u), 980 / ((e - d) * u))), x = q.at[0] + (a - 5) * u; return q.fit = [Math.min(q.at[0] + ((a + b) / 2 - 5) * u, x + 460 / k), q.at[1] + ((d + e) / 2 - 5) * u, k]; }   // a very long one runs out of the picture with its tail
const widen = ([x, y, k]) => { if (TALL) { BOLD = Math.max(1, k ** -.8); c.translate(MID, 740); c.scale(k, k); c.translate(-x, -y); } }, moved = (p, [x, y, k]) => p && TALL ? [MID + (p[0] - x) * k, 740 + (p[1] - y) * k, p[2]] : p;

function show(q, s, seed) {                                       // one thing lands, is drawn round and comes alive
  const from = q.draw[1], a = s - from - .15, u = q.u, h = landed(s); camera(s, seed); lay(q.mat); SHAKE = a > 0 ? Math.floor(N / 4) : 0;
  const k = clamp((s - q.draw[0]) / (q.draw[1] - q.draw[0])), parts = q.parts?.(s, a) ?? {}, all = [...(q.back ?? []), ...q.lines], done = share(all, k), n = q.back?.length ?? 0, back = q.back ?? [];
  const units = () => { c.translate(q.at[0], q.at[1]); c.scale(u, u); c.translate(-5, -5); }, inside = () => { const [x, y] = a > 0 && q.go ? q.go(a) : [0, 0], p = q.pivot ?? [5, 5]; c.translate(x, y); c.translate(...p); c.rotate(a > 0 ? q.turn?.(a) ?? 0 : 0); c.translate(-p[0], -p[1]); };
  c.save(); widen(fitOf(q)); units(); back.forEach((l, i) => line(l, done[i], u)); c.save(); inside();
  const pass = (over) => q.lines.forEach((l, i) => { if (!!l.over === over) { c.save(); place(parts[l.g]); line(l, done[n + i], u); c.restore(); } });
  pass(false); for (const [name, x, y, r, g] of q.pics) { c.save(); place(parts[g]); thing(name, x, y, 10, r, h); c.restore(); } if (h === 0 || s > 0) q.more?.(s, a, u); pass(true); c.restore(); c.restore();
  caption(...q.says, s, q.draw[0] > 8 ? 4 : from, q.quick ? .75 : 1.15);
  return { a };
}

// ---------------------------------------------------------------- the napkin, the plane, the name
const NAP = [L("5.6,6.2 5.6,3.9 8.2,3.9 8.2,6.2 5.6,6.2"), L("8.6,5 10.4,5"), L("9.9,4.5 10.4,5 9.9,5.5"), S("6.2,5 6.7,4.6 7.1,5.2 7.6,4.8"), L("5.6,8 14.6,8")];
const TOWER = [L("11.2,8 11.2,-.2 15.2,-.2 15.2,8"), L("13.2,-.2 13.2,-1.6"), L("13.2,-1.6 14.7,-1.2 13.2,-.8", { fill: "#fff" }), L("15.2,8 15.2,1.4 17.6,1.4 17.6,8"), L("12.6,8 12.6,6.8 13.8,6.8 13.8,8")];
const DESKFIT = [920, 470, 1.18];
function napkin(s) {
  camera(s, 41); lay("ink"); const h = landed(s), a = s - 3.4; SHAKE = a > 0 ? Math.floor(N / 4) : 0;
  c.save(); widen(DESKFIT); c.save(); c.translate(880, 470); c.rotate(-.05); const z = 1 + h * .5; c.shadowColor = "#0008"; c.shadowBlur = 26 + h * 60; c.shadowOffsetX = 10 + h * 200; c.shadowOffsetY = 16 + h * 300; c.scale(z, z); c.fillStyle = "#c08d58"; c.beginPath(); for (let i = 0; i <= 72; i++) { const e = i % 18 / 18, w = Math.floor(i / 18) % 4, j = (luck(i) - .5) * 5; c.lineTo(...[[-360 + 720 * e, -320 + j], [360 + j, -320 + 640 * e], [360 - 720 * e, 320 + j], [-360 + j, 320 - 640 * e]][w]); } c.fill(); c.shadowColor = "transparent"; c.clip();
  for (let i = 0; i < 900; i++) { c.fillStyle = luck(i) > .5 ? "#ffffff12" : "#5a300f16"; c.fillRect(-360 + luck(i + .2) * 720, -320 + luck(i + .7) * 640, 3 + luck(i + .9) * 9, 2); } for (const [x, y, w, d] of [[-3, -320, 6, 640], [-360, -3, 720, 6]]) { c.fillStyle = "#6b3d1730"; c.fillRect(x, y, w, d); c.fillStyle = "#ffffff28"; c.fillRect(x - (w < d ? 4 : 0), y - (w < d ? 0 : 4), w, d); } c.restore();
  const u = 60; c.save(); c.translate(880, 470); c.rotate(-.05); c.scale(u, u); c.translate(-10, -5.4); share(NAP, clamp((s - .5) / 1.7)).forEach((k, i) => line(NAP[i], k, u)); share(TOWER, clamp((s - 2.2) / 1.2)).forEach((k, i) => line(TOWER[i], k, u, 10));
  if (a > -.3) for (let i = 0; i < 20; i++) { const k = clamp((a + .3) * 9 - i * .45); if (k > 0) { c.fillStyle = "#ffd866"; c.fillRect(11.8 + (i % 4) * .8, .4 + Math.floor(i / 4) * 1.22, .42, .8 * k); } } if (a > .6) for (let i = 0; i < 6; i++) { const x = 10.6 - i * 1.0 + (a - .6) * .4; person(x, 8 - .15 * hop(a + i * .3, 1), .95, i % 2 ? 1 : -1).forEach((l) => line(l, clamp((a - .6) * 4 - i * .5), u, 7)); } c.restore();
  c.restore(); caption(...NAPKIN, s, 3.4);
}

// name, x, y, size, turn, when it lands (beats), where it falls first
const PLANE = [["broom", 1250, 545, 900, -Math.PI / 2, 2.5, [1180, 1010]], ["avocado", 1255, 440, 190, .1, 3.5, [225, 560]], ["kiwi", 1420, 455, 165, .2, 3, [1290, 800]], ["duck", 950, 355, 300, 0, 9.5, [960, 330]], ["watch", 1120, 560, 175, 0, 1.5, [1690, 610]], ["oilcan", 700, 360, 270, 0, 2, [690, 880]], ["banana", 955, 300, 520, Math.PI / 2, 1, [270, 830]], ["croissant", 870, 655, 560, 0, 0, [390, 270]], ["spectacles", 890, 838, 540, 0, .5, [980, 250]], ["bulb", 1585, 400, 130, .15, 4, [1010, 770]], ["lemon", 455, 555, 290, Math.PI / 2, 0.75, [1560, 290]], ["spoon", 300, 555, 470, 0, 3.25, [1600, 860]]];
const FALL = { broom: [960, 1650], avocado: [1430, 250], kiwi: [1480, 1130], watch: [1530, -170], oilcan: [520, 1130], banana: [400, -640], croissant: [900, -330], spectacles: [1230, -800], bulb: [1010, 1170], lemon: [440, 230], spoon: [900, 1420] };   // where they fall first in a tall picture
if (TALL) PLANE.forEach((p) => { p[6] = FALL[p[0]] ?? p[6]; });
const HULL = [S("560,440 700,425 830,420 860,455 1040,460 1100,420 1300,440 1500,480 1660,505"), S("560,680 760,705 1000,700 1240,665 1460,620 1660,585"), L("790,700 760,790"), L("990,700 1010,790"), S("1500,480 1540,360 1630,340 1650,500")], HULL2 = [S("820,425 850,330 880,290"), L("620,470 700,465"), L("620,500 680,497")];
function plane(s, still) {
  // 0-5 everything falls, 5-6.6 it finds its place, 6.6-9 the pen joins it, 9.5 the pilot, 11 it takes off
  const fly = clamp((s - 12) / 1.6), lift = ease(fly), away = Math.max(0, s - 12.2), roll = away * away * 10 + away * 110, gone = Math.max(0, s - 18.1);
  c.save(); camera(s, 77, .925); lay("blue"); if (lift) { c.globalAlpha = lift; lay("air"); c.globalAlpha = 1; c.strokeStyle = "#fff"; for (let x = -9 * 40 + roll % 200; x < 2300; x += 200) for (let i = 0; i < 5; i++) { c.globalAlpha = (i ? .07 : .18) * lift; c.fillStyle = "#fff"; c.fillRect(x + i * 40, OFF[1], 2, WORLD[1]); } for (let i = -6; i < (TALL ? 46 : 24); i++) { c.globalAlpha = (i % 5 ? .07 : .18) * lift; c.fillRect(OFF[0], 540 + (i - 11) * 40, WORLD[0], 2); } c.globalAlpha = 1; }
  if (roll) { SHAKE = Math.floor(N / 4); for (let i = 0; i < 9; i++) { const x = ((i * 377 + roll * (1 + luck(i) * .5)) % 2900) - 500, y = 60 + luck(i + .3) * (Y - 260), z = 40 + luck(i + .6) * 34; if (away * 5 < i * .6) continue; c.save(); c.globalAlpha = 1 - ease((gone - .5) / 1); c.translate(x, y); c.scale(z, z); line(CLOUD(0, 2, 1), 1, z); c.restore(); } }
  const t = Math.min(1, Math.max(0, (s - 4.9) / 1.5)); c.save(); if (TALL) { c.translate(MID, 850); c.scale(.84, .84); c.translate(-960, -480); } c.translate(960, 560); c.translate(-gone * gone * 260, 26 * Math.sin(away * 1.5) * lift - gone * gone * 150 - 50 * lift); c.rotate(lift * (.05 + .03 * Math.sin(away * 1.1)) + gone * .10); c.scale(1 + .02 * lift, 1 + .02 * lift); c.translate(-960, -560); c.translate(960, 480); c.scale(.84, .84); c.translate(-960, -525);
  const spin = s > 10.4 ? (s - 10.4) ** 1.5 * 5 : 0, floats = lift * .30, pose = PLANE.map(([n, x, y, z, r, b, f], i) => { const k = n === "duck" ? 1 : ease(t * 1.5 - i * .04), h = landed(s - b) + (n === "duck" ? 0 : .22 * Math.sin(k * Math.PI)); const big = n === "duck" ? 1 : 1.25; return [n, mix(f[0], x, k), mix(f[1], y, k), mix(z * big, z, k), mix(r + (n === "broom" ? .08 : (luck(i) - .5) * 1.6), r, k), h, s >= b - .5]; });
  const sy = spin ? Math.cos(spin) : 1, wheel = away * 1.3;
  for (const [n, x, y, z, r, h, on] of pose) if (on) shadow(n, x, y, z, r, h + floats * 300 / z, 1, n === "spoon" ? sy : 1);
  const k = clamp((s - 6.5) / 2.4), l = share([...HULL, ...HULL2], k); const g = (i) => line(i < 5 ? HULL[i] : HULL2[i - 5], l[i], 1, 10);
  const draw = (names) => pose.forEach(([n, x, y, z, r, h, on]) => { if (on && names.includes(n)) { thing(n, x, y, z, r, h, 1, n === "spoon" ? sy : 1, 0); if (n === "spoon" && spin) { c.globalAlpha = .55; thing(n, x, y, z, r, h, 1, -Math.sin(spin), 0); c.globalAlpha = 1; } if (n === "watch") { c.save(); c.translate(x, y + z * .11); c.rotate(r); c.strokeStyle = "#1c1a22"; c.lineCap = "round"; for (const [q, w, d] of [[-1.05 + s * .2, 5, .17], [.35 + s, 3, .25]]) { c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(q) * z * d, -Math.cos(q) * z * d); c.stroke(); } c.restore(); } } });
  draw(["avocado", "kiwi", "duck"]);
  if (l[0] >= 1 && l[1] >= 1) { c.save(); c.beginPath(); HULL[0].p.forEach((p) => c.lineTo(...p)); [...HULL[1].p].reverse().forEach((p) => c.lineTo(...p)); c.fillStyle = `rgba(23,84,160,${.9 * clamp((s - 8.2) * 2)})`; c.fill(); c.restore(); }
  draw(["broom", "oilcan", "bulb", "banana", "watch", "croissant", "spectacles", "spoon", "lemon"]); for (let i = 0; i < 8; i++) g(i);
  if (s > 8.6) { c.save(); const e = clamp((s - 8.4) * 3); c.translate(1255, 440); c.scale(19, 19); c.rotate(.1); c.translate(-5, -5); for (const q of [O(4.2, 2.2, .5, { fill: "#fff" }), O(5.9, 2.2, .5, { fill: "#fff" }), L("4.6,3.1 5.4,3.1 5,4 4.6,3.1", { fill: "#ffb03a", ink: "#ffb03a" })]) line(q, e, 19, 5); c.restore(); c.save(); c.translate(1420, 455); c.scale(16.5, 16.5); c.translate(-5, -5); for (const q of [O(3.6, 3.2, .5, { fill: "#fff" }), S("1.6,3.6 -.4,4.4 -2.2,6.4", { w: 1.4 })]) line(q, e, 16.5, 6); c.restore(); }
  if (s > 10.6) { const e = clamp((s - 10.6) / .5); for (const q of [O(874, 264, 38), S("910,254 960,240 1043,262"), S("1010,370 1060,352 1105,380 1155,350 1200,362", { w: 1.6 }), S("1006,392 1056,374 1101,402 1151,372 1194,386", { w: 1.6 })]) line(q, e, 1, 9); }
  if (spin) for (let i = 0; i < 7; i++) { const e = (away * .9 + i / 7) % 1; if (s - 10.4 < e) continue; c.globalAlpha = 1 - e; line(O(850 + e * 620, 235 - e * 90 + Math.sin(i * 3) * 20, 14 + e * 40), 1, 1, 7); c.globalAlpha = 1; }
  if (wheel) for (const x of [782, 998]) for (let i = 0; i < 3; i++) { const e = wheel + i * 1.05; line(L(`${x - Math.cos(e) * 60},${838 - Math.sin(e) * 60} ${x + Math.cos(e) * 60},${838 + Math.sin(e) * 60}`), 1, 1, 4); }
  c.restore(); if (s < 5) { c.globalAlpha = 1 - ease((s - 4.4) * 2.5); text(DESK, MID, TALL ? 1000 : 590, fits(DESK, 96, "Print", 700), out(s * 4) >= 1 ? 1 : 0, { font: "Print", weight: 700 }); c.globalAlpha = 1; } else if (s < 9) ; else if (s < 13.2) caption(...PILOT, s - 9.5, 1.3); else if (s < 17.6) text(TAKEOFF, MID, TALL ? 1560 : 985, fits(TAKEOFF, 128, "Hand"), (s - 13.6) / 1.4); c.restore();
}
const SHIFT = TALL ? [-930, 860] : [0, 0]; let BADGE;
function name(s) {
  camera(s, 5, .925); lay("blue"); SHAKE = Math.floor(N / 4); const nx = TALL ? MID : 800, ny = TALL ? 700 : 620; if (LOGO) { const f = Math.min((X - 260) / BADGE.width, 300 / BADGE.height), k = out((s - .4) * 1.5); c.globalAlpha = clamp((s - .4) * 4); c.drawImage(BADGE, nx - BADGE.width * f / 2, ny - 120 - BADGE.height * f / 2 + 40 * (1 - k), BADGE.width * f, BADGE.height * f); c.globalAlpha = 1; } else text(NAME, nx, ny, fits(NAME, 380, "Hand"), (s - .4) / 1.9); if (s > 2.3) { c.save(); c.globalAlpha = clamp((s - 2.3) * 4); text(TAGLINE, nx, ny + 160, fits(TAGLINE, 74, "Print", 700), 1, { font: "Print", weight: 700 }); c.restore(); }
  const q = THINGS[0], e = s - 3.4; if (e > 0) { const x = e < 1.6 ? mix(2150, 1290, out(e / 1.3)) : e < 2.6 ? 1290 : 1290 + (e - 2.6) ** 2 * 560, u = 52, bite = e < 1.9 ? .10 + .34 * hop(e, 1.4) : e < 2 ? .4 : .07; c.save(); c.translate(x + SHIFT[0], 500 + SHIFT[1]); c.rotate(.02 * wag(e, 2)); c.scale(u, u); c.translate(-1, -5.6); const parts = { jaw: [7.9, 5.1, bite], tail: [12, 5.6, .1 * wag(e, 2)], one: [10.4, 7, .4 * wag(e, 3)], two: [13.4, 7, -.4 * wag(e, 3)] };
    const pass = (o) => q.lines.forEach((l) => { if (!!l.over === o) { c.save(); place(parts[l.g]); line(l, 1, u); c.restore(); } }); pass(false); for (const [n, a, b, r, g] of q.pics) { c.save(); place(parts[g]); thing(n, a, b, 10, r); c.restore(); } pass(true); c.restore(); }
}

const SHOTS = [...THINGS.map((q, i) => [q.beats, (s) => show(q, s, i + 3)]), [8, napkin], [20, plane], [10, name]], STARTS = SHOTS.map((_, i) => SHOTS.slice(0, i).reduce((a, x) => a + x[0], 0)), END = STARTS[STARTS.length - 1] + 10.5;
const PLANE_AT = THINGS.length + 1, NAME_AT = PLANE_AT + 1;
function shot(b) { let q = 0; while (q + 1 < SHOTS.length && b >= STARTS[q + 1] - 1e-6) q++; const s = b - STARTS[q] - .5; TIP = null; BOLD = 1; SHOTS[q][1](s); return [q, s, TIP]; }
let last = -1;
function where(q, s) {   // the pen between two lines: it hovers, waits, runs away
  if (q === 0) { const a = s - 5.55; if (s < 1.6) return [mix(2300, 1290, ease((s - .7) / .9)), mix(300, 400, ease((s - .7) / .9)), 1]; if (a > 1.1) { const e = a - 1.1, b = Math.floor(e), f = e - b; return e > 3.4 ? [mix(170, -500, ease((e - 3.4) / .6)), 520, 1] : [210 - 26 * b - 60 * out(f * 3) * (1 - f), 470 + (f < .5 ? -90 : 40) * Math.sin(f * 6.28) * .5, .3 + .7 * hop(f, 1)]; } return [mix(1200, 260, ease(a / 1.1)), mix(930, 480, ease(a / 1.1)), 1]; }
  if (THINGS[q]?.duck) { const a = [[.8, 2100, 200], [1.5, 1420, 380], [2.1, 1360, 330], [2.5, 1330, 420], [2.9, 1470, 300], [4, 1260, 940]]; let i = 0; while (i + 2 < a.length && s > a[i + 1][0]) i++; const k = ease((s - a[i][0]) / (a[i + 1][0] - a[i][0])); return s < .8 ? [2300, 200, 1] : [mix(a[i][1], a[i + 1][1], k), mix(a[i][2], a[i + 1][2], k), 1]; }
  if (q === NAME_AT) { const e = s - 3.4; if (s < 2.2) return [500, 500, 1]; if (e < 1.95) return [mix(1230, 1330, ease((s - 2.2) / .8)), 560 + 10 * wag(s, 1), .8 * (1 - ease((e - 1.2) / .5))]; const x = e < 2.6 ? 0 : (e - 2.6) ** 2 * 560; return [1330 + x + 6 * wag(e, 6), 560, .1]; }
  if (q === PLANE_AT) return s > 6 && s < 6.6 ? [mix(2300, 560, ease((s - 5.8) / .8)), 440, 1] : s > 10.2 && s < 11.6 ? null : s > 13 && s < 13.7 ? [mix(2300, 520, ease((s - 13) / .6)), 980, 1] : null;
  return null;
}
stage.draw(async (t) => {
  await ready; if (LOGO) BADGE ??= await load(`assets/${LOGO}`); N = Math.round(t * FPS); const b = N / FPS / BEAT; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; const [q, s, tip] = shot(b); c.setTransform(1, 0, 0, 1, 0, 0);
  let p = tip && [...tip, 0]; const T = THINGS[q];
  if (!p) { p = where(q, s); if (p && TALL) p = T ? moved(p, fitOf(T)) : q === NAME_AT ? [p[0] + SHIFT[0], p[1] + (s < 2.2 ? 200 : SHIFT[1]), p[2]] : [p[0] - 420, p[1] + 500, p[2]]; } if (!p && (T || q < PLANE_AT)) { const d = T ? T.draw : [.5, 3.4], e = d[1] + (T?.quick ? .75 : 1.15); if (s < d[0]) p = moved([mix(2400, 1250, ease(s / d[0])), mix(200, 420, ease(s / d[0])), 1], T ? fitOf(T) : DESKFIT); else if (s > e) { const k = (s - e) ** 2; p = [MID + 390 + k * 900, (TALL ? 1540 : 960) + k * 200, 1]; } else p = TALL ? [200, 1540, 1] : [600, 960, 1]; }
  if (!p && q === PLANE_AT && s > 11.9 && s < 13) p = [MID + 370 + (s - 11.9) ** 2 * 1200, TALL ? 1540 : 960, 1];
  if (p) pen(...p);
});
