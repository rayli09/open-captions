// ---- The times, in beats: when each link is clicked, and when its shot is over ----
const BEAT = .5, SHOTS = [
  ["two-inks", 4, 7], ["one-horizon", 9, 12], ["the-next-word", 13.5, 16], ["dead-straight", 17, 19], ["every-circle", 20, 22],
  ["kaleidoscope", 22.5, 23.5], ["downhill", 24, 25], ["open-secret", 25.5, 26.5], ["torn-signal", 27, 28],
  ["fade-by-hand", 28.5, 29.5], ["log-of-a-film", 30, 31], ["drawn-to-scale", 31.5, 32.5], ["second-draft", 33, 34],
];
const HOLD = 37, CARDS = [[37, 40, "If a web page can draw it,"], [43, 46, "it can be your caption."], [46, 48.5, "No camera.\nNo footage."], [48.5, 51, "A web page made the sound, too."]];
const END = 51, AGAIN = 57, OVER = 58;

// ---- The page ----
const $ = (id) => document.getElementById(id), run = $("run");
const lines = SHOTS.map((_, i) => { const span = document.createElement("span"); span.innerHTML = `${i ? " And" : "A web page drew"} <a>this</a>.`; run.append(span); return span; });
const links = [...lines.map((line) => line.querySelector("a")), $("end").querySelector("a")];
// Where the hand has to be: a little below the middle of each link.
const spots = links.map((link) => { const box = link.getBoundingClientRect(); return [box.left + box.width * .52, box.top + box.height * .74]; });

const clamp = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, p) => a + (b - a) * p;
const ease = (p) => p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
// The hand sets out late, slows down on the link, and clicks. [leaves, is there, where].
const REST = [1330, 690], MOVES = [
  ...SHOTS.map(([, click], i) => { const back = i ? SHOTS[i - 1][2] : 0, slow = click - back; return [slow > 1 ? click - Math.min(2.2, slow * .8) : back + .06, click - (slow > 1 ? .5 : .14), spots[i]]; }),
  [34.6, 36, [1500, 960]], [END + 2.4, AGAIN - .8, spots.at(-1)], [AGAIN + .02, OVER - .1, REST],
];
function hand(beat) {
  let from = REST, at = REST;
  for (const [leave, there, to] of MOVES) {
    if (beat < leave) break;
    const p = ease(clamp((beat - leave) / (there - leave))), bow = Math.sin(Math.PI * p) * Math.min(60, Math.hypot(to[0] - from[0], to[1] - from[1]) * .08);
    at = [mix(from[0], to[0], p), mix(from[1], to[1], p) - bow]; from = to;
  }
  return at;
}

stage.draw((t) => {
  const beat = t / BEAT + 1e-4, shot = SHOTS.some(([, a, b]) => beat >= a && beat < b), last = beat >= AGAIN + .15;
  const card = CARDS.find(([a, b]) => beat >= a && beat < b), list = last || (beat < HOLD && !shot), end = beat >= END && !last;
  $("list").hidden = !list; $("card").hidden = !card; $("end").hidden = !end;
  if (card) $("card").querySelector("h1").textContent = card[2];
  const [x, y] = hand(beat), page = list || end;
  // After "Again" the page is as it was before anybody clicked.
  lines.forEach((line, i) => { line.style.visibility = i === 0 || (!last && beat >= SHOTS[i - 1][2]) ? "visible" : "hidden"; links[i].className = !last && beat >= SHOTS[i][2] ? "seen" : ""; });
  const clicks = [...SHOTS.map((s) => s[1]), AGAIN];
  links.at(-1).className = ""; links.forEach((link, i) => { if (clicks[i] - beat < .16 && clicks[i] - beat > (i === links.length - 1 ? -.15 : 0)) link.className = "down"; });
  const over = page && links.findIndex((link, i) => (end ? i === links.length - 1 : i < SHOTS.length && lines[i].style.visibility === "visible") && Math.abs(x - spots[i][0]) < link.offsetWidth / 2 && Math.abs(y - spots[i][1]) < link.offsetHeight * .5);
  const on = page && over >= 0;
  for (const [id, show, dx, dy] of [["arrow", page && !on, 4, 4], ["hand", on, 28, 6]]) { $(id).style.display = show ? "" : "none"; $(id).style.transform = `translate(${x - dx}px, ${y - dy}px)`; }
  $("status").hidden = !on; $("status").textContent = on ? `examples/stage/${end ? "drew-this" : SHOTS[over][0]}` : "";
});
