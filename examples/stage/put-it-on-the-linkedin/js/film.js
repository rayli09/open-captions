// Who says it, from when till when, and the words. `me` tells the story, `then` is what he said that day, `mom` is hers.
const SAYS = [
  ["me", 0, 1.85, "This chair is on LinkedIn."],
  ["me", 1.85, 3.2, "Because of <i>my mom.</i>"],
  ["me", 3.2, 4.3, "She’s selling it,\nand I said,"],
  ["me then", 4.3, 5.75, "“Okay, I’ll put it\non Facebook.”"],
  ["me", 5.75, 8.0, "And <i>she</i> goes,"],
  ["mom", 6.24, 6.4, "No", { size: 200, top: 190, turn: -7 }],
  ["mom", 6.4, 6.62, "No no", { size: 230, top: 170, turn: 4 }],
  ["mom", 6.62, 6.98, "NO NO NO", { size: 196, top: 180, turn: -3 }],
  ["mom", 6.98, 8.75, "Put it on\n<b>all of them.</b>", { size: 158, top: 130, turn: -4 }],
  ["me then", 8.75, 9.42, "“Mom.”"],
  ["me then", 9.42, 10.3, "“It’s a chair.”"],
  ["mom", 10.5, 11.71, "Put it on\nthe LinkedIn!", { size: 128, top: 96, turn: -4 }],
  ["me", 11.71, 13.95, "Then somebody buys it\noff LinkedIn,"],
  ["me", 13.95, 15.55, "and <i>my mom</i> is so smug,"],
  ["me", 15.55, 17.4, "she’s like,"],
  ["mom", 16.0, 16.5, "See?", { size: 230, top: 170, turn: -6 }],
  ["mom", 16.5, 18.2, "See?", { size: 330, top: 110, turn: 5 }],
  ["me", 18.3, 18.75, "So I go,"],
  ["me then", 18.75, 20.71, "“Okay, who bought it?”"],
  ["me", 21.0, 22.9, "It’s <u>my uncle.</u>"],
  ["me", 23.95, 26.2, "<u>He</u> lives right there."],
  ["me then", 26.3, 28.2, "<u>He</u> paid for shipping."],
];
const holder = document.querySelector("#says");
const lines = SAYS.map(([who, from, till, words, { size, top, turn = 0 } = {}]) => {
  const el = holder.appendChild(document.createElement("p"));
  el.className = who;
  el.innerHTML = words;
  if (size) { el.style.fontSize = `${size}px`; el.style.top = `${top}px`; }
  return { who, from, till, el, turn };
});

stage.draw((t) => {
  for (const { who, from, till, el, turn } of lines) {
    const on = t >= from - 1e-6 && t < till;
    el.style.display = on ? "" : "none";
    if (!on || who !== "mom") continue;
    // She lands: a little too large, then a little too small, then there.
    const s = stage.keys(t - from, [[0, .72], [.09, 1.07, "ease-out"], [.18, .985, "ease-in-out"], [.27, 1, "ease-in-out"]]);
    el.style.transform = `rotate(${turn}deg) scale(${s})`;
  }
});
