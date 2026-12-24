// ---------------------------------------------------------------- the thread

const APP = "Midweek", TITLE = "Start the week on Monday", REQUEST = "Request 114";
// Who: the initials are the key. [name, the angle of the cut through the disc, how far off its middle]
const WHO = {
  IS: ["Ingrid Solheim", 90, 0], KM: ["Kenji Mori", 0, .02, 1], TQ: ["Tomás Quiroga", 45, -.1, 1], PN: ["Priya Nair", 225, -.1], LB: ["Lucía Benítez", 180, .3, 1],
  AV: ["Anselm Voigt", 0, 1.2], EL: ["Eetu Laine", 0, -1.2, 1], HL: ["Hana Lišková", 60, .45], AK: ["Ada Kamau", 90, .4], ZH: ["Zoltán Hegedűs", 135, .1],
  CP: ["Carys Pugh", 270, .35], RD: ["Rasmus Dahl", 20, -.35, 1], MH: ["Mirela Horvat", 300, .1], YS: ["Youssef Salama", 200, .5, 1], BT: ["Bao Tran", 120, -.3],
  AP: ["Aroha Parata", 160, .15, 1], OK: ["Olena Koval", 270, 0], SK: ["Soo-ah Kim", 30, .5, 1], JF: ["João Ferraz", 315, .3], AW: ["Agnieszka Wrona", 135, .3],
  GM: ["Gwen Maddox", 100, -.4], FG: ["Fatou Gueye", 240, -.35, 1], OO: ["Obinna Okoro", 75, .15], LM: ["Lindiwe Mokoena", 330, -.2], DB: ["Dilnoza Bekova", 10, .5, 1],
  NS: ["Noa Shalev", 210, .1], EA: ["Elif Aydın", 280, -.5, 1], MP: ["Mateus Prado", 50, .2], SB: ["Siobhán Byrne", 190, -.2, 1], IP: ["Ioana Petrescu", 110, .55],
};
// Every post: day, who, what. A year alone starts that year, with the votes at the end of it.
// `as` stands beside the name. Real dates: when somebody says it is Sunday, it is.
const THREAD = [
  [2019, 31],
  ["3 Jun", "IS", "Hello. Would it be possible to start the week on Monday? It is only a small thing.\nThank you, Ingrid", { size: 80 }],
  ["3 Jun", "RD", "+1", { comes: 1.7 }],
  ["4 Jun", "TQ", "+1. I missed the dentist because of this.", { comes: 2.15 }],
  ["9 Jun", "AP", "+1 from New Zealand, where it is already Monday.", { comes: 2.4 }],
  ["12 Jun", "KM", "Good idea. I have put it on the list.", { as: APP, comes: 2.6 }],
  ["2 Jul", "PN", "+1. I missed a wedding."],
  ["2 Jul", "TQ", "Whose wedding?"],
  ["3 Jul", "PN", "My sister’s."],
  ["20 Aug", "AV", "This is impossible. Day 0 is Sunday. You would have to move everything by one."],
  ["20 Aug", "OK", "Have you tried moving everything by one?"],
  ["8 Oct", "EL", "bump"],
  ["14 Oct", "HL", "any news?"],
  ["15 Oct", "KM", "It is on the list.", { as: APP }],
  [2020, 308],
  ["6 Jan", "MP", "+1"],
  ["11 May", "ZH", "What is a Monday?"],
  ["17 May", "SK", "Monday, the first day.\nOn my screen it comes second.\nSnow falls on Sunday."],
  ["3 Jun", "LB", "Happy birthday, thread. You are one."],
  ["15 Jul", "JF", "In Portuguese, Monday is segunda, the second. I am staying out of this."],
  ["15 Jul", "AW", "In Polish, Tuesday is wtorek, the second. So Monday is the first. I am not staying out of this."],
  ["9 Sep", "CP", "Workaround: a sticky note over Sunday."],
  ["2 Nov", "TQ", "Priya, I keep thinking about that wedding. How late were you?"],
  ["2 Nov", "PN", "A day. The cake was still good."],
  ["18 Dec", "AK", "Merged with “Week starts on the wrong day”. That one has 212 votes.", { as: "moderator", votes: 212 }],
  [2021, 611],
  ["13 Jan", "EL", "bump"],
  ["26 Mar", "KM", "Today is my last day at Midweek. The list is in good hands.", { as: APP }],
  ["29 Mar", "AK", "Which list?", { as: "moderator" }],
  ["3 Jun", "LB", "Two."],
  ["12 Jul", "TQ", "Priya and I are getting married. We met in this thread. It will be on a Monday."],
  ["12 Jul", "HL", "congratulations. any news?"],
  ["9 Sep", "CP", "The sticky note fell off."],
  ["5 Oct", "BT", "We got dark mode. We got stickers. We got an owl that waves."],
  ["8 Nov", "KM", "I work in a bakery now. We are shut on Mondays. Any news?", { as: "a bakery" }],
  [2022, 1104],
  ["10 Jan", "EL", "bump"],
  ["7 Feb", "RD", "My therapist says I should let this go. +1"],
  ["23 May", "TQ", "Married. Half the guests came a day late. They use Midweek."],
  ["3 Jun", "LB", "Three."],
  ["14 Jul", "MH", "How do I leave this thread?"],
  ["16 Jul", "YS", "In Cairo the week starts on Saturday. I will wait my turn."],
  ["19 Sep", "GM", "ISO 8601. Monday is day 1. It has been since 1988."],
  ["19 Sep", "AV", "It is still impossible."],
  ["17 Oct", "IS", "Good morning. There is no hurry. Ingrid"],
  [2023, 1807],
  ["17 Jan", "FG", "Start on Sunday and the middle of the week is Wednesday. Start on Monday and it is Thursday. This app is called Midweek."],
  ["12 Mar", "OO", "Is this thread dead?"],
  ["12 Mar", "LM", "No. It is just Sunday."],
  ["3 Jun", "LB", "Four."],
  ["8 Jun", "MH", "I left this thread last year. What happened?"],
  ["8 Jun", "EL", "bump"],
  ["11 Sep", "KM", "The till at the bakery now starts on Monday. It took me a morning.", { as: "a bakery" }],
  ["10 Dec", "AK", "This thread was closed because nobody had written for 90 days.", { as: "moderator" }],
  ["11 Dec", "AK", "This thread was opened again because everybody has written.", { as: "moderator" }],
  [2024, 2790],
  ["5 Feb", "EA", "+1"],
  ["22 Apr", "PN", "Our daughter was born today, a Monday. Midweek says it is the second day of her first week."],
  ["22 Apr", "TQ", "+1"],
  ["3 Jun", "LB", "Five. You would be at school by now."],
  ["1 Jul", "DB", "I printed the whole year and moved Sunday with scissors. It took eleven minutes."],
  ["2 Sep", "NS", "In Tel Aviv we go to work on Sunday. +1 anyway, this is hard to watch."],
  ["14 Oct", "RD", "+1 from my therapist."],
  ["21 Oct", "IS", "Still here. Ingrid"],
  ["22 Oct", "EL", "bump"],
  [2025, 4388],
  ["13 Jan", "HL", "any news?"],
  ["5 May", "TQ", "kkkkkkk;;;;9\nSorry. That was our daughter. She is one. Please count it as a +1."],
  ["3 Jun", "LB", "Six. You can read this now."],
  ["7 Jul", "BT", "The owl has a hat."],
  ["20 Aug", "AV", "I have thought about it for six years. It is possible."],
  ["20 Aug", "OK", "+1"],
  ["6 Sep", "YS", "Still waiting my turn."],
  ["3 Nov", "SB", "My son wrote my first +1 for me. He has a beard now."],
  ["8 Dec", "EL", "bump"],
  [2026, 4812],
  ["12 Jan", "IP", "+1"],
  ["9 Mar", "ZH", "I know what a Monday is now. +1"],
  ["18 May", "KM", "I am back at Midweek. I found the list. There is one thing on it.", { as: APP + " again" }],
  ["1 Jun", "KM", "Done.", { as: APP + " again", key: "done", more: 700 }],
  ["1 Jun", "IS", "Thank you.\nI retired on Friday.", { key: "end" }],
];
const STATUS = { 2019: "New", 2020: "Under review", 2021: "Planned", 2022: "Planned", 2023: "Under review", 2024: "Planned again", 2025: "Under review again", 2026: "Under review" };

// ---------------------------------------------------------------- when

// The thumb: when it flicks, and which post it brings to the top. [seconds, who and day, seconds the glide takes to die down]
const FLICKS = [[2.75, "TQ 4 Jun 2019", .2], [4.95, "AV 20 Aug 2019", .2], [8.15, "ZH 11 May 2020", .19], [10.85, "KM 26 Mar 2021", .19], [13.25, "TQ 12 Jul 2021", .18], [15.55, "OO 12 Mar 2023", .2], [17.35, "PN 22 Apr 2024", .17]];
const RUN = [[19.75, 1], [20.05, 1.6], [20.35, 2.4], [20.65, 3.2], [20.95, 3.2]], CAUGHT = 21.5;    // a long run of flicks, each stronger, until a thumb is laid on it
const LOUD = .72, SWITCH = 22.7, WRITES = 24.35, REPLY = [25.55, 26.35], CHEER = 27.65, FOOT = 28.8;

// ---------------------------------------------------------------- tools

const W = 1080, H = 1920, TAU = Math.PI * 2;
const PAPER = "#f1f3f1", INK = "#15191b", GREY = "#565d5c", PALE = "#858d8a", LINE = "#d3d8d5", HOT = "#e23c10";
const FACE = "Iowan Old Style";
const TOP = 470, LEFT = 56, X = 292, RIGHT = 1024, WIDE = RIGHT - X;      // the head ends at TOP; posts stand from X to RIGHT
const page = document.getElementById("page").getContext("2d"), OVER = 90; let g = page;
const [film, spare] = [0, 1].map(() => Object.assign(document.createElement("canvas"), { width: W, height: H - TOP + OVER * 2 }).getContext("2d"));   // the thread, a little longer than one sees
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const spring = (t, stiff = 17, loss = 13) => t <= 0 ? 0 : 1 - Math.exp(-loss * t) * (Math.cos(stiff * t) + loss / stiff * Math.sin(stiff * t));
const type = (size, bold) => { g.font = `${bold ? 700 : 400} ${size}px "${FACE}"`; g.letterSpacing = `${size > 60 ? -.018 * size : 0}px`; };
const wide = (text, size, bold) => { type(size, bold); return g.measureText(text).width; };
function say(text, x, y, size, colour = INK, { bold, right, middle } = {}) { type(size, bold); const w = right || middle ? g.measureText(text).width : 0; g.fillStyle = colour; stage.says(text, () => g.fillText(text, x - (right ? w : w / 2 * !!middle), y)); }
const lean = (text, size, bold) => { type(size, bold); return g.measureText(text[0]).actualBoundingBoxLeft; };   // letters stand on the margin with their ink, not with their box

// ---------------------------------------------------------------- setting the thread

// The shorter a post, the larger it is set.
const SIZES = [[6, 150], [11, 112], [22, 76], [46, 58], [999, 47]];
function breaks(text, size, room) {
  const lines = []; for (const part of text.split("\n")) { let line = ""; for (const word of part.split(" ")) { const more = line ? line + " " + word : word; if (line && wide(more, size) > room) { lines.push(line); line = word; } else line = more; } lines.push(line); }
  return lines;
}
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "), DAYS = "Sun Mon Tue Wed Thu Fri Sat".split(" ");
let POSTS, FIRST;                          // all posts with their place on the page, and the first of each year
function lay() {
  POSTS = []; FIRST = {}; let y = 0, year, total = 0;
  for (const row of THREAD) {
    if (typeof row[0] === "number") { [year, total] = row; FIRST[year] = { y, total }; continue; }
    const [day, who, text, more = {}] = row, long = Math.max(...text.split("\n").map((part) => part.length)), size = more.size ?? (more.key === "end") ? more.size ?? 80 : SIZES.find(([n]) => (text.includes("\n") ? 99 : long) <= n)[1];
    const rows = breaks(text, size, WIDE).length; let room = WIDE; while (rows > 1 && !text.includes("\n") && breaks(text, size, room - 10).length === rows) room -= 10;   // no word is left alone on the last line
    const lines = breaks(text, size, Math.min(WIDE, room + (WIDE - room) * .35)), lead = Math.round(size * (size > 70 ? 1.06 : 1.28)), [d, m] = day.split(" ");
    const post = { day: `${DAYS[new Date(Date.UTC(year, MONTHS.indexOf(m), +d)).getUTCDay()]} ${day}`, name: `${who} ${day} ${year}`, who, year, text, size, lead, lines, y, ...more, first: Math.round(148 + size * .78) };
    post.h = post.first + (lines.length - 1) * lead + Math.round(size * .24) + 46 + (more.more ?? 0); POSTS.push(post); y += post.h;
  }
  // Votes: the first ones are the people one sees, later there are more and more who only vote.
  let n = 0; for (const [year, { total }] of Object.entries(FIRST)) { const own = POSTS.filter((p) => p.year === +year), start = n; own.forEach((p, i) => { const early = year === "2019" && i < 8; if (early) n += p.text.startsWith("+1") || !i ? 1 : 0; else if (p.votes) n = total; else n = Math.max(n, Math.round(mix(start, total - (own.at(-1).votes ?? 0), ((i + 1) / own.length) ** 1.3))); p.n = n; }); n = total; }
  const at = (name) => name === "done" || name === "end" ? POSTS.find((p) => p.key === name).y : POSTS.find((p) => p.name === name).y;
  // One flick: it takes hold in a twentieth of a second and dies away slowly, and the next may start before it has.
  const glide = (u, long, grip = .05) => u <= 0 ? 0 : 1 - (long * Math.exp(-u / long) - grip * Math.exp(-u / grip)) / (long - grip);
  const run = (t) => RUN.reduce((sum, [at, much]) => sum + much * glide(t - at, .42), 0), HOLD = .042;
  const from = at(FLICKS.at(-1)[1]), speed = (run(CAUGHT) - run(CAUGHT - .001)) / .001, k = (at("done") - from) / (run(CAUGHT) + speed * HOLD);
  scroll = (t) => {
    let y = 0, last = 0; for (const [when, name, long] of FLICKS) { const to = at(name); y += (to - last) * glide(t - when, long); last = to; }
    y += t < CAUGHT ? k * run(t) : k * (run(CAUGHT) + speed * HOLD * (1 - Math.exp(-(t - CAUGHT) / HOLD)));
    return y + (at("end") - at("done") - 605) * glide(t - WRITES - .15, .24) + 605 * glide(t - FOOT, .24);
  };
}
let scroll;
const EYE = 700;                           // how far below the head one reads: here years turn and votes are counted
const votes = (y) => { const i = Math.max(0, POSTS.findLastIndex((p) => p.y + 100 <= y + EYE)), here = POSTS[i], next = POSTS[i + 1]; return next && !here.key ? Math.floor(mix(here.n, Math.max(here.n, next.n - 1), ramp(y + EYE, here.y + 100, next.y + 100))) : POSTS.at(-1).n; };
const yearAt = (y) => 2019 + [2020, 2021, 2022, 2023, 2024, 2025, 2026].reduce((sum, year) => sum + soft(ramp(y + EYE, FIRST[year].y - 60, FIRST[year].y + 160)), 0);

// ---------------------------------------------------------------- drawing

// A disc cut in two tones, each person at an angle of their own, so that one knows them again in passing.
function face(who, x, y, r) {
  const [, angle, off, dark] = WHO[who], size = Math.round(r * .9), [one, two, ink] = dark ? ["#59686a", "#2b3436", "#fff"] : ["#e0e5e2", "#b4bfbb", INK];
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = one; g.fill(); g.clip();
  g.translate(x, y); g.rotate(angle * Math.PI / 180); g.fillStyle = two; g.fillRect(-r * 2, off * r, r * 4, r * 4); g.restore();
  say(who, x, y + size * .33, size, ink, { middle: true, bold: true });
}
function line(text, x, y, size, a) {       // what they are all asking for has the one colour
  for (const part of text.split(/(Mondays?)/)) { if (!part) continue; g.globalAlpha = a; say(part, x, y, size, /^Monday/.test(part) ? HOT : INK); x += wide(part, size); }
}
function post(p, top, fast, t) {
  const y = top + 82, a = pale(p.size, fast);
  g.globalAlpha = pale(110, fast); face(p.who, X + 36, y, 36); g.globalAlpha = pale(47, fast);
  const name = WHO[p.who][0]; say(name, X + 90, y + 13, 38, INK, { bold: true }); const w = wide(name, 38, true); if (p.as) say(p.as, X + 90 + w + 16, y + 13, 36, p.as.startsWith(APP) ? HOT : GREY);
  if (p.key === "end" && t < REPLY[0]) { say("is writing", X + 90 + w + 16, y + 13, 36, GREY); return; }
  say(p.day, RIGHT, y + 13, 36, GREY, { right: true });
  p.lines.forEach((text, i) => { if (p.key !== "end" || t >= REPLY[i]) line(text, X + lean(text, p.size), top + p.first + i * p.lead, p.size, a); });
  g.globalAlpha = 1;
}

// A small switch: it gives under the finger, and the knob grows long while it is on its way.
function toggle(x, y, t) {
  const w = 124, h = 72, on = spring(t - SWITCH - .06, 26, 24), press = soft(ramp(t, SWITCH - .1, SWITCH)) * (1 - soft(ramp(t, SWITCH + .1, SWITCH + .28)));
  g.fillStyle = "#b9c0bc"; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); g.globalAlpha = clamp(on); g.fillStyle = HOT; g.fill(); g.globalAlpha = 1;
  const d = h - 12, long = d + 16 * press; g.fillStyle = "#fff"; g.beginPath(); g.roundRect(mix(x + 6, x + w - 6 - long, on), y + 6, long, d, d / 2); g.fill();
}
// The month of the answer. All days are one line; the switch takes one step along it, so that Sunday
// goes out on the left and comes in again on the right, at the end of the week before.
const CAL = { row: 84, col: WIDE / 7 };
function calendar(top, t) {
  const { row, col } = CAL; say("June 2026", X + lean("J", 44, true), top + 44, 44, INK, { bold: true });
  const step = (r) => spring(t - SWITCH - .16 - r * .09, 9, 10);
  g.save(); g.beginPath(); g.rect(X - 10, top + 62, WIDE + 20, row * 6 + 40); g.clip();
  const put = (i, y, draw, p) => { const x = X + col * (i + .5 - p); draw(x, y); if (i === 0) draw(x + 7 * col, y); };
  "SMTWTFS".split("").forEach((c, i) => put(i, top + 128, (x, y) => say(c, x, y, 36, i === 1 ? HOT : GREY, { middle: true, bold: i === 1 }), step(0)));
  g.fillStyle = INK; g.fillRect(X, top + 150, WIDE, 2);
  for (let day = 1; day <= 30; day++) {
    const i = day % 7, r = Math.floor(day / 7), p = step(r + 1), draw = (x, y) => { if (day === 1) { g.fillStyle = HOT; g.beginPath(); g.arc(x, y - 13, 36, 0, TAU); g.fill(); } say(String(day), x, y, 42, day === 1 ? "#fff" : i === 1 ? HOT : i === 0 || i === 6 ? GREY : INK, { middle: true, bold: day === 1 }); };
    const x = X + col * (i + .5 - p), y = top + 212 + r * row; draw(x, y); if (i === 0) draw(x + 7 * col, y - row);
  }
  g.restore();
}
// The year in the margin, two figures over two. They turn with the page.
function year(v, n) {
  const size = 196, lead = 162, wide1 = wide("0", size) + 0, top = TOP + 180, x = LEFT - 8;
  const digit = (c, x, y) => say(c, x + wide1 / 2, y, size, PALE, { middle: true });
  digit("2", x, top); digit("0", x + wide1, top);
  const units = v % 10, tens = Math.floor(v / 10) % 10 + Math.max(0, units - 9);
  [tens, units].forEach((d, i) => { const low = Math.floor(d), p = d - low; g.save(); g.beginPath(); g.rect(x - 10, top + 8, wide1 * 2 + 20, lead - 2); g.clip(); digit(String(low % 10), x + i * wide1, top + lead - p * lead); if (p) digit(String((low + 1) % 10), x + i * wide1, top + lead * 2 - p * lead); g.restore(); });
  say(n.toLocaleString("en-US"), LEFT, top + lead + 118, 72, INK, { bold: true }); say(n === 1 ? "vote" : "votes", LEFT, top + lead + 166, 38, GREY);
}
function head(t, y, shown) {
  g.fillStyle = PAPER; g.fillRect(0, 0, W, TOP);
  say(APP, LEFT, 196, 40, INK, { bold: true }); say("Requests", RIGHT, 196, 38, GREY, { right: true });
  const size = 79; let x = LEFT + lean("S", 79, true); for (const part of TITLE.split(/(Monday)/)) { if (!part) continue; say(part, x, 344, size, part === "Monday" ? HOT : INK, { bold: true }); x += wide(part, size, true); }
  const done = y >= POSTS.at(-2).y - 30; say(done ? "Done" : STATUS[Math.round(shown)], RIGHT, 424, 38, done ? HOT : GREY, { right: true });
  say(REQUEST, LEFT, 424, 38, GREY);
  g.fillStyle = INK; g.fillRect(LEFT, TOP - 3, RIGHT - LEFT, 3);
}

// Dark type that rushes over a light page is a row of flashes. So it goes pale with speed, the larger the
// paler, and is exposed along its way: the same page many times over, each a little further on.
const pale = (size, fast) => mix(1, mix(.22, .1, ramp(size, 47, 150)), soft(ramp(fast, 150, 950)));
function rush(smear) {                     // each pass lays the picture over itself, half as far on as the last: 6 passes are 64 copies
  let from = film, to = spare; for (let d = Math.round(smear / 2); d >= 1; d = Math.round(d / 2 - .01)) { to.globalAlpha = 1; to.drawImage(from.canvas, 0, 0); to.globalAlpha = .5; to.drawImage(from.canvas, 0, d); to.globalAlpha = 1; [from, to] = [to, from]; }
  page.drawImage(from.canvas, 0, TOP - OVER - Math.round(smear / 2));
}

stage.draw((t) => {
  if (!POSTS) lay();
  const y = Math.round(scroll(t)), fast = Math.abs(scroll(t + .008) - scroll(t - .008)) / .016, shown = yearAt(y);
  g = film; g.globalAlpha = 1; g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  for (const p of POSTS) {
    const top = p.y - y + OVER; if (top > H - TOP + OVER * 2 || top + p.h < 0) continue; if (p.key === "end" && t < WRITES || t < (p.comes ?? 0) || t < 2.7 && p.y > POSTS[4].y) continue;
    const rule = (y) => { g.globalAlpha = pale(47, fast); g.fillStyle = LINE; g.fillRect(X, y, WIDE, 2); };
    post(p, top, fast, t); if (p.key !== "end") rule(top + p.h - 2);
    if (p.key === "done") { const s = top + p.first + 62; rule(s); g.globalAlpha = 1; say(TITLE, X + lean("S", 44), s + 72, 44); toggle(RIGHT - 124, s + 21, t); rule(s + 114); g.globalAlpha = 1; calendar(s + 142, t); g.globalAlpha = 1 - pale(110, fast); g.fillStyle = PAPER; g.fillRect(X - 10, s, WIDE + 20, 760); g.globalAlpha = 1; }
    if (p.key === "end") {
      g.globalAlpha = pale(110, fast);
      ["KM", "TQ", "PN", "LB", "AV", "EL", "HL"].forEach((who, i) => { const up = spring(t - CHEER - i * .1, 22, 16); if (up > 0) face(who, X + 36 + i * 80, top + p.h + 30, 36 * up); }); if (t > CHEER + .8) say("+1", X + 580, top + p.h + 50, 72); g.globalAlpha = 1;
      const f = top + p.h + 572; if (t > FOOT) { g.globalAlpha = pale(150, fast); say(APP, LEFT + lean("M", 224, true), f, 224, INK, { bold: true }); say("now starts on Monday.", LEFT + lean("n", 84), f + 118, 84); g.globalAlpha = 1; }
    }
  }
  g = page; g.globalAlpha = 1; g.fillStyle = PAPER; g.fillRect(0, 0, W, H); rush(fast < 200 ? 0 : Math.min(OVER * 2, fast / 60));
  const long = POSTS.at(-1).y + 900, bar = (H - TOP) ** 2 / long; g.fillStyle = PALE; g.globalAlpha = soft(ramp(fast, 20, 300)); g.beginPath(); g.roundRect(W - 20, Math.round(TOP + 12 + (H - TOP - bar - 24) * y / (long - H + TOP)), 8, bar, 4); g.fill(); g.globalAlpha = 1;
  year(shown, Math.max(POSTS.slice(0, 4).filter((p) => t >= (p.comes ?? 0)).length, votes(y))); head(t, y, shown);
});
