// The rooms are a finished 3D film, assets/rooms.mp4, or are drawn here from the same model (js/rooms.js). This lays the words and the app over them. A beat is 0.4 s, a bar 0.8 s, and every cut is on a bar.
const BAR = .8, box = document.querySelector("#words");
const clamp = (x) => Math.max(0, Math.min(1, x)), spring = (x) => x <= 0 ? 0 : 1 - Math.exp(-9 * x) * Math.cos(13 * x);
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>', CROSS = TICK.replace(/d="[^"]*"/, 'd="M6.5 6.5l11 11M17.5 6.5l-11 11"');

// ------------------------------------------------ what is written, and when
const shown = [];
function put(from, until, kind, html, style = "", live) {
  const el = document.createElement("div"); el.className = kind; el.innerHTML = html; el.style.cssText = style; box.append(el);
  shown.push({ from, until, el, live });
}
const say = (from, until, html) => put(from, until, "say", html);

say(.1, 1.6, "Ada needs <b>a chair.</b>");
put(1.7, 3.2, "over", "Approved by email", "left:236px;top:320px");
put(2.0, 3.2, "over", "Approved in Unanimously", "left:1090px;top:320px");
put(1.8, 3.2, "say", "Same chair. Same Monday.", "left:288px");

// the app: three people, three ticks. `no` is the one who says no
const FACES = { Mia: ["#f0a24a", "Her manager"], Tom: ["#3c6b8a", "Finance"], Lu: ["#8a5bb0", "Office"] };
function card(from, until, what, price, at, end, no, style) {
  const rows = Object.entries(FACES).map(([n, [c, job]]) => `<div class="row"><svg class="face" viewBox="0 0 56 56"><circle cx="28" cy="28" r="28" fill="${c}"/><circle cx="28" cy="24" r="10" fill="#ffe2c8"/><path d="M8 56c0-13 9-20 20-20s20 7 20 20" fill="#ffe2c8"/></svg><div>${n}<small>${job}</small></div><div class="mark"></div></div>`).join("");
  put(from, until, "card", `<h1>${what}<span>${price}</span></h1>${rows}<div class="foot">Waiting for 3</div>`, style, (el, t) => {
    const marks = el.querySelectorAll(".mark"), foot = el.querySelector(".foot"); let left = 3;
    marks.forEach((m, i) => {
      const on = t >= at[i], bad = no === i; if (on) left--;
      m.style.background = on ? bad ? "#e8340a" : "#0f7a4f" : "#0d35271a"; m.style.color = "#fff"; m.innerHTML = on ? bad ? CROSS : TICK : ""; m.style.transform = `scale(${on ? .4 + .6 * spring((t - at[i]) * 1.6) : 1})`;
    });
    const done = t >= end; foot.textContent = done ? no === undefined ? "Approved in 4 seconds" : "Declined in 4 seconds" : `Waiting for ${left}`;
    foot.style.background = done ? no === undefined ? "#0f7a4f" : "#e8340a" : "#0d352780"; foot.style.transform = `scale(${done ? .86 + .14 * spring((t - end) * 1.6) : 1})`;
  });
}
card(3.2, 5.6, "Chair for Ada", "$240", [3.4, 3.6, 3.8], 4.0, undefined, "left:1364px;top:70px");
say(4.0, 5.6, "<b>Approved.</b>");

const tag = (from, until, who, day) => put(from, until, "tag", "", "", (el, t) => { el.innerHTML = `${who} <i>${day(t)}</i>`; });
const days = (from, to, a, b) => (t) => `Day ${Math.round(a + (b - a) * clamp((t - from) / (to - from)))}`;
tag(5.6, 7.2, "By email", days(5.8, 7.1, 1, 9)); say(5.7, 7.2, "Looping in Finance.");

// the tower: one storey a bar
[["A desk for Bo.", 3], ["A sofa.", 4], ["A piano.", 4], ["Table tennis.", 3], ["Fifteen chairs.", 5]].forEach(([what, s], i) => {
  const at = 7.2 + i * BAR, until = i === 4 ? 11.7 : at + BAR;
  put(at, until, "say", what); put(at + .2, until, "chip", `${TICK}${s} seconds`);
});
tag(12.8, 15.2, "By email", days(12.8, 15.1, 24, 71));
say(13.15, 13.95, "Looping in Legal."); say(13.95, 14.75, "Legal is on holiday."); say(14.75, 15.2, "Back to Finance.");

say(15.3, 18.4, "A <b>pool?</b>");
card(15.7, 18.4, "Pool", "$48,000", [16, 16.8, 99], 16.8, 1, "left:104px;top:300px");

tag(18.4, 21.6, "By email", days(18.4, 18.8, 88, 94)); say(18.5, 20.75, "<b>Approved!</b>"); say(20.75, 21.6, "Wait. Which budget?");

put(21.6, 99, "", "Unanimously", "", undefined); shown.at(-1).el.id = "name";
put(22.2, 99, "", "A yes or a no,<br>in seconds.", "", undefined); shown.at(-1).el.id = "line";

const type = Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(`${w} 40px Brico`)));
const room = document.querySelector("#room"), filmed = stage.layers.includes("plate"); if (filmed) room.dataset.layer = "plate";
const drawn = filmed ? null : rooms(room);
stage.draw(async (t) => {
  await type; if (drawn) (await drawn)(t);
  for (const { from, until, el, live } of shown) {
    const on = t >= from - 1e-4 && t < until - 1e-4; el.style.display = on ? "" : "none"; if (!on) continue;
    const x = spring((t - from) * 1.5), tagged = el.className === "tag";
    if (!tagged) { el.style.transform = `translateY(${(1 - x) * 46}px) rotate(${(1 - x) * -1.6}deg)`; el.style.opacity = clamp((t - from) / .07); }
    live?.(el, t);
  }
});
