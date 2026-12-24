const SIGNAL = "#ff5533", CREAM = "#fff7ec", BOARD = "#121214";
// Width, and outline, at 1000 units to the em.
const glyphs = {
  d: [625, "M245 12C314 12 366 -20 389 -80L390 -80L390 0L583 0L583 -728L388 -728L388 -448L387 -448C354 -502 310 -527 243 -527C114 -527 22 -416 22 -259C22 -95 110 12 245 12ZM303 -142C250 -142 220 -188 220 -259C220 -330 250 -375 303 -375C356 -375 394 -330 394 -259C394 -188 356 -142 303 -142Z"],
  y: [590, "M62 204L195 204C288 204 336 166 374 65L592 -516L391 -516L323 -297C313 -264 303 -230 294 -196C285 -230 276 -263 266 -297L201 -516L-2 -516L196 0L193 8C182 44 176 56 140 56L62 56Z"],
  n: [618, "M237 -273C237 -333 263 -362 309 -362C355 -362 381 -333 381 -281L381 0L576 0L576 -325C576 -449 517 -527 402 -527C321 -527 269 -489 235 -430L235 -516L42 -516L42 0L237 0Z"],
  a: [583, "M200 9C266 9 314 -11 349 -72L351 -72L351 0L541 0L541 -345C541 -462 456 -527 297 -527C139 -527 54 -462 46 -345L225 -345C228 -375 250 -392 289 -392C325 -392 348 -377 348 -354L348 -352C348 -324 314 -314 223 -308C111 -300 24 -258 24 -143C24 -40 97 9 200 9ZM264 -112C230 -112 207 -128 207 -154C207 -181 231 -198 272 -205C308 -211 330 -217 350 -224L350 -183C350 -137 306 -112 264 -112Z"],
  m: [922, "M42 0L237 0L237 -296C237 -343 263 -372 302 -372C343 -372 368 -343 368 -296L368 0L554 0L554 -296C554 -343 579 -372 618 -372C659 -372 685 -343 685 -296L685 0L880 0L880 -345C880 -456 809 -527 705 -527C632 -527 564 -492 538 -420C518 -492 456 -527 389 -527C320 -527 258 -492 230 -415L230 -516L42 -516Z"],
  i: [279, "M42 0L237 0L237 -516L42 -516ZM139 -550C200 -550 243 -589 243 -644C243 -699 200 -737 139 -737C78 -737 35 -699 35 -644C35 -589 78 -550 139 -550Z"],
  c: [583, "M298 12C453 12 562 -82 562 -216L375 -216C372 -169 343 -140 302 -140C250 -140 220 -184 220 -258C220 -332 250 -376 302 -376C343 -376 372 -348 375 -302L562 -302C557 -436 449 -527 298 -527C133 -527 22 -419 22 -258C22 -96 132 12 298 12Z"],
  t: [418, "M398 -516L292 -516L292 -656L97 -656L97 -516L10 -516L10 -367L97 -367L97 -154C97 -47 156 0 291 0L398 0L398 -148L337 -148C301 -148 292 -158 292 -188L292 -367L398 -367Z"],
  e: [583, "M296 12C432 12 542 -63 560 -168L388 -168C377 -141 346 -124 304 -124C248 -124 213 -156 212 -211L562 -211L562 -263C562 -418 451 -527 292 -527C134 -527 22 -416 22 -258C22 -100 136 12 296 12ZM213 -320C220 -363 250 -388 298 -388C345 -388 376 -363 382 -320Z"],
  x: [562, "M-2 0L207 0L234 -47C252 -80 267 -108 282 -136C297 -108 312 -80 330 -47L355 0L564 0L389 -269L557 -516L352 -516L326 -469C310 -440 297 -415 285 -390C272 -415 259 -440 245 -469L220 -516L12 -516L176 -263Z"],
  o: [607, "M304 12C472 12 585 -93 585 -258C585 -422 472 -527 304 -527C136 -527 22 -422 22 -258C22 -92 136 12 304 12ZM304 -141C257 -141 220 -180 220 -258C220 -335 257 -375 304 -375C350 -375 388 -335 388 -258C388 -180 350 -141 304 -141Z"],
  v: [590, "M183 0L407 0L592 -516L391 -516L329 -297C318 -257 308 -217 297 -176C287 -217 275 -257 264 -297L201 -516L-2 -516Z"],
  r: [416, "M42 0L237 0L237 -247C237 -316 276 -359 337 -359L408 -359L408 -516L359 -516C289 -516 251 -491 232 -422L231 -422L231 -516L42 -516Z"],
  l: [279, "M237 -728L42 -728L42 0L237 0Z"],
  s: [559, "M285 13C440 13 541 -63 541 -172C541 -250 490 -294 382 -312L272 -331C241 -336 224 -348 224 -364C224 -383 245 -397 282 -397C320 -397 349 -374 350 -344L527 -344C524 -456 430 -526 274 -526C120 -526 29 -460 29 -353C29 -270 85 -216 188 -200L285 -184C324 -178 343 -166 343 -150C343 -130 321 -117 282 -117C240 -117 214 -138 210 -168L18 -168C28 -60 132 13 285 13Z"],
};
const frame = { from: 1.6, x: 420, y: 112, width: 1080, height: 607.5 };
const lines = [
  { size: 370, x: 183, y: 740, words: [["dynamic", 3.6]] },
  { size: 241, x: 183, y: 990, words: [["text", 3.97], ["overlays", 4.1]] },
];
const small = [
  { from: .07, to: 1.47, x: 96, y: 960, size: 84, words: [["and", .07], ["you", .29], ["can", .51], ["even", .69], ["have", .82], ["it", 1.03], ["perform", 1.2]] },
  { from: 1.47, to: 3.6, x: 183, y: 960, size: 176, words: [["simple", 1.47], ["edits", 1.79]] },
  { from: 2.13, to: 9, x: 420, y: 88, size: 38, colour: SIGNAL, words: [["to", 2.13], ["your", 2.52], ["video", 2.67]] },
  { from: 2.79, to: 9, x: 1500, y: 88, size: 38, right: true, words: [["like", 2.79], ["adding", 3.22]] },
];

// Where the letters of a line touch, in thousandths of its size above its feet.
const LEVELS = [["baseline", 0], ["x-height", 516], ["ascender", 728]];
const RULER = 28;

const ink = board.getContext("2d");
const onFrame = (t) => Math.round(t * stage.fps) / stage.fps - .001;
const clamp = (x) => Math.max(0, Math.min(1, x));
const during = (t, from, long) => clamp((t - onFrame(from)) / long);
const out = (x) => 1 - (1 - x) ** 4;
const mix = (a, b, p) => a + (b - a) * p;
// Hairlines and small print.
function rule(x1, y1, x2, y2, alpha = 1, colour = SIGNAL) {
  const [a, b, c, d] = [x1, y1, x2, y2].map(Math.round);
  ink.globalAlpha = alpha; ink.fillStyle = colour; ink.fillRect(Math.min(a, c), Math.min(b, d), Math.abs(c - a) || 1, Math.abs(d - b) || 1); ink.globalAlpha = 1;
}
function note(text, x, y, { size = 16, colour = SIGNAL, align = "left", alpha = 1, ground } = {}) {
  ink.save(); Object.assign(ink, { globalAlpha: alpha, font: `600 ${size}px "Inter Display"`, letterSpacing: `${.02 * size}px`, textAlign: align, fillStyle: colour });
  if (ground) { const wide = ink.measureText(text).width, pad = size * .5; ink.fillStyle = ground; ink.beginPath(); ink.roundRect(x - pad - wide * { left: 0, center: .5, right: 1 }[align], y - size * 1.12, wide + 2 * pad, size * 1.55, size * .25); ink.fill(); ink.fillStyle = colour; }
  ink.fillText(text, x, y); ink.restore();
}
// Goes past its place once, then sits.
const spring = (x) => x <= 0 ? 0 : 1 - Math.exp(-x * 6.5) * Math.cos(x * 9);

// Outlines as corners, each with the handle before it and the one after.
function corners(path) {
  const contours = [];
  let now;
  for (const [, command, rest] of path.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = rest.trim().split(" ").map(Number);
    if (command === "M") contours.push(now = [{ x: n[0], y: n[1] }]);
    if (command === "L") now.push({ x: n[0], y: n[1] });
    if (command === "C") {
      now.at(-1).next = [n[0], n[1]];
      now.push({ x: n[4], y: n[5], back: [n[2], n[3]] });
    }
    const [first, last] = [now[0], now.at(-1)];
    if (command === "Z" && now.length > 1 && first.x === last.x && first.y === last.y) first.back = now.pop().back;
  }
  return contours;
}
const shapes = Object.fromEntries(Object.entries(glyphs).map(([letter, [, path]]) => [letter, corners(path)]));

// `pulled`: 0 leaves only straight corners, 1 is the letter as designed.
function outline(letter, pulled) {
  const path = new Path2D();
  const at = ({ x, y }, handle) => handle ? [mix(x, handle[0], pulled), mix(y, handle[1], pulled)] : [x, y];
  for (const contour of shapes[letter]) {
    path.moveTo(contour[0].x, contour[0].y);
    contour.forEach((from, i) => {
      const to = contour[(i + 1) % contour.length];
      path.bezierCurveTo(...at(from, from.next), ...at(to, to.back), to.x, to.y);
    });
    path.closePath();
  }
  return path;
}

// What the letter is built on: the circles of its round parts, and its straight sides run on.
function construction(letter, size, much) {
  const hair = 1000 / size; ink.strokeStyle = SIGNAL; ink.lineWidth = 1.2 * hair;
  for (const contour of shapes[letter]) {
    const round = contour.filter((point) => point.back && point.next).length;
    if (round >= 4 && round > contour.length * .45) {
      const xs = contour.map(({ x }) => x), ys = contour.map(({ y }) => y), [l, r, u, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      ink.globalAlpha = .55 * much; ink.beginPath(); ink.ellipse((l + r) / 2, (u + d) / 2, (r - l) / 2, (d - u) / 2, 0, 0, 7); ink.stroke();
      ink.beginPath(); ink.moveTo((l + r) / 2 - 14, (u + d) / 2); ink.lineTo((l + r) / 2 + 14, (u + d) / 2); ink.moveTo((l + r) / 2, (u + d) / 2 - 14); ink.lineTo((l + r) / 2, (u + d) / 2 + 14); ink.stroke();
    }
    contour.forEach((from, i) => {
      const to = contour[(i + 1) % contour.length], long = Math.hypot(to.x - from.x, to.y - from.y); if (from.next || to.back || long < 140) return;
      const [u, v] = [(to.x - from.x) / long, (to.y - from.y) / long];
      ink.globalAlpha = .4 * much; ink.beginPath(); ink.moveTo(from.x - 60 * u, from.y - 60 * v); ink.lineTo(to.x + 60 * u, to.y + 60 * v); ink.stroke();
    });
  }
  ink.globalAlpha = 1;
}

function handles(letter, pulled, size, much) {
  const dot = 1000 / size, small = size < 300 ? .8 : 1; let longest = null;
  ink.globalAlpha = much; ink.lineWidth = 1.5 * dot;
  for (const contour of shapes[letter]) {
    for (const point of contour) {
      for (const handle of [point.back, point.next]) {
        if (!handle) continue;
        const [x, y] = [mix(point.x, handle[0], pulled), mix(point.y, handle[1], pulled)], long = Math.hypot(handle[0] - point.x, handle[1] - point.y);
        if (!longest || long > longest.long) longest = { x, y, long, right: handle[0] > point.x };
        ink.strokeStyle = ink.fillStyle = SIGNAL;
        ink.beginPath(); ink.moveTo(point.x, point.y); ink.lineTo(x, y); ink.stroke();
        ink.beginPath(); ink.arc(x, y, 4.2 * small * dot, 0, 7); ink.fill();
      }
    }
    for (const { x, y, back, next } of contour) {
      // Smooth, if the curve goes straight through it.
      const smooth = back && next && Math.abs((x - back[0]) * (next[1] - y) - (y - back[1]) * (next[0] - x)) < 60, r = (smooth ? 6 : 5.5) * small * dot;
      ink.fillStyle = smooth ? CREAM : BOARD; ink.strokeStyle = SIGNAL; ink.lineWidth = 2 * dot;
      ink.beginPath(); if (smooth) ink.arc(x, y, r, 0, 7); else ink.rect(x - r, y - r, 2 * r, 2 * r); ink.fill(); ink.stroke();
    }
  }
  // Where the handle that is being pulled the furthest has got to.
  if (longest && size > 300) note(`${Math.round(longest.x)}, ${Math.round(-longest.y)}`, longest.x + (longest.right ? 16 : -16) * dot, longest.y - 9 * dot, { size: 15 * dot, colour: CREAM, ground: "rgb(18 18 20 / .78)", align: longest.right ? "left" : "right", alpha: much });
  ink.globalAlpha = 1;
}

// Ink rises in the letter; its edge is uneven, and darker where it is still wet.
function flood(shape, seed, age) {
  const p = clamp((age - .27) / .22); if (!p) return;
  const top = mix(230, -780, p * p * (3 - 2 * p)), edge = (x) => top + 16 * Math.sin(x * .016 + seed * 2.1) + 9 * Math.sin(x * .041 + seed * 5.3);
  const area = (lift) => { ink.beginPath(); ink.moveTo(-60, 400); for (let x = -60; x <= 1000; x += 20) ink.lineTo(x, edge(x) + lift); ink.lineTo(1000, 400); ink.closePath(); ink.fill(); };
  const dry = clamp((age - .42) / .3), wet = ink.createLinearGradient(0, top - 20, 0, top + 330);
  wet.addColorStop(0, `color-mix(in oklab, ${CREAM} ${dry * 100}%, #dfae84)`); wet.addColorStop(.25, `color-mix(in oklab, ${CREAM} ${40 + 60 * dry}%, #dfae84)`); wet.addColorStop(1, CREAM);
  ink.save(); ink.clip(shape);
  ink.fillStyle = "rgb(255 247 236 / .28)"; area(-34); ink.fillStyle = wet; area(0);
  ink.restore();
}

// A line across the whole board, shot out from a point on it.
function guide(t, from, { x, y }, across, alpha = .8) {
  const p = out(during(t, from, .22));
  if (!p) return;
  if (across) rule(x * (1 - p), y, mix(x, 1920, p), y, alpha);
  else rule(x, y * (1 - p), x, mix(y, 1080, p), alpha);
}

// Rulers come in with the first edit. What is being placed is marked on both.
function rulers(t, marks) {
  const p = out(during(t, frame.from, .3)); if (!p) return;
  ink.save(); ink.translate(0, -RULER * (1 - p)); ink.fillStyle = "#1b1b1e"; ink.fillRect(0, 0, 1920, RULER); rule(0, RULER - 1, 1920, RULER, 1, "#3a393c");
  for (let x = 30; x < 1920; x += 10) { rule(x, RULER - (x % 100 ? x % 50 ? 5 : 9 : 14), x, RULER - 1, 1, "#6a676a"); if (x % 100 === 0) note(x, x + 5, 14, { size: 12, colour: "#99949a" }); }
  for (const [from, to] of marks.x) { rule(from, 0, to, RULER, .2); for (const at of [from, to]) rule(at, 0, at, RULER); }
  ink.restore(); ink.save(); ink.translate(-RULER * (1 - p), 0); ink.fillStyle = "#1b1b1e"; ink.fillRect(0, RULER, RULER, 1080 - RULER); rule(RULER - 1, RULER, RULER, 1080, 1, "#3a393c");
  for (let y = 40; y < 1080; y += 10) { rule(RULER - (y % 100 ? y % 50 ? 5 : 9 : 14), y, RULER - 1, y, 1, "#6a676a"); if (y % 100 === 0) { ink.save(); ink.translate(14, y - 5); ink.rotate(-Math.PI / 2); note(y, 0, 0, { size: 12, colour: "#99949a" }); ink.restore(); } }
  for (const [from, to] of marks.y) { rule(0, from, RULER, to, .2); for (const at of [from, to]) rule(0, at, RULER, at); }
  ink.fillStyle = "#1b1b1e"; ink.fillRect(0, 0, RULER, RULER); ink.restore();
}

function footage(t) {
  // It takes the hit on "edits", and is already moving by then.
  const p = spring(clamp((t - onFrame(frame.from)) / .9));
  const [x, y, w, h] = [frame.x * p, frame.y * p, mix(1920, frame.width, p), mix(1080, frame.height, p)];
  ink.drawImage(stage.image("plate"), x, y, w, h);
  // It steps back a little while the letters are drawn over it.
  ink.globalAlpha = .34 * out(during(t, 3.45, .4));
  ink.fillStyle = BOARD;
  ink.fillRect(x, y, w, h);
  ink.globalAlpha = 1;
  const [l, r, u, d] = [x, x + w, y, y + h].map(Math.round), area = { x: [[l, r]], y: [[u, d]] };
  if (t < onFrame(1.47)) return area;
  ink.strokeStyle = SIGNAL;
  ink.lineWidth = 2;
  ink.strokeRect(l, u, r - l, d - u);
  // Crop marks, a little off the corners, once it stands.
  const cut = out(during(t, frame.from + .35, .25));
  if (cut) for (const [cx, a] of [[l, -1], [r, 1]]) for (const [cy, b] of [[u, -1], [d, 1]]) { rule(cx + a * 9, cy, cx + a * (9 + 14 * cut), cy, 1, CREAM); rule(cx, cy + b * 9, cx, cy + b * (9 + 14 * cut), 1, CREAM); }
  const held = 1 - out(during(t, 3.45, .2));
  if (!held) return area;
  note(`${r - l} × ${d - u}`, (l + r) / 2, d + 36, { size: 21, align: "center", colour: "#1a0803", ground: SIGNAL, alpha: held });
  ink.globalAlpha = held;
  ink.save(); Object.assign(ink, { shadowColor: "rgb(0 0 0 / .5)", shadowBlur: 5, shadowOffsetY: 1 });
  for (const [u_, v] of [[0, 0], [.5, 0], [1, 0], [0, .5], [1, .5], [0, 1], [.5, 1], [1, 1]]) {
    // A corner pulls two ways, a side only one: it is longer along that side.
    const wide = u_ === .5 ? 26 : v === .5 ? 10 : 14, high = v === .5 ? 26 : u_ === .5 ? 10 : 14, cx = Math.round(mix(l, r, u_)), cy = Math.round(mix(u, d, v));
    ink.beginPath(); ink.roundRect(cx - wide / 2, cy - high / 2, wide, high, u_ === .5 || v === .5 ? 5 : 2); ink.fillStyle = CREAM; ink.fill(); ink.stroke();
  }
  // The hand that does it.
  Object.assign(ink, { shadowBlur: 12, shadowOffsetY: 5 });
  ink.translate(x + w - mix(26, 0, clamp(p)), y + h - mix(30, 0, clamp(p)));
  ink.beginPath();
  for (const [a, b] of [[0, 0], [0, 47], [11, 37], [19, 55], [28, 51], [20, 34], [35, 33]]) ink.lineTo(a, b);
  ink.closePath();
  ink.fillStyle = "#0a0a0b";
  ink.strokeStyle = CREAM;
  ink.lineWidth = 3;
  ink.lineJoin = "round";
  ink.stroke();
  ink.shadowColor = "transparent";
  ink.fill();
  ink.restore();
  ink.globalAlpha = 1;
  return area;
}

function typed(t) {
  for (const { from, to, x, y, size, right, colour = CREAM, words } of small) {
    if (t < onFrame(from) || t >= onFrame(to)) continue;
    ink.font = `700 ${size}px "Inter Display"`;
    ink.letterSpacing = `${-.025 * size}px`;
    ink.fillStyle = colour;
    const said = words.filter(([, start]) => t >= onFrame(start)).map(([text]) => text);
    const wide = ink.measureText(words.map(([text]) => text).join(" ")).width;
    const left = right ? x - wide : x;
    stage.says(said.join(" "), () => ink.fillText(said.join(" "), left, y));
    // The caret waits after the last word.
    if (size > 50) ink.fillRect(left + ink.measureText(said.join(" ")).width + size * .1, y - size * .8, size * .055, size);
  }
}

function drawn(t) {
  for (const { size, x, y, words } of lines) {
    let at = x;
    for (const [text, start] of words) {
      const letters = [...text].map((letter, i) => {
        const place = { letter, x: at, age: t - onFrame(start) - i * .02 };
        at += glyphs[letter][0] * size / 1000;
        return place;
      });
      at += size * .25;
      const inside = (letter, x, act) => {
        ink.save();
        ink.translate(x, y);
        ink.scale(size / 1000, size / 1000);
        act();
        ink.restore();
      };
      if (t < onFrame(start)) continue;
      for (const { letter, x, age } of letters) {
        const much = clamp(age / .06) * (1 - clamp((age - .42) / .2));
        if (much <= 0) continue;
        inside(letter, x, () => construction(letter, size, much));
        // The room the letter stands in, and how wide it is.
        rule(x, y - size * .8, x, y + size * .24, .45 * much);
        if (size > 300) note(glyphs[letter][0], x + glyphs[letter][0] * size / 2000, y + size * .24, { size: 15, align: "center", alpha: much });
      }
      stage.says(text, () => {
        for (const [i, { letter, x, age }] of letters.entries()) {
          if (age < 0) continue;
          const pulled = spring(age / .42), shape = outline(letter, pulled);
          inside(letter, x, () => {
            ink.lineWidth = 3 * 1000 / size;
            ink.strokeStyle = CREAM;
            ink.stroke(shape);
            flood(shape, i + x * .01, age);
          });
        }
      });
      for (const { letter, x, age } of letters) {
        if (age >= 0) inside(letter, x, () => handles(letter, spring(age / .42), size, 1 - clamp((age - .38) / .14)));
      }
    }
  }
}

stage.draw(async (t) => {
  await document.fonts.load('700 100px "Inter Display"');
  ink.fillStyle = BOARD;
  ink.fillRect(0, 0, 1920, 1080);
  for (let x = 60; x < 1920; x += 60) rule(x, 0, x, 1080, .04, CREAM);
  for (let y = 60; y < 1080; y += 60) rule(0, y, 1920, y, .04, CREAM);
  const area = footage(t);
  const { x, y, width, height } = frame;
  guide(t, 1.79, { x, y }, true);
  guide(t, 1.79, { x, y }, false);
  guide(t, 1.83, { x: x + width, y: y + height }, false);
  lines.forEach(({ size, x, y }, i) => LEVELS.forEach(([name, high], k) => {
    const from = 3.22 + i * .08 + k * .06, at = y - size * high / 1000;
    guide(t, from, { x, y: at }, true, k > 1 ? .4 : .8);
    note(name, RULER + 12, Math.round(at) - 7, { size: 15, alpha: during(t, from + .1, .12) });
    note(high, 1908, Math.round(at) - 7, { size: 15, align: "right", alpha: during(t, from + .1, .12) });
    if (t >= onFrame(from)) area.y.push([Math.round(at), Math.round(at)]);
  }));
  guide(t, 3.22, { x: 183, y: 990 }, false);
  guide(t, 3.3, { x: 1737, y: 740 }, false);
  rulers(t, area);
  typed(t);
  drawn(t);
});
