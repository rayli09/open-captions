// Words heard wrong.
for (const w of stage.words) w.text = w.text.replace("E-Mend", "Emend").replace("Wiki", "wiki").replace("somebody", "Somebody").replace(/^company,$/, "company").replace("wiki,", "wiki");
const cue = (words, after = 0) => stage.cue(words, after);
const CUTS = [0, 2.25, 10.1667, 18.375, 25, 26.7083, 33.625, 38.0417, stage.duration];

// Everything drawn: strokes with the moments the pen starts and lifts, wiped away at `until`.
const glass = [], said = [], DRYING = 1;
const till = (t) => CUTS.find((c) => c > t + .02);
function draw(from, to, parts, { until = till(from), back = false } = {}) {
  const hop = 26, speed = (to - from) / parts.reduce((sum, s) => sum + s.length + hop, -hop);
  for (const s of parts) {
    glass.push({ ...s, from, to: from += s.length * speed, until, back });
    glass.at(-1).from = glass.at(-1).to - s.length * speed;
    from += hop * speed;
  }
}
const wide = (text, size) => [...text].reduce((sum, l) => sum + ALPHABET[l][0] + 20, -20) * size / 100;
function letters(text, x, y, size, style) {
  return [...text].flatMap((letter, i) => {
    const [width, lines] = ALPHABET[letter], parts = strokes(lines, { ...style, x, y: y + wobble(i, y) * size * .035,
      size: size * (1 + wobble(i, x) * .05), lean: .1 + wobble(i, x + y) * .035 });
    x += (width + 20) * size / 100;
    return parts;
  });
}
function write(text, from, to, x, y, size, style, how) {
  said.push([from, how?.until ?? till(from), text]);
  draw(from, to, letters(text, x, y, size, style), how);
}
const S = strokes;
const thin = { nib: 9 }, mid = { nib: 13 }, bold = { nib: 19 }, sun = { nib: 11, ink: YELLOW }, fat = { nib: 34, ink: YELLOW };

// Things that move are painted three times over, a little differently, so that their lines shiver.
const sheet = (width, height, x, y, parts, wet = .35) => {
  const g = new OffscreenCanvas(width, height).getContext("2d");
  g.translate(x, y);
  for (const s of parts) pull(g, s, 1, wet);
  return { canvas: g.canvas, x, y };
};
const thrice = (make, box) => { const made = []; for (const i of [0, 1, 2]) Object.defineProperty(made, i, { get: () => (made[`_${i}`] ??= sheet(...box, make())) }); return made; };
const actors = [];
/** Draws `sprite` at { x, y, turn, sx, sy } while it plays. `back` puts it behind her. */
const act = (from, until, sprite, where, back = false) => actors.push({ from, until, sprite, where, back });

// The wiki: a page with a face and legs. 0,0 is the middle of its foot edge.
const PAGE = "M-100 -290C-40 -296 20 -292 58 -294C74 -278 90 -262 104 -246C102 -160 106 -80 102 0C40 5 -40 1 -102 3C-106 -90 -100 -190 -103 -292M58 -292C56 -276 58 -260 56 -246C72 -243 88 -245 104 -247";
const LINES = "M-70 -78C-30 -82 20 -76 66 -80M-70 -48C-40 -52 0 -46 34 -50";
const EYES = "M-34 -206C-46 -206 -48 -178 -36 -176C-24 -176 -24 -206 -36 -207M30 -206C18 -206 16 -178 28 -176C40 -176 40 -206 28 -207";
const SHUT = "M-52 -190C-44 -180 -30 -180 -22 -190M14 -190C22 -180 36 -180 44 -190";
const FEAR = "M-36 -218C-58 -218 -58 -172 -36 -172C-14 -172 -14 -218 -38 -218M28 -218C6 -218 6 -172 28 -172C50 -172 50 -218 26 -218M-34 -196C-32 -194 -32 -192 -34 -190M30 -196C32 -194 32 -192 30 -190M-24 -124C-14 -138 14 -138 26 -122C16 -110 -12 -110 -24 -124";
const SMILE = "M-34 -140C-16 -118 18 -118 40 -142";
const LEGS = ["M-40 4C-42 26 -40 44 -42 62C-52 64 -62 62 -70 64M40 4C42 26 40 44 42 62C52 64 62 62 72 64",
  "M-40 4C-54 22 -66 36 -84 44C-90 38 -96 32 -100 24M40 4C56 20 50 40 66 58C76 60 84 58 94 60",
  "M-40 4C-30 22 -44 40 -34 60C-44 62 -54 60 -62 62M40 4C30 24 14 34 -4 36C-10 30 -14 26 -16 18"];
const page = (face, legs, more = "") => S(PAGE, mid).concat(S(face, mid), more ? S(more, { nib: 8 }) : [], S(LEGS[legs], mid));
const BOX = [420, 460, 210, 340];

// A robot, 0,0 at the middle of its feet.
const HEAD = "M-70 -230C-24 -236 30 -232 72 -234C76 -200 70 -168 74 -134C28 -130 -26 -134 -72 -130C-76 -164 -70 -198 -73 -232M0 -234C2 -248 -2 -262 0 -276M0 -276C-12 -278 -12 -296 0 -297C12 -296 12 -278 1 -276";
const BODY = "M-52 -126C-56 -92 -50 -60 -54 -28C-18 -24 20 -28 54 -25C58 -60 50 -92 54 -128M-26 -24C-28 -14 -26 -6 -27 2C-34 3 -42 2 -48 3M26 -24C28 -14 26 -6 27 2C34 3 42 2 48 3";
const HOLD = "M-54 -100C-72 -88 -78 -70 -62 -58M54 -100C72 -88 78 -70 62 -58";
const SHEET = "M-60 -106C-20 -112 20 -104 60 -109C64 -80 58 -56 62 -30C22 -26 -20 -32 -60 -27C-64 -52 -58 -80 -61 -107";
const robotEyes = (dx) => `M${-34 + dx} -190C${-44 + dx} -190 ${-44 + dx} -168 ${-34 + dx} -168C${-24 + dx} -168 ${-24 + dx} -190 ${-35 + dx} -190M${32 + dx} -190C${22 + dx} -190 ${22 + dx} -168 ${32 + dx} -168C${42 + dx} -168 ${42 + dx} -190 ${31 + dx} -190M-16 -150C-6 -146 8 -146 18 -150`;
const heart = (x, y, k) => `M${x} ${y + 22 * k}C${x - 10 * k} ${y + 8 * k} ${x - 26 * k} ${y - 2 * k} ${x - 18 * k} ${y - 14 * k}C${x - 10 * k} ${y - 22 * k} ${x - 2 * k} ${y - 14 * k} ${x} ${y - 6 * k}C${x + 4 * k} ${y - 16 * k} ${x + 14 * k} ${y - 20 * k} ${x + 19 * k} ${y - 12 * k}C${x + 24 * k} ${y} ${x + 8 * k} ${y + 10 * k} ${x - 1 * k} ${y + 23 * k}`;
const RBOX = [260, 340, 130, 320];
const reader = (dx, love) => S(HEAD + BODY, mid).concat(love ? S(heart(-33, -180, .95) + heart(33, -180, .95), { nib: 14, ink: YELLOW }) : S(robotEyes(dx), mid), S(SHEET, { nib: 9 }), S(HOLD, mid), S("M-40 -84C-14 -88 14 -82 40 -86M-40 -64C-14 -68 14 -62 40 -66M-40 -46C-20 -49 0 -44 18 -47", { nib: 6 }));

const at8 = (t) => Math.floor(t * 8) % 3;
const pop = (t, d = .22) => { const u = Math.min(1, Math.max(0, t / d)); return u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; };

// 1. Your company wiki is lying to you: its nose grows until it reaches her.
{
  const lying = cue("lying");
  const wiki = thrice(() => page(EYES, 0, LINES), BOX), smug = thrice(() => page(SHUT + SMILE, 0, LINES), BOX);
  act(0, CUTS[1], (t) => (t < lying ? wiki : smug)[at8(t)], (t) => ({ x: 330, y: 930 + Math.abs(Math.sin(t * 7)) * -6 }));
  write("WIKI", cue("wiki"), cue("wiki") + .3, 262, 540, 62, bold, {});
  draw(lying - .05, lying + .62, S("M338 768C460 764 580 748 770 738C784 742 784 762 770 764C600 776 460 790 340 792", { nib: 15, ink: YELLOW }), {});
  write("LYING", lying, lying + .5, 292, 84, 400, { nib: 62, ink: YELLOW }, { back: true });
}

// 2. Nobody read it: it sleeps under cobwebs. Then the robots come, and believe it.
{
  const asleep = thrice(() => page(SHUT, 0, LINES), BOX), awake = thrice(() => page(EYES + SMILE, 0, LINES), BOX);
  const now = cue("But now", 4.5);
  act(cue("For years") + .1, CUTS[2], (t) => (t < now ? asleep : awake)[at8(t)], (t) => { const p = pop(t - 2.45); return { x: 235, y: 640, sx: p, sy: p * (t < now ? 1 + .02 * Math.sin(t * 3) : 1) }; });
  draw(2.7, 3.5, S("M130 346C96 340 66 342 34 350M34 350C38 392 52 430 78 462M130 348C108 372 90 400 78 460M34 350C64 380 74 410 78 460M50 392C68 382 88 380 110 384M62 430C70 424 80 422 92 424", { nib: 6 }), { until: now });
  write("Z", 3.0, 3.12, 360, 300, 60, thin, { until: now }); write("Z", 3.35, 3.47, 420, 212, 84, mid, { until: now }); write("Z", 3.75, 3.9, 500, 100, 116, bold, { until: now });
  const agents = cue("AI agents"), believe = cue("believe"), all = cue("All of");
  const looks = [-12, 0, 12].map((dx) => thrice(() => reader(dx), RBOX)), love = thrice(() => reader(0, true), RBOX);
  [[1450, 470, 0, .9], [1700, 400, .22, .95], [1790, 760, .44, 1.05], [1530, 800, all - agents, .95]].forEach(([x, y, late, k], i) =>
    act(agents + late, CUTS[2], (t) => t > believe + i * .1 ? love[at8(t + i)] : looks[[0, 1, 2, 1][Math.floor(t * 4 + i) % 4]][at8(t + i)],
      (t) => { const p = pop(t - agents - late) * k, joy = t > believe + i * .1 ? Math.abs(Math.sin((t + i * .13) * 8)) * 16 : 0; return { x, y: y - joy, sx: p, sy: p }; }));
  write("AI AGENTS", agents, agents + .6, 1330, 34, 62, sun, { until: believe });
  write("EVERY WORD", cue("every word") - .03, cue("every word") + .5, 1290, 28, 78, { nib: 18, ink: YELLOW }, {});
}

// 3. A full refund, by a very polite robot.
{
  const last = cue("Last month"), refund = cue("a full refund"), policy = cue("policy", 13), dropped = cue("dropped"), polite = cue("so polite");
  const arm = "M54 -100C80 -104 100 -112 122 -126", bag = "M150 -190C130 -196 120 -206 126 -220C140 -214 160 -214 176 -221C180 -206 170 -196 156 -190C190 -166 204 -120 186 -92C166 -76 132 -78 114 -92C98 -122 116 -168 148 -189";
  const BIG = [420, 380, 160, 330];
  const make = (eyes, more = []) => S(HEAD + BODY, mid).concat(S(eyes, mid), more);
  const waits = thrice(() => make(robotEyes(-10) + "M-54 -100C-72 -80 -72 -60 -66 -40M54 -100C72 -80 72 -60 66 -40"), BIG);
  const gives = thrice(() => make(robotEyes(10) + "M-54 -100C-72 -80 -72 -60 -66 -40" + arm, S(bag, sun).concat(S("M166 -150C156 -160 136 -156 136 -144C138 -130 166 -134 164 -118C160 -106 140 -106 132 -116M150 -168C149 -146 151 -120 150 -98", { nib: 7, ink: YELLOW }))), BIG);
  const bows = thrice(() => make("M-50 -176C-42 -188 -28 -188 -20 -176M18 -176C26 -188 40 -188 48 -176M-24 -156C-8 -142 10 -142 26 -156" + "M-54 -100C-30 -84 -10 -76 14 -78M54 -100C78 -120 92 -150 88 -184", S("M52 -196C74 -204 106 -204 128 -198M66 -202C62 -222 64 -240 66 -256C84 -260 100 -260 114 -254C114 -236 116 -220 114 -204", mid)), BIG);
  act(last + .15, CUTS[3], (t) => (t < refund ? waits : t < polite ? gives : bows)[at8(t)], (t) => {
    const k = 1.75 * pop(t - last - .15), b = smooth((t - polite) / .3) * (1 - smooth((t - polite - .95) / .3));
    return { x: 1290, y: 860, sx: k, sy: k * (1 + .05 * Math.sin(Math.min(1, Math.max(0, (t - refund) / .3)) * Math.PI)), turn: b * .42 };
  });
  write("FULL", refund + .2, refund + .5, 1410, 50, 124, { nib: 25, ink: YELLOW }, { until: polite }); write("REFUND", refund + .5, refund + .95, 1290, 196, 112, { nib: 25, ink: YELLOW }, { until: polite });
  const old = thrice(() => S(PAGE, mid).concat(S(SHUT, mid), S(LINES + "M-70 -110C-30 -114 20 -108 66 -112", { nib: 8 })), BOX);
  act(policy, CUTS[3], (t) => old[at8(t)], (t) => { const u = Math.max(0, t - dropped), p = pop(t - policy); return { x: 1770, y: 850 + 900 * u * u, turn: u * 1.5, sx: .9 * p, sy: .9 * p }; });
  write("SO POLITE", polite, polite + .55, 1090, 100, 128, { nib: 27, ink: YELLOW }, {});
}

// 4. What the wiki doesn't know.
{
  const the = 18.45, march = cue("March"), twice = cue("twice"), guy = cue("the guy"), nine = cue("page nine"), gone = cue("doesn't even"), until = CUTS[4];
  draw(the, the + .45, S("M70 150C220 142 380 150 540 144C546 380 540 620 548 860C380 868 220 860 66 868C60 630 68 390 62 148", bold));
  write("REFUNDS", the + .1, the + .5, 112, 200, 62, thin); draw(march, march + .16, S("M96 236C200 226 330 244 474 226", { nib: 20, ink: YELLOW }));
  write("PRICE", cue("The price"), cue("The price") + .3, 112, 340, 62, thin);
  draw(cue("changed twice"), cue("changed twice") + .14, S("M96 366C180 356 270 370 372 358", { nib: 18, ink: YELLOW })); draw(twice + .05, twice + .2, S("M98 392C190 380 280 396 380 380", { nib: 18, ink: YELLOW }));
  write("PAGE 9", nine, nine + .3, 112, 480, 62, thin);
  const MAN = "M0 -190C-26 -192 -28 -148 -2 -146C26 -146 26 -190 -2 -190M0 -146C2 -116 -2 -90 0 -66", STEP = ["M0 -66C-10 -44 -22 -22 -34 0C-26 2 -20 0 -14 1M0 -66C12 -44 20 -22 34 -2C42 0 48 -2 54 -1M0 -128C-14 -112 -24 -100 -36 -92M0 -128C14 -114 26 -104 38 -98", "M0 -66C-4 -44 -2 -22 -6 0C2 2 8 0 14 1M0 -66C8 -48 4 -34 -8 -22M0 -128C-4 -112 -4 -100 -6 -86M0 -128C6 -112 6 -100 10 -88"];
  const men = STEP.map((s) => thrice(() => S(MAN + s, mid), [160, 240, 80, 215]));
  act(guy, until, (t) => men[t > gone ? Math.floor(t * 6) % 2 : 1][at8(t)], (t) => ({ x: 300 - Math.max(0, t - gone) * 330, y: 850, sx: 1.25 * (t > gone ? -1 : 1), sy: 1.25 * pop(t - guy) }));
  draw(gone, gone + .16, S("M96 520C190 508 290 524 402 508", { nib: 20, ink: YELLOW }));
}

// 5. The name, with the mark an editor writes where something goes in.
{
  const built = cue("built"), name = cue("Emend");
  write("SO WE BUILT", cue("So we"), built + .3, 1060, 260, 70, thin);
  write("EMEND", name - .04, name + .42, 1050, 380, 190, { nib: 36 });
  draw(name + .42, name + .6, S("M1530 690C1552 660 1574 628 1594 606C1614 634 1632 660 1656 692", fat));
}

// 6. Said once in a meeting, right on every page.
{
  const says = cue("Somebody says"), thirty = cue("30 days"), finds = cue("Emend finds"), sixty = cue("says 60"), fixes = cue("fixes it");
  draw(says, says + .35, S("M1080 470C1080 420 1160 420 1160 470C1160 520 1080 520 1080 468M1040 640C1044 570 1076 540 1122 540C1168 540 1198 572 1202 640", mid), { until: finds });
  draw(cue("in a meeting"), cue("in a meeting") + .4, S("M1010 650C1300 640 1560 656 1850 646", bold).concat(S("M1420 470C1420 430 1488 430 1488 470C1488 512 1420 512 1420 468M1384 636C1388 572 1416 546 1454 546C1494 546 1520 574 1524 636M1700 470C1700 430 1768 430 1768 470C1768 512 1700 512 1700 468M1664 636C1668 572 1696 546 1734 546C1774 546 1800 574 1804 636", thin)), { until: finds });
  draw(thirty - .5, thirty - .2, S("M1190 400C1210 380 1220 356 1222 330C1100 320 1090 110 1250 96C1420 84 1620 84 1740 100C1860 120 1850 310 1730 326C1580 344 1400 340 1270 334C1244 360 1220 384 1190 402", mid), { until: finds });
  write("30 DAYS", thirty - .1, thirty + .45, 1234, 158, 108, { nib: 24, ink: YELLOW }, { until: finds });
  const LEAF = "M0 0C60 -6 120 2 176 -2C180 70 174 150 178 222C120 228 60 220 -2 226C-6 150 2 76 -2 0";
  const spots = [[1010, 90], [1240, 70], [1470, 96], [1700, 74], [1240, 330], [1470, 352], [1700, 334]];
  spots.forEach(([x, y], i) => {
    const from = finds + .12 + i * .17, fix = fixes - .28 + i * .11, k = { x, y };
    draw(from, from + .16, S(LEAF, { ...k, nib: 9 }));
    draw(sixty - .9 + i * .12, sixty - .7 + i * .12, letters("60", x + 54, y + 24, 56, { nib: 10 }));
    draw(fix, fix + .08, S("M34 58C60 48 110 62 146 46", { ...k, nib: 16, ink: YELLOW }));
    draw(fix + .1, fix + .28, letters("30", x + 40, y + 98, 84, { nib: 18, ink: YELLOW }));
  });
  said.push([sixty, CUTS[6], "60"], [fixes, CUTS[6], "30"]);
}

// 7. Open to everyone. The wiki looks at the chipper, and doesn't like it.
{
  const open = cue("open"), bring = cue("Bring us"), wont = cue("We won't");
  write("EMEND IS", CUTS[6] + .1, open, 90, 90, 74, thin, { until: bring - .1 });
  write("OPEN", open, open + .4, 84, 200, 210, { nib: 42, ink: YELLOW }, { until: bring - .1 });
  const fear = [0, 1, 2].map((l) => thrice(() => page(FEAR, l), BOX)), calm = thrice(() => page(SHUT + SMILE, 0, LINES), BOX);
  act(bring - .05, CUTS[7], (t) => (t < wont + .5 ? fear[0] : calm)[at8(t)], (t) => { const shake = t < wont + .5 ? Math.sin(t * 70) * 5 : 0, p = pop(t - bring + .05); return { x: 300 + shake, y: 800, sx: 1.2 * p, sy: 1.2 * p }; });
  write("PHEW", wont + .75, wont + 1.05, 190, 300, 90, sun);
}

// 8. Another one was less lucky.
{
  const start = CUTS[7], run = 1.0, hop = .5, hr = cue("HR's");
  const legs = [1, 2].map((l) => thrice(() => page(FEAR, l).concat(letters("HR", -44, -92, 74, { nib: 14, ink: YELLOW })), BOX));
  act(start, start + run + hop, (t) => legs[Math.floor(t * 11) % 2][at8(t)], (t) => {
    const s = t - start; if (s < run) return { x: -120 + 1420 * s / run, y: 930 - Math.abs(Math.sin(s * 17)) * 34, turn: .1 };
    const u = (s - run) / hop; return { x: 1300 + 470 * u, y: 930 - 1150 * u + 830 * u * u, turn: .1 + u * 1.6, sx: 1 - .72 * u, sy: 1 - .72 * u };
  });
  const bits = [0, 1, 2, 3].map((n) => sheet(80, 80, 40, 40, S("M-20 -14C-6 -18 8 -12 20 -16C22 -4 18 8 21 16C8 18 -8 14 -21 17C-23 6 -18 -4 -21 -15", { nib: 8, ink: n % 2 ? YELLOW : WHITE })));
  for (let i = 0; i < 24; i++) {
    const from = start + run + hop + .08 + i * .045, a = chance(i + 3), b = chance(i * 3 + 9);
    act(from, stage.duration, () => bits[i % 4], (t) => { const s = t - from, floor = 900 + 110 * b;
      const x = 1385 - (960 + 330 * a) * (1 - Math.exp(-s * 1.7)), y = Math.min(floor, 215 - (420 + 160 * b) * s + 430 * s * s);
      return { x, y, turn: y < floor ? s * (1.5 + 2 * a) : a * 6 }; });
  }
  write("EMEND", hr + .75, hr + 1.2, 90, 130, 130, { nib: 26 });
  draw(hr + 1.2, hr + 1.36, S("M420 330C434 312 448 292 462 276C476 294 490 312 506 332", { nib: 24, ink: YELLOW }));
}

const PAINT = `
    uniform sampler2D paint;
    const vec2 px = 1. / vec2(1920, 1080);
    float tall(vec2 p, float lod) { return textureLod(paint, at + p * px, lod).g; }
    void main() {
      vec4 here = texture(paint, at); float there = here.a, thick = here.g / max(there, .01), wet = here.b / max(there, .01);
      vec2 fine = vec2(tall(vec2(1, 0), 0.) - tall(vec2(-1, 0), 0.), tall(vec2(0, 1), 0.) - tall(vec2(0, -1), 0.));
      vec2 body = vec2(tall(vec2(3, 0), 1.5) - tall(vec2(-3, 0), 1.5), tall(vec2(0, 3), 1.5) - tall(vec2(0, -3), 1.5));
      vec3 n = normalize(vec3(-.62 * fine - .55 * body, 1)), lamp = normalize(vec3(-.55, -.65, .6));
      float rim = smoothstep(1., .55, textureLod(paint, at, 2.).a);
      vec3 white = mix(vec3(.86, .83, .76), vec3(1., .98, .925), smoothstep(.3, .75, thick)) * mix(vec3(1), vec3(.93, .9, .85), rim);
      vec3 yellow = mix(vec3(.9, .58, .04), vec3(1., .8, .13), smoothstep(.3, .75, thick)) * mix(vec3(1), vec3(.93, .8, .55), rim);
      vec3 seen = mix(white, yellow, here.r / max(there, .01)) * (.45 + .55 * max(dot(n, lamp), 0.) / lamp.z);
      float glint = pow(max(dot(n, normalize(lamp + vec3(0, 0, 1))), 0.), mix(26., 70., wet)) - pow(normalize(lamp + vec3(0, 0, 1)).z, mix(26., 70., wet));
      seen += max(glint, 0.) * mix(.3, 1.7, wet) * vec3(1., .97, .9);
      there *= mix(.86, .985, smoothstep(.3, .7, thick));
      float shadow = .34 * textureLod(paint, at - vec2(3, 5) * px, 2.2).a + .22 * textureLod(paint, at - vec2(5, 9) * px, 3.5).a;
      colour = vec4(clamp(seen, 0., 1.) * there, there + shadow * (1. - there));
    }`;
const sheets = [[stage.shader(ink, PAINT), false], [stage.shader(behind, PAINT), true]].map(([shine, back]) => ({ shine, back,
  pen: new OffscreenCanvas(1920, 1080).getContext("2d"), dried: new OffscreenCanvas(1920, 1080).getContext("2d"), known: "" }));

// Small captions: each sentence in as few lines as fit, about even, and none ends on a word that leans on the next.
const lines = [];
{
  const sentences = [];
  for (const w of stage.words) {
    const before = sentences.at(-1)?.at(-1);
    if (!before || /[.?!]$/.test(before.text) || CUTS.some((c) => c > before.start && c <= w.start)) sentences.push([w]);
    else sentences.at(-1).push(w);
  }
  const size = (l) => l.map((w) => w.text).join(" ").length, weak = /^(a|an|the|that|still|in|on|and|we|who|it|are|two|full|every|your|nobody|says|doesn't|even)$/i;
  for (const words of sentences) {
    const ideal = size(words) / Math.ceil(size(words) / 36), best = [{ cost: 0, from: -1 }];
    for (let to = 1; to <= words.length; to++) for (let from = 0; from < to; from++) {
      const line = words.slice(from, to), long = size(line);
      if (long > 40 && from < to - 1) continue;
      const last = line.at(-1).text, cost = best[from].cost + (long - ideal) ** 2 + (to < words.length && weak.test(last) ? 150 : 0) - (/,$/.test(last) ? 60 : 0);
      if (!best[to] || cost < best[to].cost) best[to] = { cost, from };
    }
    const cut = [];
    for (let to = words.length; to > 0; to = best[to].from) cut.unshift(words.slice(best[to].from, to));
    lines.push(...cut);
  }
}

stage.draw((t) => {
  const cut = CUTS.findLastIndex((c) => c <= t + 1e-4), cutout = cut < 2 && stage.layers.includes("subject");
  room.style.setProperty("--dim", cutout ? .5 : .82);
  her.style.visibility = cutout ? "visible" : "hidden";
  const line = lines.findLast((l) => l[0].start - .04 <= t), text = line && t < line.at(-1).end + .5 ? line.map((w) => w.text).join(" ") : "";
  if (sub.textContent !== text) sub.textContent = text;
  for (const [from, until, words] of said) if (t >= from && t < until) stage.says(words);
  for (const s of sheets) {
    const mine = glass.filter((g) => g.back === s.back && t >= g.from && t < g.until), dry = mine.filter((g) => t >= g.to + DRYING), key = dry.map((g) => g.seed).join();
    if (key !== s.known) { s.known = key; s.dried.clearRect(0, 0, 1920, 1080); for (const g of dry) pull(s.dried, g, 1); }
    s.pen.clearRect(0, 0, 1920, 1080);
    s.pen.drawImage(s.dried.canvas, 0, 0);
    for (const g of mine) if (t < g.to + DRYING) { const u = Math.min(1, (t - g.from) / Math.max(.01, g.to - g.from)); pull(s.pen, g, (u + smooth(u)) / 2, 1 - smooth((t - g.to) / DRYING)); }
    for (const a of actors) {
      if (a.back !== s.back || t < a.from || t >= a.until) continue;
      const { x, y, turn = 0, sx = 1, sy = 1 } = a.where(t), { canvas, x: ox, y: oy } = a.sprite(t);
      s.pen.save(); s.pen.translate(x, y); s.pen.rotate(turn); s.pen.scale(sx, sy); s.pen.drawImage(canvas, -ox, -oy); s.pen.restore();
    }
    s.shine({ paint: s.pen.canvas });
  }
});
