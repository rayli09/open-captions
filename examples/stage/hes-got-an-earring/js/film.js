// The night desk takes everything down, word for word. LINES has who says what and when; FIELDS has what the form makes of it.
const at = (id, word = 0) => LINES.find((l) => l.id === id).w[word][1], done = (id) => LINES.find((l) => l.id === id).end;
const FIELDS = [ // label, x, y, width, [[time, text]…]; the last one that has begun is typed in
  ["Persons in car", 48, 118, 300, [[at("m1", 1), "1"], [at("m6", 4), "~1~ 2"]]],
  ["Build", 388, 118, 300, [[at("m2", 0), "big"]]],
  ["Colour", 728, 118, 304, [[at("m2", 1), "brown"]]],
  ["Came in by", 48, 248, 300, [[at("m2", 6), "window"]]],
  ["Jewellery", 388, 248, 300, [[at("m3", 3), "earring"]]],
  ["Now sitting", 728, 248, 304, [[at("m4", 4), "in front"]]],
  ["Known to caller", 48, 378, 300, [[at("d6", 2), "no"]]],
  ["Taken", 388, 378, 644, [[at("d8", 2), "crisps, 1 packet"]]],
  ["Appointment", 48, 508, 300, [[at("d8", 9), "8:00"]]],
  ["Car driven in by", 388, 508, 644, [[at("d9", 2), "?"]]],
];
// Where the camera believes somebody is: [time, x, y, width, height], and what it calls them.
const BOX = [
  [["PERSON 71%"], [0, 150, 335, 425, 610], [.67, 125, 205, 490, 740], [1.33, 118, 180, 515, 765], [2, 118, 125, 505, 820], [2.67, 126, 135, 480, 810], [3.33, 130, 248, 440, 700], [4, 180, 205, 425, 455], [4.4, 235, 205, 390, 390], [4.67, 355, 210, 275, 350], [5.4, 350, 218, 275, 350]],
  [["EARRING"], [5.87, 248, 365, 98, 130], [6.67, 236, 392, 98, 130], [7.33, 222, 412, 98, 130], [8, 180, 375, 98, 130], [8.67, 188, 405, 98, 130], [9.09, 215, 395, 98, 130]],
  [["PERSON 40%"], [9.11, 130, 250, 420, 390], [10, 130, 300, 420, 340], [10.67, 118, 395, 430, 245], [12.1, 110, 400, 430, 240]],
  [["PERSON 9%"], [12.12, 190, 20, 700, 790], [12.67, 190, 60, 700, 750], [13.33, 200, 155, 740, 650], [15.33, 200, 80, 770, 700], [16, 195, 80, 770, 700]],
  [["PERSON 2"], [16.04, 345, 130, 390, 810], [16.67, 385, 195, 440, 755], [17.33, 320, 190, 610, 760], [18.4, 330, 205, 720, 745]],
  [["PERSON 2"], [18.44, 510, 220, 560, 730], [19.33, 520, 210, 550, 740], [20.2, 480, 60, 590, 880], [20.83, 480, 60, 590, 880]],
  [["PASSENGER"], [20.85, 335, 45, 610, 500], [22, 260, 75, 660, 470], [23.3, 370, 90, 570, 450], [24.2, 370, 90, 570, 450]],
  [["DRIVER"], [24.25, 60, 170, 730, 340], [27.9, 60, 180, 700, 340]],
  [["DRIVER"], [27.92, 200, 180, 740, 620], [29.8, 200, 150, 760, 640]],
];
// What stands on the strip: the first line is there from the first frame, and a long one is cut at its full stop.
const SAID = LINES.flatMap((l) => l.id === "d8" ? [{ ...l, w: l.w.slice(0, 6) }, { ...l, w: l.w.slice(6) }] : l);
const $ = (s) => document.querySelector(s), clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - clamp(x)) ** 3;
const form = $("#form"), fields = FIELDS.map(([l, x, y, w]) => { const e = document.createElement("div"); e.className = "f"; e.style.cssText = `left:${x}px;top:${y}px;width:${w}px`; e.innerHTML = `<label>${l}</label><p></p>`; form.append(e); return e.lastChild; });
const HONK = done("d9") + 1.3, END = done("d9") + 2.1;
stage.draw((t) => {
  // the camera
  const s = 7 + t; $("#clock").textContent = `02:14:${String(Math.floor(s)).padStart(2, "0")}`; $("#cam").textContent = (t % 1 < .6 ? "● " : "  ") + "CAM 2  CAR PARK";
  const set = BOX.findLast((b) => t >= b[1][0] - .01), k = Math.max(1, set.findLastIndex((p, i) => i && t >= p[0])), a = set[k], b = set[k + 1] ?? a, p = b === a ? 0 : (t - a[0]) / (b[0] - a[0]);
  const v = [1, 2, 3, 4].map((i) => a[i] + (b[i] - a[i]) * p), since = t - set[1][0], grow = 40 * (1 - out(since / .16)) * (t > .3), bear = t >= at("m5", 2) && t < done("d6");
  Object.assign($("#box").style, { left: v[0] - grow + "px", top: v[1] - grow + "px", width: v[2] + 2 * grow + "px", height: v[3] + 2 * grow + "px" });
  $("#box").className = bear ? "sure" : ""; $("#box b").style.bottom = v[1] < 150 ? "auto" : ""; $("#box b").textContent = bear ? "BEAR 100%" : set[0][0];
  // the call
  const l = SAID.findLast((x) => t >= x.w[0][1] - .03) ?? SAID[0], desk = l.id[0] === "d";
  $("#who").style.color = desk ? "#ffe14a" : "#8fd0ff"; $("#who span").textContent = desk ? "Nightdesk" : "Caller";
  $("#line").style.color = desk ? "#ffe14a" : "#fff";
  $("#line").innerHTML = l.w.map(([w, s], i) => { const q = clamp((t - s + .06) / .13 + (l.id === "m1" ? 9 : 0)), up = 1 + .22 * Math.sin(Math.PI * q); return `<span style="opacity:${q > 0 ? 1 : 0};transform:scale(${up}) translateY(${(1 - out(q)) * 26}px)">${w}</span>`; }).join(" ");
  // the form
  FIELDS.forEach(([, , , , steps], i) => {
    const s = steps.findLast(([at]) => t >= at); let h = "";
    if (s) { const plain = s[1], n = Math.floor((t - s[0]) * 24) + 1;
      if (plain[0] === "~") h = `<s>1</s>${n > 3 ? " 2" : ""}`; else if (plain === "?") h = Math.floor(t * 2.6) % 2 ? "<u></u>" : ""; else h = plain.slice(0, n) + (n < plain.length ? "<u></u>" : ""); }
    fields[i].innerHTML = h;
    fields[i].parentNode.style.background = s && t - s[0] < .7 ? `rgb(255 225 74 / ${.75 * (1 - clamp((t - s[0]) / .7))})` : "";
  });
  // the horn, then the name
  const h = t - HONK, H = $("#honk"); H.style.display = h > 0 && h < .8 ? "" : "none"; if (h > 0) H.style.transform = `translate(-50%, -50%) rotate(-7deg) scale(${.7 + .4 * out(h / .08) - .06 * clamp(h / .8)}) translateX(${3 * Math.sin(h * 20)}px)`;
  const e = out((t - END) / .3); $("#end").style.display = e > 0 ? "" : "none"; $("#end").style.transform = `translateY(${(1 - e) * 960}px)`;
  $("#box").style.display = "";
});
