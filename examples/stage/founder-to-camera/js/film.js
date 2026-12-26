const $ = (id) => document.getElementById(id), W = 1920, H = 1080, O = "#ff6b1c";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const f = (n) => n / 24;                                   // frame of the cut -> seconds
const out = (t, a, d = .3) => 1 - Math.pow(1 - clamp((t - a) / d), 4);        // comes in fast, settles
const ink = (t, a, d = .2) => { const p = clamp((t - a) / d); return p * p * (3 - 2 * p); };

// ---------- her, over whatever stands in `back`, in the colours of the graded picture
const her = $("her"), hx = her.getContext("2d");
const HER = [[0, f(28)], [f(154), f(265)], [f(436), f(467)], [f(790), f(885)]];
stage.draw((t) => {
  hx.clearRect(0, 0, W, H);
  if (!HER.some(([a, b]) => t >= a && t < b)) return;
  hx.globalCompositeOperation = "source-over"; hx.drawImage(stage.image("subject"), 0, 0, W, H);
  hx.globalCompositeOperation = "source-in"; hx.drawImage(stage.image("plate"), 0, 0, W, H);
});

// ---------- small captions: what she says, whenever no large words say it
const SUB = [
  [4.70, 6.42, "The refund policy changed in March."],
  [8.40, 9.72, "And the guy who wrote page nine"], [9.72, 11.0, "doesn’t even work here anymore."],
  [11.1, 12.5, "For years, that was fine,"], [12.5, 13.6, "because nobody read it."],
  [13.8, 16.1, "But now your AI agents are reading it."], [16.42, 17.4, "All of it."],
  [19.47, 21.87, "Last month, ours gave a customer"], [21.87, 22.95, "a full refund,"], [22.95, 25.45, "on a policy we dropped two years ago."], [25.73, 27.75, "And it was so polite about it."],
  [27.93, 28.55, "So we built"],
  [29.73, 31, "Somebody says in a meeting,"],
  [33, 35.5, "Emend finds every page that still says sixty,"], [35.5, 36.6, "and fixes it."],
  [36.87, 38.65, "It shows you who said it,"], [38.65, 39.65, "and when."],
  [40, 42.7, "And any agent that read the old page"], [42.7, 44.04, "gets told it was wrong."],
  [44.04, 46.35, "Emend is open to everyone, today."], [46.5, 47.42, "Bring us your wiki."], [47.42, 48.6, "We won’t put it in there."],
  [53.62, 55.4, "That was HR’s."]];
const PAPER = [f(885), f(960)], MUD = [f(110), f(154)];                             // the full page: dark words there
stage.draw((t) => {
  const s = SUB.find(([a, b]) => t >= a && t < b), dark = t >= PAPER[0] && t < PAPER[1];
  $("sub").innerHTML = s ? (t >= MUD[0] && t < MUD[1] ? `<span style="background:#1b1c19d9;border-radius:12px;padding:8px 22px 11px">${s[2]}</span>` : s[2]) : "";
  $("sub").style.cssText += dark ? "color:#1b1c19;text-shadow:none" : "color:#fff;text-shadow:0 1px 3px #000a,0 0 26px #000c";
  $("note").style.cssText += dark || t >= f(1340) ? "color:#1b1c19;text-shadow:none" : "color:#fff;text-shadow:0 1px 6px #000a";
});

// ---------- helpers for what comes and goes
const add = (where, html, css = "", cls = "abs") => { const e = document.createElement("div"); e.className = cls; e.style.cssText = css; e.innerHTML = html; $(where).append(e); return e; };
const during = (e, a, b, fn) => stage.draw((t) => { const on = t >= a && t < b; e.style.visibility = on ? "visible" : "hidden"; if (on && fn) fn(t); });
const rise = (e, a, b, x = 0, y = 26) => during(e, a, b, (t) => { const p = out(t, a); e.style.opacity = clamp(p * 1.4); e.style.transform = `translate(${x * (1 - p)}px,${y * (1 - p)}px)`; });
// a pen stroke drawn by hand through something w wide
const stroke = (e, w, h, a, weight = 16, d = .17) => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("width", w); s.setAttribute("height", h); s.style.cssText = "left:0;top:0";
  s.innerHTML = `<path class="pen" pathLength="1" stroke-width="${weight}" stroke-dasharray="1 2" d="M${-w * .04} ${h * .60} C${w * .3} ${h * .50} ${w * .55} ${h * .66} ${w * 1.05} ${h * .49}"/>`;
  e.append(s); const p = s.firstChild; stage.draw((t) => { const k = ink(t, a, d); p.style.strokeDashoffset = 1 - k; p.style.opacity = k > 0 ? 1 : 0; });
};
const caret = (size, c = O) => `<svg style="position:static;display:inline-block;vertical-align:baseline" width="${size * .62}" height="${size * .72}" viewBox="0 0 62 72"><path d="M6 66 L31 8 L56 66" fill="none" stroke="${c}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// ---------- 1. the claim: behind her, then over the machine that eats it
const SIZE = 236;
const one = add("back", ["Your", "company", "wiki"].map((w) => `<span>${w}</span>`).join(" "), `left:0;width:1920px;text-align:center;top:96px;font-size:${SIZE - 14}px`, "abs big");
during(one, 0, f(28), (t) => [...one.querySelectorAll("span")].forEach((s, i) => s.style.opacity = t >= [0, .27, .75][i] ? 1 : 0));
// "is lying to you", cut in strips by the machine
const STRIPS = 30, line = add("front", "", "left:0;top:410px;width:1920px;height:300px");
for (let i = 0; i < STRIPS; i++) {
  const s = document.createElement("div"), x = i / STRIPS * 100;
  s.className = "abs big"; s.innerHTML = `is <span style="color:${O}">lying</span> to you`;
  s.style.cssText = `left:0;width:1920px;text-align:center;font-size:${SIZE}px;height:300px;clip-path:inset(-60px ${100 - x - 100 / STRIPS}% -60px ${x}%)`;
  line.append(s);
}
during(line, f(28), 3.35, (t) => [...line.children].forEach((s, i) => {
  const r = (k) => { const v = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return v - Math.floor(v); };
  const u = Math.max(0, t - 2.0 - r(1) * .16);                                  // the bang
  s.children[0].style.opacity = t >= 1.2 ? 1 : 0; s.style.opacity = 1;
  s.style.transform = `translate(${(r(2) - .5) * 240 * u}px,${-520 * u * (0.7 + r(3)) + 2100 * u * u}px) rotate(${(r(4) - .5) * 46 * u}deg)`;
}));

// ---------- her name
const name = add("front", "<b>Nora Quill</b>Founder and CEO, Emend", "left:96px;bottom:150px", "abs name");
rise(name, 2.95, f(110), 0, 14);

// the page in the mud says sixty; it was changed
const mud = add("front", "", "left:1150px;top:300px;width:130px;height:60px;transform:rotate(-15deg)"); during(mud, f(110), f(154)); stroke(mud, 128, 66, 5.25, 9, .2);

// ---------- 2. the price changed twice, and the page lost its writer
const price = (txt, x, a, b, struck, c = "#fff") => { const e = add("back", txt, `left:${x}px;top:88px;font-size:270px;color:${c}`, "abs big"); rise(e, a, b, 0, 40); if (struck) stroke(e, 455, 270, struck, 22); return e; };
price("$40", 90, 6.78, 8.36, 7.13); price("$48", 690, 7.18, 8.36, 7.6); price("$55", 1300, 7.66, 8.36, 0, O);
const p9 = add("back", "page 9", "left:96px;top:88px;font-size:236px", "abs big"), by = add("back", "by Greg", "left:1040px;top:88px;font-size:236px", "abs big");
rise(p9, 9.0, f(265), 0, 40); rise(by, 9.0, f(265), 0, 40); stroke(by, 790, 236, 9.95, 22, .24);

// ---------- 3. every word
const ev = add("back", "every", "left:40px;top:150px;font-size:268px", "abs big"), wo = add("back", "word", "left:1235px;top:150px;font-size:268px", "abs big");
during(ev, 18.3, f(467), (t) => ev.style.opacity = ink(t, 18.3, .1)); during(wo, 18.62, f(467), (t) => wo.style.opacity = ink(t, 18.62, .1));
SUB.push([17.5, 18.29, "And they believe"]);

// ---------- 4. the polite agent
const chat = add("front", `<div style="display:flex;align-items:center;gap:14px;font-size:27px;font-weight:600;padding:26px 34px 20px;border-bottom:2px solid #1b1c1914">
  <i style="width:16px;height:16px;border-radius:9px;background:#3c9a5f"></i>Support agent</div><div id="msgs" style="padding:28px 34px 34px;display:flex;flex-direction:column;gap:18px;font-size:33px;line-height:1.28;letter-spacing:-.012em"></div>`,
  "left:950px;top:190px;width:850px;white-space:normal", "abs card");
rise(chat, 20.15, f(668), 60, 0);
const msg = (html, me, a) => { const m = document.createElement("div"); m.innerHTML = html; m.style.cssText = `align-self:${me ? "flex-end" : "flex-start"};max-width:86%;padding:18px 26px;border-radius:24px;background:${me ? "#1b1c19" : "#e7e3d9"};color:${me ? "#fff" : "#1b1c19"}`; $("msgs").append(m); stage.draw((t) => { m.style.display = t >= a ? "" : "none"; const p = out(t, a, .25); m.style.transform = `translateY(${18 * (1 - p)}px)`; }); return m; };
msg("Can I still return a desk I bought in January?", 1, 20.6);
msg("Of course! I’ve refunded the full $2,400.", 0, 22);
const pol = msg(`<span style="font-size:26px;font-weight:600;position:relative;white-space:nowrap">Policy used: 365-day returns</span>`, 0, 23.25); pol.style.background = "none"; pol.style.padding = "0 26px"; pol.style.color = "#6a675e";
stroke(pol.firstChild, 345, 34, 24.25, 5, .3);
msg("Please keep the desk. It’s been an absolute pleasure!", 0, 26.3);

// ---------- 5. Emend
const logo = (s, c = "#fff") => `<span style="font-weight:650;font-size:${s}px;letter-spacing:-.05em;color:${c};line-height:1">Emend${caret(s * .62).replace("<svg style=\"", `<svg style="margin-left:${s * .07}px;`)}</span>`;
const lg = add("front", logo(205), "left:985px;top:390px;text-shadow:0 2px 40px #0008"); rise(lg, 28.61, 29.7, 0, 30);
lg.append(Object.assign(document.createElement("div"), { textContent: "Your company wiki, corrected as you talk.", style: "font-size:39px;font-weight:500;letter-spacing:-.015em;margin-top:22px" }));

// what was said
const talk = add("front", `<div style="font-size:26px;font-weight:600;color:#6a675e;display:flex;justify-content:space-between"><span>Weekly sync</span><span>Tuesday, 10:42</span></div>
  <canvas id="wave" width="760" height="96" style="margin:22px 0 16px;display:block"></canvas>
  <div style="font-size:44px;line-height:1.22;letter-spacing:-.02em;font-weight:500"><b style="font-weight:650">Priya:</b> <span id="said"></span></div>`, "left:960px;top:300px;width:840px;padding:34px 40px 40px;white-space:normal", "abs card");
rise(talk, 30.6, 33.03, 60, 0);
const SAID = [["refunds", 31.04], ["are", 31.45], ["thirty", 31.7], ["days", 32.1], ["now.", 32.35]];
stage.draw((t) => {
  if (t < 30.55 || t > 33.05) return;
  $("said").innerHTML = SAID.map(([w, a]) => `<span style="opacity:${t >= a ? 1 : 0};${/thirty|days/.test(w) && t >= 32.45 ? "background:linear-gradient(#ff6b1c55,#ff6b1c55) 0 88%/100% 42% no-repeat" : ""}">${w}</span>`).join(" ");
  const c = $("wave").getContext("2d"); c.clearRect(0, 0, 760, 96);
  for (let i = 0; i < 95; i++) { const at = 30.65 + i / 95 * 1.95, l = at > 31 && at < 32.5 ? .25 + .75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .61) + .25 * Math.sin(i * 5.1)) : .07; c.fillStyle = at <= t ? O : "#1b1c1930"; const h = Math.min(92, 88 * l); c.fillRect(i * 8, 48 - h / 2, 5, h); }
});

// every page that says sixty
const PAGES = ["Refund policy", "Help center", "Order emails", "Shop FAQ", "Phone script", "New starters", "Terms", "Store signs"];
const grid = add("back", "", "left:880px;top:120px;width:960px;height:760px"), num = add("front", "", "left:884px;top:62px;font-size:34px;font-weight:600;text-shadow:0 1px 14px #000c");
PAGES.forEach((title, i) => {
  const x = i % 4, y = i >> 2, a = 33.25 + i * .07, fix = 35.53 + (x + y * 1.4) * .085;
  const e = document.createElement("div"); e.className = "abs card"; e.style.cssText = `left:${x * 240}px;top:${y * 356}px;width:222px;height:334px;border-radius:10px;padding:22px 20px`;
  e.innerHTML = `<div style="font-weight:650;font-size:24px;letter-spacing:-.02em">${title}</div>` + [92, 78, 88].map((w) => `<div style="height:7px;border-radius:4px;background:#1b1c1922;width:${w}%;margin-top:13px"></div>`).join("") +
    `<div style="position:relative;margin:24px 0 8px;font-weight:650;font-size:38px;letter-spacing:-.04em;display:inline-block" class="old">60 days</div><div class="new" style="position:absolute;left:20px;top:200px;font-weight:650;font-size:38px;letter-spacing:-.04em;color:${O}">30 days</div>` + `<div style="position:absolute;left:20px;right:20px;bottom:26px">` + [84, 60].map((w) => `<div style="height:7px;border-radius:4px;background:#1b1c1922;width:${w}%;margin-top:13px"></div>`).join("") + `</div>`;
  grid.append(e); const old = e.querySelector(".old"), nw = e.querySelector(".new"); stroke(old, 138, 46, fix, 7, .12);
  stage.draw((t) => {
    const p = out(t, a, .4); e.style.opacity = p; e.style.transform = `translate(${70 * (1 - p)}px,${30 * (1 - p)}px) rotate(${(1 - p) * 5}deg)`;
    const hit = ink(t, 34.15 + i * .05, .12); old.style.background = `linear-gradient(#ff6b1c50,#ff6b1c50) 0 0/${hit * 100}% 100% no-repeat`; old.style.opacity = t > fix + .12 ? .45 : 1;
    const q = out(t, fix + .1, .25); nw.style.opacity = q; nw.style.transform = `translateY(${10 * (1 - q)}px)`;
  });
});
during(grid, 33.2, f(885)); during(num, 34.15, f(885), (t) => num.textContent = t < 35.55 ? "8 pages still say 60 days" : "8 pages fixed");

// the page itself: the one that lay in the mud, now right, with who said so
const sheet = add("front", `<div class="abs" style="left:230px;top:150px;font-weight:700;font-size:118px;letter-spacing:-.04em">Refund policy</div>
 <div class="abs" style="left:232px;top:372px;font-size:58px;letter-spacing:-.025em;font-weight:450">Customers can return anything within <span id="s60" style="position:relative;display:inline-block;color:#8d897e">60</span> <b id="s30" style="color:${O};font-weight:700">30</b> days.</div>
 <div id="who" class="abs" style="left:232px;top:560px;border-left:8px solid ${O};padding:6px 0 6px 34px"><div id="w1" style="font-size:54px;font-weight:600;letter-spacing:-.03em">Priya said so.</div><div id="w2" style="font-size:42px;margin-top:12px;color:#55534b;letter-spacing:-.02em">Weekly sync, Tuesday, 10:42</div><div id="w3" style="font-size:42px;margin-top:8px;color:#55534b;letter-spacing:-.02em">Approved by Nora</div></div>
 <div class="abs" style="left:1660px;top:930px;font-size:34px;color:#8d897e">9</div>`, "background:#f7f5f0;color:#1b1c19", "full");
stroke($("s60"), 66, 70, 36.95, 9, .16);
during(sheet, ...PAPER, (t) => {
  $("s30").style.opacity = ink(t, 37.13, .08); const a = out(t, 37.6), b = out(t, 38.67);
  $("who").style.opacity = a; $("who").style.transform = `translateX(${-24 * (1 - a)}px)`; $("w2").style.opacity = b; $("w3").style.opacity = out(t, 39.2);
});

// the agents are told
const told = add("front", ["Support", "Sales", "Billing"].map((n, i) => `<div class="card row" style="display:flex;align-items:center;justify-content:space-between;width:850px;height:138px;padding:0 38px;margin-bottom:20px;font-size:36px;letter-spacing:-.02em"><b style="font-weight:650">${n} agent</b><span style="position:relative;display:block;width:390px;height:46px;text-align:right"><span class="abs a" style="right:0;color:#6a675e">read the old page</span><span class="abs b" style="right:0;color:${O};font-weight:650">told: it’s 30 now</span></span></div>`).join(""), "left:950px;top:270px");
during(told, 40.45, f(1057), (t) => told.querySelectorAll(".row").forEach((r, i) => {
  const p = out(t, 40.5 + i * .3, .35), q = ink(t, 42.8 + i * .2, .1); r.style.opacity = p; r.style.transform = `translateX(${60 * (1 - p)}px)`;
  r.querySelector(".a").style.opacity = 1 - q; r.querySelector(".b").style.opacity = q;
}));

// ---------- 6. the last page
const end = add("front", `<div class="abs" style="left:0;width:1920px;text-align:center;top:400px">${logo(230, "#1b1c19")}</div><div class="abs" style="left:0;width:1920px;text-align:center;top:672px;font-size:44px;font-weight:500;letter-spacing:-.02em">Open to everyone, today</div>`, "background:#f7f5f0;color:#1b1c19", "full");
during(end, f(1340), 99);

