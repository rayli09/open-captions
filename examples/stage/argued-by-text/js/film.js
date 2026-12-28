// When each word is sung. With a song in the shot its words are found in what was heard, in their order; recognition mishears singing,
// so a word that isn't found is put between its neighbours. Without a song the page keeps its own time.
const plain = (w) => w.toLowerCase().replace(/[^a-z0-9$]/g, "");
const words = [];
{ let at = .25;
  for (const [n, m] of MESSAGES.entries()) {
    at += n ? m.wait ?? .5 : 0; m.at = at;
    for (const text of (m.say ?? "").split(" ").filter(Boolean)) { words.push({ text, m, start: at, end: at + PACE }); at += PACE * (.75 + Math.min(text.length, 9) * .07); }
    at += m.hold ?? 0;
  } }
if (stage.words.length) {
  // The longest run of equal words in the same order.
  const A = words.map((w) => plain(w.text)), B = stage.words.map((w) => plain(w.text)), L = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const found = []; for (let i = 0, j = 0; i < A.length && j < B.length;) { if (A[i] === B[j]) found.push([i++, stage.words[j++].start]); else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  if (found.length < A.length / 2) console.log(`only ${found.length} of ${A.length} words of the song were recognised: check the times`);
  if (found.length) {
    const first = words[found[0][0]].start - found[0][1], last = found.at(-1), end = last[1] - words[last[0]].start;
    const known = [[-1, found[0][1] - words[found[0][0]].start + 0], ...found, [A.length, null]], own = words.map((w) => w.start);
    for (let k = 0; k < found.length; k++) {
      const [i, at] = found[k]; words[i].start = at;
      if (!k) for (let q = 0; q < i; q++) words[q].start = Math.max(0, own[q] - first);
      const next = found[k + 1];
      for (let q = i + 1; q < (next ? next[0] : A.length); q++) words[q].start = next ? at + (next[1] - at) * (own[q] - own[i]) / (own[next[0]] - own[i]) : own[q] + end;
    }
    for (const [n, m] of MESSAGES.entries()) { const mine = words.find((w) => w.m === m); m.at = mine ? mine.start : null; if (m.at === null) { const before = words.findLast((w) => MESSAGES.indexOf(w.m) < n); m.at = before ? before.start + .7 : 0; } }
  }
}
const chat = document.querySelector("#chat"), blocks = [];
document.body.style.background = LOOK.page;
document.querySelector("#caption").textContent = CAPTION; document.querySelector("#label").textContent = LABEL;
for (const [n, m] of MESSAGES.entries()) {
  const el = document.createElement("div"); el.className = `row ${m.you ? "you" : "them"}`;
  const skin = document.createElement("div"); skin.className = m.card ? "card" : "bubble"; skin.style.background = m.you && !m.card ? LOOK.you : LOOK.them;
  if (typeof m.card === "string") skin.innerHTML = `<img src="assets/${m.card}">`;
  else if (m.card) m.card.forEach((line, i) => { const p = document.createElement(i ? "small" : "b"); p.textContent = line; skin.append(p); });
  else { m.spans = words.filter((w) => w.m === m).map((w) => { const s = document.createElement("span"); s.textContent = w.text; skin.append(s, " "); w.el = s; return s; }); }
  if (!m.you && (!n || MESSAGES[n - 1].you || MESSAGES[n - 1].from !== m.from)) { const name = document.createElement("i"); name.textContent = m.from; name.style.color = LOOK.name; el.append(name); }
  el.append(skin); chat.append(el); blocks.push({ m, el, skin });
}
const dots = document.createElement("div"); dots.className = "typing"; dots.innerHTML = "<u></u><u></u><u></u>"; dots.style.background = LOOK.them; document.body.append(dots);
const ease = (p) => { p = Math.min(1, Math.max(0, p)); return 1 - (1 - p) ** 3; };
const ROOM = 1010;
stage.draw(async (t) => {
  await document.fonts.ready;
  let bottom = 0;
  for (const { m, el, skin } of blocks) {
    const p = ease((t - m.at + .12) / .26);
    el.style.visibility = p > 0 ? "visible" : "hidden"; skin.style.transform = `scale(${.86 + .14 * p})`; skin.style.opacity = Math.min(1, p * 1.6);
    if (p > 0) { const foot = el.offsetTop + el.offsetHeight; bottom += (foot - bottom) * p; }
  }
  chat.style.transform = `translateY(${-Math.max(0, bottom - ROOM)}px)`;
  for (const w of words) { const p = Math.min(1, Math.max(0, (t - w.start + .03) / .09)); w.el.style.color = LOOK.word; w.el.style.opacity = LOOK.waiting + (1 - LOOK.waiting) * p; }
  // Somebody is typing: only in a silence that is long enough to wonder in.
  const next = blocks.find(({ m }) => m.at - .12 > t), said = words.filter((w) => w.start <= t).at(-1), quiet = next && !next.m.you ? next.m.at - .12 - Math.max(said ? said.start + .5 : 0, next.m.at - 1.5) : 0;
  const on = next && !next.m.you && quiet > .45 && t > next.m.at - .12 - quiet && t < next.m.at - .12;
  dots.style.visibility = on ? "visible" : "hidden";
  dots.style.top = `${430 + Math.min(bottom, ROOM) + 22}px`;
  [...dots.children].forEach((u, i) => { u.style.opacity = .35 + .6 * Math.max(0, Math.sin((t * 1.5 - i * .17) * Math.PI * 2)); });
});
