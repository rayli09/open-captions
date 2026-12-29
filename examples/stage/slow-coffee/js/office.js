// The building: three floors that can come apart, their furniture, everybody who works there, and the coffee machines.
const H = 1.9, W = 7, D = 4.2, SLAB = "#f4f1ea", WOOD = "#e9c79a", WALL = "#fbfaf6";
const MACHINES = [[0, 4.6, 2.2, -9], [1, -4.6, 1.9, FALL[0]], [2, 3.2, .7, FALL[1]], [0, -3.2, 2.6, FALL[2]]]; // [floor, x, z, when it comes]
const SKIN = ["#ffd3ae", "#e6ad80", "#b27245", "#74432a", "#f3c497"], HAIR = ["#2b1a14", "#5b321d", "#1a1a22", "#c98a3a", "#e9e2d6", "#a33b22"], WEAR = ["#ff6a48", "#ffc02e", "#3f6bff", "#1fb487", "#a884ff", "#ff8cc0", "#ffffff", "#28305f"];
const block = (x, y, z, w, h, d, color, round = .04, more) => thing([x, y + h, z], [w, h, d], Math.min(round, w, h, d), color, more);
function desk(x, z, side) { block(x, .36, z, .5, .025, .27, PAPER, .02); for (const s of [-1, 1]) block(x + s * .44, 0, z, .025, .18, .22, "#c9cbd6", .01); block(x, .43, z - side * .1, .19, .11, .015, NAVY, .01); block(x, .1, z + side * .42, .13, .09, .13, "#5a6ad0", .05); }
function plant(x, z, s = 1) { block(x, 0, z, .13 * s, .13 * s, .13 * s, "#e4744d", .05); for (let i = 0; i < 6; i++) ball([x + .15 * s * Math.cos(i * 2.1), (.42 + .1 * (i % 3)) * s, z + .15 * s * Math.sin(i * 2.1)], .15 * s, i % 2 ? "#2f9e6a" : "#48bd80"); }
const DESKS = [[], [], []]; // [x, z, side]
for (const x of [-6.1, -4.9, -3.7, -2.5, -1.3, -.1]) for (const z of [-1.9, .1]) for (const side of [-1, 1]) if (z < 0 || x < -2.5 + 2.6) DESKS[0].push([x, z + side * .29, side]);
for (const x of [-6.1, -4.9, -3.7]) for (const side of [-1, 1]) DESKS[1].push([x, -1.6 + side * .29, side]); for (const x of [-6.1, -4.9, -3.7]) for (const z of [-1.6, 1.4]) for (const side of [-1, 1]) DESKS[2].push([x, z + side * .29, side]);
const FURNITURE = [() => { // floor 1: desks, and the coffee corner
  DESKS[0].forEach((d) => desk(...d)); plant(-6.5, 3.6, 1.3); plant(6.4, -3.4, 1.4); block(3.4, 0, -2.6, .9, .16, .34, "#ff8f6b", .12); block(3.4, .3, -2.9, .9, .16, .1, "#ff8f6b", .09); block(6.5, 0, 2.2, .26, .42, 1.5, "#dfe3ee"); for (let i = 0; i < 4; i++) block(6.5, .84, 1.2 + i * .5, .07, .08, .07, ["#ffc02e", "#ff8cc0", "#7fd6ff", "#1fb487"][i], .04); plant(1.6, 3.5, .9);
}, () => { // floor 2: twelve people round one table
  DESKS[1].forEach((d) => desk(...d)); block(2.9, .36, .2, 2.35, .04, .72, WOOD, .04); for (const x of [1.2, 4.6]) block(x, 0, .2, .1, .18, .4, "#b98f5c"); block(6.6, .3, .2, .03, .62, 1.4, PAPER, .02); for (let i = 0; i < 9; i++) block(6.55, .5 + .3 * (i % 3), -.7 + .75 * Math.floor(i / 3) + .1 * (i % 2), .012, .09, .09, ["#ffd84a", "#ff8cc0", "#7fd6ff"][i % 3], .005);
  for (const [x, z, w, d] of [[-.6, .2, .03, 2.6], [3, -2.4, 3.6, .03]]) block(x, 0, z, w, .5, d, "#bcd9ee", .01); plant(-6.4, 3.5, 1.2); plant(6.2, 3.5, 1.2);
}, () => { // floor 3: the Innovation Lab. Nobody has ever sat on anything in it
  DESKS[2].forEach((d) => desk(...d)); for (const [x, z, w, d] of [[-2.3, .1, .03, 3.4]]) block(x, 0, z, w, .5, d, "#bcd9ee", .01);
  [[-1, -1.6], [-.6, 1.2], [.6, 2.7], [5.3, 2.5], [5.9, .4]].forEach(([x, z], i) => thing([x, .24, z], [.44, .26, .44], .25, ["#ff6a48", "#a884ff", "#ffc02e", "#1fb487", "#ff8cc0"][i]));
  block(3.4, .42, -2.4, 1.2, .03, .66, "#1fb487", .02); block(3.4, .48, -2.4, .015, .08, .7, PAPER, .01); for (const x of [2.5, 4.3]) block(x, 0, -2.4, .05, .2, .4, NAVY);
  block(1.1, 0, -.6, .42, .1, .42, NAVY, .08); block(1.1, .2, -.6, .16, .16, .16, "#c9cbd6", .05); ball([1.1, 1.0, -.6], .5, "#ffe37a"); // the great big bulb
  for (let i = 0; i < 5; i++) block(6.2 - i * .42, 0, -3.2, .19, .16 + .13 * i, .5, ["#3f6bff", "#a884ff", "#ff8cc0", "#ff6a48", "#ffc02e"][i], .03); plant(-1.7, 3.6, 1.1); plant(6.4, 3.6, 1.3);
}].map((make) => kept(() => { make(); // walls, a lift and thin columns
  block(-1.2, 0, -3.55, .95, .74, .55, "#d8dcea", .03); for (const s of [-1, 1]) block(-1.2 + s * .42, 0, -2.98, .34, .5, .02, "#aab2cc", .01);
  for (let x = -W + .1; x <= W; x += .985) block(x, 0, -D + .06, .028, .84, .028, "#aeb6d2", .01); for (const s of [-1, 1]) for (let z = -D + .06; z <= D; z += 1.03) block(s * (W - .08), 0, z, .028, s < 0 ? .84 : .3, .028, "#aeb6d2", .01);
}));
const ROOF = kept(() => { block(0, 0, 0, W, .06, D, WALL, .05); for (const [x, z, w] of [[-4.6, -1.8, 1], [-1.2, -3, .9], [3.6, -1.4, .7], [5, -1.4, .5]]) block(x, .12, z, w, .24, .55, "#d5daea", .05); for (let i = 0; i < 4; i++) block(1.2 + i * 1.3, .12, 2, .5, .03, .8, "#5063d8", .02, { turn: .3, axis: [1, 0, 0] }); });
const FRONT = kept(() => { for (let x = -W + .1; x <= W; x += .985) block(x, 0, D - .06, .028, .84, .028, "#aeb6d2", .01); });
// how high floor f stands at beat b: closed, apart, or gone up because one looks at the floor below
const apart = (b) => pick(1.75, 3) * (swing((b - OPENS) / 1.8) - .45 * swing((b - 61) / 1.6)) , UP = [[], [], [18.8, 47.4], []]; UP[1] = [24.8, 47.7];
const level = (f, b) => { const [go, back0] = UP[f] ?? [], y = f * (H + apart(b)); return go ? y + pick(17, 40) * (swing((b - go) / 1.5) - out((b - back0) / 1.7)) : y; };
// everybody: [floor, x, z, which way they look, when they come, machine they go to, when, when they go home]
const PEOPLE = []; const who = (f, x, z, yaw, more) => PEOPLE.push({ f, x, z, yaw, i: PEOPLE.length, come: 6.8 + 3 * hash(PEOPLE.length, 1), ...more });
DESKS.forEach((all, f) => all.forEach(([x, z, side], i) => { if (hash(i + 40 * f, 3) < (f ? .85 : .72)) who(f, x, z + side * .42, side > 0 ? Math.PI : 0); }));
for (let i = 0; i < 12; i++) who(1, 1 + (i % 6) * .76, .2 + (i < 6 ? -1.02 : 1.02), i < 6 ? 0 : Math.PI, { table: true });
const INSIDE = ([x, z]) => [clamp(x, -W + .4, W - .4), clamp(z, -D + .4, D - .4)];
const LINE = [[-.95, .45, .75], [.95, .4, -.75], [-1.65, .15, .9], [-2.35, .5, .8], [1.3, -.55, -.5], [-.75, -.75, .3], [-1.9, -.75, .6]]; // the first queue: beside the machine, never in front of it
for (let i = 0; i < 7; i++) { const [, x, z] = MACHINES[0], p = [x + LINE[i][0], z + LINE[i][1]]; who(0, p[0], p[1], LINE[i][2], { at: 0, queue: true }); }
{ const n = [0, 0, 0, 0]; for (const p of PEOPLE) { if (p.queue) continue; const m = p.f === 1 ? 1 : p.f === 2 ? 2 : 3, k = n[m]++, a = k * 2.4 + .6, r = .75 + .3 * Math.sqrt(k), [, x, z, t] = MACHINES[m]; p.at = m; p.to = INSIDE([x + r * Math.cos(a) * 1.25, z + Math.abs(r * Math.sin(a)) * (k % 4 === 3 ? -1 : 1)]); p.go = t + 1 + .22 * k; p.back = HOME + .12 * (p.i % 14); } PEOPLE.filter((p) => p.queue).forEach((p, i) => { p.back = HOME + .3 * i; p.home = [-6 + i * 1.2, 1.6]; }); }
const jump = (from, to, t, high) => { const k = clamp(t); return [mix(from[0], to[0], k), high * 4 * k * (1 - k), mix(from[1], to[1], k)]; };
function person(p, b) { // where somebody is: [x, y above the floor, z, at a machine?]
  if (p.queue) return b < p.back ? [p.x, 0, p.z, 1] : [...jump([p.x, p.z], p.home, (b - p.back) / 1.3, 1.1), 0]; if (b < p.go) return [p.x, 0, p.z, 0]; if (b < p.back) return [...jump([p.x, p.z], p.to, (b - p.go) / 1.2, 1.2), 1]; return [...jump(p.to, [p.x, p.z], (b - p.back) / 1.3, 1.1), 0];
}
function people(b, floors) {
  for (const p of PEOPLE) { if (!floors.includes(p.f)) continue; const k = back((b - p.come) / .7); if (k <= .02) continue; let [x, y, z, warm] = person(p, b); const floor = level(p.f, b) + .06, near = MACHINES[p.at], sits = !warm && y < .01, busy = warm && y < .01;
    let yaw = p.yaw; if (busy) { yaw = p.queue ? p.yaw : Math.atan2(near[1] - x, near[2] - z) + 1.4 * (hash(p.i, 8) - .5) ; if (!p.queue && Math.cos(yaw) < -.2) yaw = Math.PI - yaw; }
    const bounce = busy ? .05 * Math.abs(Math.sin(Math.PI * (b + hash(p.i, 5)) * (b > 52 ? 1 : .5))) * (b > 52 ? 2 : 1) : 0, s = k * (p.queue ? 1 : .98), drop = sits && !p.table ? -.02 : 0, h = floor + y + bounce + drop, skin = SKIN[p.i * 7 % 5], hair = HAIR[p.i * 5 % 6], wear = WEAR[(p.i * 3 + p.f) % 8], shut = (b + p.i * .71) % 3.7 < .13 ? .1 : p.table ? .42 : 1, sad = b > COOL + .4 || p.table ? 2 : 1;
    thing([x, h + .3 * s, z], [.17 * s, .3 * s, .15 * s], .148 * s, wear); const up = busy ? .16 : 0, sx = Math.sin(yaw), cz = Math.cos(yaw); ball([x + sx * .02, h + .76 * s, z + cz * .02], .19 * s, skin, [yaw, up, shut, sad]); ball([x - sx * .055, h + .82 * s, z - cz * .055], .188 * s, hair); if (p.i % 3 === 0) ball([x - sx * .16, h + .98 * s, z - cz * .16], .085 * s, hair);
    if (busy && p.i % 2) block(x + sx * .24 + cz * .1, h + .4, z + cz * .24 - sx * .1, .045, .055, .045, PAPER, .03);
  }
}
function machine([f, x, z, t], b, floors) { // it falls from above and lands with a bounce
  if (!floors.includes(f) || b < t - .5) return; const k = (b - t + .5) / .5, drop = k < 1 ? pick(9, 24) * (1 - k * k) : .16 * Math.max(0, Math.sin((b - t) * 6)) * Math.exp(-3 * (b - t)), y = level(f, b) + .06 + drop, red = "#e8301f"; const at = (dx, dy, dz, w, h, d, c, r, m) => block(x + dx, y + dy, z + dz, w, h, d, c, r, m);
  at(0, 0, 0, .5, .22, .3, "#fbfaf6", .03); at(0, .44, -.06, .27, .05, .24, NAVY, .03); at(0, .54, -.14, .27, .25, .16, red, .07); at(0, .86, 0, .27, .13, .24, red, .07); at(0, 1.12, -.02, .15, .09, .13, "#6b3a1e", .05); at(0, .78, .1, .05, .05, .05, "#c9cbd6", .02); at(0, .95, .235, .13, .055, .012, "#0c0f24", .01); at(0, .54, .1, .06, .07, .06, PAPER, .04);
  const d = (b * .5) % 1; if (b < COOL) ball([x, y + .8 - .14 * d * d, z + .1], .018, "#4a2412"); at(.36, .44, .02, .06, .1, .06, "#ffc02e", .04);
}
function ideas(b, floors) { // small bulbs that rise from heads where people wait
  for (let n = Math.max(0, Math.floor((b - 28.5) * 3)); n <= (b - 26) * 3; n++) { const t0 = 26 + n / 3, t = b - t0; if (t < 0 || t > 2.4 || t0 > COOL - .6) continue; if (t0 > 33 && t0 < 48 && n % 5) continue; for (let j = 0; j < (b > 50 ? 4 : 1); j++) { const list0 = PEOPLE.filter((p) => floors.includes(p.f) && (p.queue || t0 > p.go + 1.3)); if (!list0.length) return; const p = list0[Math.floor(hash(n, 20 + j) * list0.length)], [x, , z] = person(p, b); const k = back(t / .4) * (1 - clamp((t - 1.7) / .7)); if (k > .02) { const y = level(p.f, b) + 1.2 + .5 * out(t / 2.4); ball([x, y, z], .1 * k, "#ffe35a"); block(x, y - .16 * k, z, .035 * k, .03 * k, .035 * k, "#8b90a8", .01); } } }
}
const warmth = (b) => MACHINES.map(([f, x, z, t], i) => { const grow = i ? out((b - t - .6) / 3) : swing((b - 25.6) / 5), cool = 1 - swing((b - COOL) / 2.2); return [x - .4, level(f, b), z + .3, 1.05 * grow * cool, i ? mix(1, 3.4, grow) : mix(1, 2.5, grow) + .9 * swing((b - 50) / 4)]; });
function office(b, floors) {
  const map = clamp((b - MAP) / 1.4); for (const f of floors) { const y = level(f, b); thing([0, y, 0], [W, .06, D], .03, SLAB, { face: [map, 0, 0, -1] }); again(FURNITURE[f], y + .06); if (b < OPENS + 1.2) { const s = kept(() => again(FRONT, 0)); s.plain.forEach((v, i) => { if (i % 20 === 1) s.plain[i] = v - 1.8 * swing((b - OPENS) / 1); }); again(s, y + .06); } }
  if (b < OPENS + 3) again(ROOF, 3 * H + apart(b) * 2 + pick(14, 34) * swing((b - OPENS + .1) / 1.8)); people(b, floors); MACHINES.forEach((m) => machine(m, b, floors)); ideas(b, floors); HEAT = warmth(b);
}
