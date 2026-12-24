// Notes on the picture, for `play.html`: a person marks a frame and says what they mean, and
// the agent's answers come back here. Text goes into the page as text only.
const over = $("#over"), row = $("#notes"), writing = $("#write"), reading = $("#read");
const make = (tag, props = {}, ...inside) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...inside);
  return el;
};

let notes = [], trouble = "", known = false;
// The note that is open to be read, and those with an answer nobody has seen yet.
let open_ = null;
const news = new Set();
// Notes being written, by number, a new one under "new". They outlive every redraw of the
// page, and a reload of the player.
let drafts = {}, key = null, pen = false;
try { ({ drafts, key } = { drafts: {}, key: null, ...JSON.parse(sessionStorage.notes ?? "{}") }); } catch { /* none */ }
const draft = () => drafts[key];
const keep = () => { sessionStorage.notes = JSON.stringify({ drafts, key }); };

const last = () => clip.frames - 1;
const seconds = (at) => (at / clip.fps).toFixed(2);
// A note stays at its time, whatever the frames are now.
const frameOf = ({ time }) => Math.floor(time * clip.fps + 1e-3);
const span = (note) => [frameOf(note), note.until ? frameOf(note.until) : frameOf(note)];
const when = (from, to) => (to > from ? `${seconds(from)} – ${seconds(to)} s` : `${seconds(from)} s`);
const about = (note) => `Note ${note.id}, ${{ open: "open", answered: "answered", done: "done" }[note.state]}`;

// ---------------------------------------------------------------- marks

function bounds(mark) {
  if (mark?.point) return [...mark.point, ...mark.point];
  if (mark?.box) { const [x, y, w, h] = mark.box; return [x, y, x + w, y + h]; }
  const all = mark?.lines?.flat() ?? [];
  if (!all.length) return null;
  const xs = all.map(([x]) => x), ys = all.map(([, y]) => y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function shape(mark, state = "") {
  let d = "";
  if (mark?.box) { const [x, y, w, h] = mark.box; d = `M${x} ${y}h${w}v${h}h${-w}z`; }
  for (const line of mark?.lines ?? []) d += `M${line.map((at) => at.join(" ")).join("L")}${line.length < 2 ? "h0" : ""}`;
  if (!d) return [];
  return ["edge", "ink"].map((name) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("class", `${name} ${state}`);
    path.setAttribute("d", d);
    return path;
  });
}

// A pin's sharp corner is on the point, the upper right corner of the box or the top of
// the drawing.
function stick(pin, mark) {
  const size = 28, { clientWidth: w, clientHeight: h } = over;
  const box = mark?.box && bounds(mark), top = mark?.lines?.flat().toSorted((a, b) => a[1] - b[1])[0];
  const at = mark?.point ?? top ?? (box && [box[2], box[1]]);
  const x = at ? at[0] / clip.width * w : 8, y = at ? at[1] / clip.height * h : size + 4;
  pin.classList.toggle("left", x + size > w);
  pin.classList.toggle("low", y - size < 0);
  pin.style.left = `${x + size > w ? x - 24 : x}px`;
  pin.style.top = `${y - size < 0 ? y : y - 24}px`;
}

// Everything about notes that depends on the moment. It runs on every frame, and does
// nothing when the same is to be seen.
let seen = "";
function showNotes(anew) {
  $("#next").hidden = !notes.length;
  const held = sound.paused ? 0 : clip.fps * 0.7;
  const here = notes.filter((note) => {
    const [from, to] = span(note);
    const now = Math.min(frame, last()) >= Math.min(from, last()) && frame <= Math.max(to, from + held);
    return now && note.id !== key && (note.state !== "done" || note.id === open_ || news.has(note.id));
  });
  const mine = draft();
  const shown = JSON.stringify([here.map((n) => [n.id, n.state, n.mark]), open_, mine, key, [...news]]);
  if (!anew && shown === seen) return;
  seen = shown;
  const pins = here.map((note) => {
    const pin = make("button", { className: `pin ${note.state}${note.id === open_ ? " on" : ""}`, textContent: note.state === "done" ? "✓" : note.id, title: note.text });
    pin.setAttribute("aria-label", about(note));
    pin.onclick = () => read(note.id);
    stick(pin, note.mark);
    return pin;
  });
  const focused = document.activeElement?.id === "spot";
  if (mine?.mark) {
    const pin = make("button", { id: "spot", className: "pin", textContent: mine.id ?? "+", title: "Arrow keys move it, with Shift they make it a box" });
    pin.setAttribute("aria-label", "The mark. Arrow keys move it, with Shift they make it a box");
    pin.onkeydown = nudge;
    // Drawing goes on right through it.
    pin.style.pointerEvents = "none";
    stick(pin, mine.mark);
    pins.push(pin);
  }
  over.classList.toggle("write", Boolean(mine));
  $("#marks").setAttribute("viewBox", `0 0 ${clip.width} ${clip.height}`);
  $("#marks").setAttribute("preserveAspectRatio", "none");
  $("#marks").replaceChildren(...here.flatMap((note) => shape(note.mark, note.state)), ...shape(mine?.mark));
  over.querySelectorAll(".pin").forEach((pin) => pin.remove());
  over.append(...pins);
  if (focused) $("#spot")?.focus();
  settle();
}

// ---------------------------------------------------------------- the line of time

function showRow() {
  if (row.querySelector(".grip.held")) return;
  const wide = row.clientWidth, size = 18, at = (n) => (n / clip.frames) * wide;
  const mine = draft(), all = notes.filter((note) => note.id !== key).map((note) => {
    const [from, to] = span(note);
    return { note, from: Math.min(from, last()), to: Math.min(to, last()), name: note.state };
  });
  if (mine) all.push({ from: Math.min(mine.frame, last()), to: Math.min(mine.until ?? mine.frame, last()), name: "" });
  all.sort((a, b) => a.from - b.from);
  // Pins at nearly the same time stand beside each other.
  let edge = 0;
  for (const it of all) { it.x = Math.max(edge, at(it.from) - size / 2); edge = it.x + size + 2; }
  edge = wide;
  for (const it of all.toReversed()) { it.x = Math.min(edge - size, it.x); edge = it.x - 2; }

  const focused = row.contains(document.activeElement) ? document.activeElement.dataset.is : null;
  const spans = all.filter((it) => it.to > it.from).map((it) => {
    const bar = make("div", { className: `span ${it.name || "mine"}` });
    bar.style.left = `${at(it.from)}px`;
    bar.style.width = `${at(it.to - it.from + 1)}px`;
    return bar;
  });
  const pins = all.filter((it) => it.note).map(({ note, x }) => {
    const pin = make("button", { className: `pin ${note.state}${note.id === open_ ? " on" : ""}${note.id > 99 ? " long" : ""}`, textContent: note.state === "done" ? "✓" : note.id, title: `${note.text}\n${when(...span(note))}` });
    pin.setAttribute("aria-label", `${about(note)}, at ${when(...span(note))}`);
    pin.dataset.is = note.id;
    pin.style.left = `${x}px`;
    pin.onpointerdown = (e) => e.stopPropagation();
    pin.onclick = () => read(note.id);
    return pin;
  });
  const grips = !mine ? [] : (mine.until === null ? ["frame"] : ["frame", "until"]).map((which) => grip(which, at));
  const hint = make("div", { className: `hint${trouble ? " wrong" : ""}`, textContent: trouble || "Right-click the picture to leave a note" });
  row.replaceChildren(...spans, ...pins, ...grips, ...(trouble || !all.length ? [hint] : []));
  if (focused) row.querySelector(`[data-is="${focused}"]`)?.focus();

  // What the button beside the notes says: an answer first, then what is left.
  const fresh = notes.find((note) => news.has(note.id)), left = notes.filter((note) => note.state !== "done").length;
  $("#next").textContent = fresh ? `Note ${fresh.id}: ${fresh.state === "done" ? "done" : "answer"}` : left ? `${left} open` : "All done";
  $("#next").style.background = fresh ? "var(--answer)" : "";
  $("#note").textContent = drafts.new && !mine ? "Go on writing" : "Note";
}

// One end of the note being written. The picture shows the frame it is at.
function grip(which, at) {
  const el = make("div", { className: "grip", tabIndex: 0, title: which === "frame" ? "When the note starts" : "When it ends" });
  el.dataset.is = which;
  const show = () => {
    const mine = draft();
    el.style.left = `${at(Math.min(mine[which], last()) + (which === "until" ? 1 : 0))}px`;
    const bar = row.querySelector(".mine");
    if (bar) [bar.style.left, bar.style.width] = [`${at(mine.frame)}px`, `${at(mine.until - mine.frame + 1)}px`];
    for (const [name, value] of Object.entries({ valuemin: 0, valuemax: last(), valuenow: mine[which], valuetext: `${seconds(mine[which])} s` })) el.setAttribute(`aria-${name}`, value);
  };
  el.setAttribute("role", "slider");
  el.setAttribute("aria-label", el.title);
  show();
  const set = (to) => {
    const mine = draft();
    if (which === "until") mine.until = Math.max(mine.frame + 1, Math.min(last(), to));
    else mine.frame = Math.max(0, Math.min(mine.until === null ? last() : mine.until - 1, to));
    show();
    go(mine[which]);
    showWriting();
    keep();
  };
  el.onpointerdown = (e) => {
    e.stopPropagation();
    if (!sound.paused) toggle();
    el.setPointerCapture(e.pointerId);
    el.classList.add("held");
  };
  el.onpointermove = (e) => {
    if (!el.hasPointerCapture(e.pointerId)) return;
    const { left, width } = row.getBoundingClientRect();
    set(Math.floor((e.clientX - left) / width * clip.frames));
  };
  el.onlostpointercapture = () => {
    el.classList.remove("held");
    if (!draft()) return;
    // The mark belongs to the first frame.
    go(draft().frame);
    showRow();
  };
  el.onkeydown = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    set(draft()[which] + step * (e.shiftKey ? 10 : 1));
    showRow();
  };
  return el;
}

// ---------------------------------------------------------------- where the cards are

// Beside what is marked, where there is room, and never on it if that can be helped.
function settle() {
  const card = [writing, reading].find((card) => !card.hidden);
  if (!card) return;
  const mark = card === writing ? draft()?.mark : notes.find((note) => note.id === open_)?.mark;
  const picture = over.getBoundingClientRect(), main = $("main").getBoundingClientRect();
  const { offsetWidth: w, offsetHeight: h } = card, gap = 14, edge = 8;
  const room = { left: edge, top: edge, right: innerWidth - edge, bottom: (h + 2 * edge <= main.height ? main.bottom : innerHeight) - edge };
  const hold = (v, low, high) => Math.max(low, Math.min(high, v));
  const box = bounds(mark);
  let x = room.right - w, y = room.bottom - h;
  if (box) {
    const [l, t, r, b] = box.map((v, n) => (n % 2 ? picture.top + v / clip.height * picture.height : picture.left + v / clip.width * picture.width));
    // Its pin stands above and to the right of it.
    const sides = [
      [room.right - r - gap - 24 - w, r + gap + 24, t - 24],
      [l - gap - w - room.left, l - gap - w, t - 24],
      [room.bottom - b - gap - h, l, b + gap],
      [t - 24 - gap - h - room.top, l, t - 24 - gap - h],
    ];
    // Beside a mark in a narrow window it would lie on the words of the same line.
    if (main.width < 560) sides.push(...sides.splice(0, 2));
    const side = sides.find(([left]) => left >= 0) ?? sides.toSorted((a, b) => b[0] - a[0])[0];
    [, x, y] = side;
  }
  card.style.left = `${hold(x, room.left, room.right - w)}px`;
  card.style.top = `${hold(y, room.top, Math.max(room.top, room.bottom - h))}px`;
}

// ---------------------------------------------------------------- writing

// Starts a note here, or goes on with the one that was left.
function write(mark = null, id = "new") {
  if (!sound.paused) toggle();
  open_ = null;
  reading.hidden = true;
  if (!draft()) {
    key = id;
    drafts[key] ??= { id: null, text: "", frame, until: null, mark: null };
    if (mark || !draft().mark) pen = false;
  }
  if (mark) markHere(mark);
  else go(Math.min(draft().frame, last()));
  writing.querySelector("textarea").value = draft().text;
  writing.querySelector(".wrong").textContent = "";
  writing.hidden = false;
  keep();
  showWriting();
  showRow();
  showNotes(true);
  writing.querySelector("textarea").focus();
}

// What is marked is on the frame that is seen, so the note starts there.
function markHere(mark) {
  const mine = draft();
  if (mine.frame !== frame) {
    mine.frame = frame;
    if (mine.until !== null && mine.until <= frame) mine.until = null;
  }
  mine.mark = mark;
}

function showWriting() {
  const mine = draft(), part = (name) => writing.querySelector(name);
  if (!mine) return;
  part(".when").textContent = when(mine.frame, mine.until ?? mine.frame);
  part(".end").textContent = mine.until === null ? "Lasts longer…" : "Only this moment";
  part(".end").title = mine.until === null ? "For a stretch of time" : "";
  part(".end").hidden = mine.until === null && mine.frame >= last();
  part(".box").setAttribute("aria-pressed", !pen);
  part(".pen").setAttribute("aria-pressed", pen);
  part(".clear").style.visibility = mine.mark ? "" : "hidden";
  part(".hint").textContent = mine.frame > last() ? `The film is only ${seconds(clip.frames)} s long now. The note keeps its time.`
    : mine.mark ? (mine.until === null ? "" : "Drag the white handles below.")
    : pen ? "Draw on the picture." : "Click the picture, or drag a box on it.";
  part(".main").textContent = mine.id ? "Save" : "Leave note";
  settle();
}

function endWriting(drop) {
  if (drop) delete drafts[key];
  key = null;
  writing.hidden = true;
  keep();
  document.activeElement?.blur();
  showRow();
  showNotes(true);
}

// Closes a card. What was typed is kept.
function putAway() {
  if (draft()) {
    const { text, mark, id } = draft();
    endWriting(!text.trim() && !mark && !id);
  } else if (open_ !== null) {
    open_ = null;
    reading.hidden = true;
    document.activeElement?.blur();
    showRow();
    showNotes(true);
  }
}

async function send(act, card) {
  const buttons = card.querySelectorAll("button"), wrong = card.querySelector(".wrong");
  buttons.forEach((button) => { button.disabled = true; });
  try {
    const answer = await fetch("/__notes", { method: "POST", body: JSON.stringify(act) });
    if (!answer.ok) throw new Error(await answer.text());
    const said = await answer.json();
    wrong.textContent = "";
    take(said.notes);
    return said.id;
  } catch (error) {
    wrong.textContent = error instanceof TypeError ? "oc play has stopped, so this was not kept. Your text is still here." : error.message;
    settle();
    return null;
  } finally {
    buttons.forEach((button) => { button.disabled = false; });
  }
}

writing.onsubmit = async (e) => {
  e.preventDefault();
  const mine = draft(), its = key;
  if (writing.querySelector(".main").disabled) return;
  if (!mine.text.trim() && !mine.mark) return writing.querySelector("textarea").focus();
  const { text, frame, until, mark, id } = mine;
  const done = await send({ do: id ? "change" : "add", id: id ?? undefined, text, frame, until, mark }, writing);
  if (done !== null && key === its) endWriting(true);
};
writing.querySelector("textarea").oninput = (e) => {
  draft().text = e.target.value;
  keep();
  settle();
};
// Enter sends, as in any chat. While letters are being put together it does not.
for (const card of [writing, reading]) {
  card.querySelector("textarea").addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    card.requestSubmit();
  });
  card.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.isComposing) return;
    e.preventDefault();
    putAway();
  });
}
writing.querySelector(".drop").onclick = () => endWriting(true);
writing.querySelector(".end").onclick = () => {
  const mine = draft();
  mine.until = mine.until === null ? Math.min(last(), mine.frame + Math.round(clip.fps)) : null;
  keep();
  showWriting();
  showRow();
};
writing.querySelector(".clear").onclick = () => {
  draft().mark = null;
  keep();
  showWriting();
  showNotes(true);
};
writing.querySelector(".pen").onclick = () => { pen = true; showWriting(); };
writing.querySelector(".box").onclick = (e) => {
  pen = false;
  // From the keyboard: a point in the middle, to be moved with the arrows.
  if (!e.detail && !draft().mark) {
    markHere({ point: [clip.width / 2, clip.height / 2].map(Math.round) });
    keep();
    showNotes(true);
    $("#spot").focus();
  }
  showWriting();
};

// The words keep the keyboard, unless it was the keyboard that pressed the button.
writing.addEventListener("click", (e) => {
  if (e.detail && draft() && e.target.closest("button")) writing.querySelector("textarea").focus();
});

function nudge(e) {
  const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], mine = draft();
  if (!way || mine.mark.lines) return;
  e.preventDefault();
  const step = Math.max(1, Math.round(Math.min(clip.width, clip.height) / 100));
  let [x, y, w, h] = mine.mark.box ?? [...mine.mark.point, 0, 0];
  if (e.shiftKey) [w, h] = [Math.max(step, w + way[0] * step), Math.max(step, h + way[1] * step)];
  else [x, y] = [x + way[0] * step, y + way[1] * step];
  x = Math.max(0, Math.min(clip.width - w, x));
  y = Math.max(0, Math.min(clip.height - h, y));
  markHere(w && h ? { box: [x, y, w, h] } : { point: [x, y] });
  keep();
  showNotes();
}

// ---------------------------------------------------------------- the hand on the picture

const spot = (e) => {
  const { left, top, width, height } = over.getBoundingClientRect(), inside = (v, most) => Math.round(Math.max(0, Math.min(1, v)) * most);
  return [inside((e.clientX - left) / width, clip.width), inside((e.clientY - top) / height, clip.height)];
};
over.oncontextmenu = (e) => {
  e.preventDefault();
  hand = null;
  write({ point: spot(e) });
};
let hand = null;
over.onpointerdown = (e) => {
  if (e.button || e.ctrlKey || e.target.closest(".pin")) return;
  if (!draft()) return putAway();
  // The words keep the keyboard.
  e.preventDefault();
  if (!sound.paused) toggle();
  over.setPointerCapture(e.pointerId);
  hand = { at: spot(e), x: e.clientX, y: e.clientY, moved: false };
  if (pen) {
    markHere({ lines: [...(draft().frame === frame && draft().mark?.lines || []), [hand.at]] });
    showNotes();
  }
};
over.onpointermove = (e) => {
  if (!hand || !draft()) return;
  const [x, y] = spot(e), far = Math.hypot(e.clientX - hand.x, e.clientY - hand.y);
  if (!hand.moved && far < 4) return;
  hand.moved = true;
  writing.classList.add("away");
  if (pen) {
    // A point every few pixels of the screen is as fine as anyone draws.
    if (far < 3) return;
    [hand.x, hand.y] = [e.clientX, e.clientY];
    draft().mark.lines.at(-1).push([x, y]);
  } else {
    const [l, t] = [Math.min(x, hand.at[0]), Math.min(y, hand.at[1])];
    const [w, h] = [Math.abs(x - hand.at[0]), Math.abs(y - hand.at[1])];
    if (w && h) markHere({ box: [l, t, w, h] });
  }
  showNotes();
};
over.onpointerup = over.onpointercancel = () => {
  if (!hand || !draft()) return;
  if (!pen && !hand.moved) markHere({ point: hand.at });
  hand = null;
  writing.classList.remove("away");
  keep();
  showWriting();
  showRow();
  showNotes(true);
  writing.querySelector("textarea").focus();
};

// ---------------------------------------------------------------- reading

const answers = {};
function read(id) {
  const note = notes.find((note) => note.id === id);
  if (!note) return;
  if (draft()) putAway();
  if (!sound.paused) toggle();
  // At one of its frames already: stay there.
  const [from, to] = span(note);
  if (frame < from || frame > to) go(from);
  open_ = id;
  news.delete(id);
  reading.hidden = false;
  reading.querySelector("textarea").value = answers[id] ?? "";
  reading.querySelector(".wrong").textContent = "";
  reading.querySelector(".delete").textContent = "Delete";
  showReading();
  showRow();
  showNotes(true);
}

// The scenes the note was on, if they are at another time now.
function scenes(note) {
  const now = page?.__timeline?.().scenes;
  if (!now) return [];
  const run = (s) => `${s.from.toFixed(2)}–${s.to.toFixed(2)} s`;
  return (note.under?.scenes ?? []).flatMap((was) => {
    const same = now.filter((s) => s.name === was.name);
    if (same.some((s) => Math.abs(s.from - was.from) + Math.abs(s.to - was.to) < 1 / clip.fps)) return [];
    return [same.length ? `The scene “${was.name}” ran ${run(was)} then and runs ${same.map(run).join(", ")} now.` : `The scene “${was.name}” is gone.`];
  });
}

function showReading() {
  const note = notes.find((note) => note.id === open_), part = (name) => reading.querySelector(name);
  if (!note) return;
  part(".when").textContent = `${note.id} · ${when(...span(note))}`;
  part(".text").textContent = note.text;
  part(".answers").replaceChildren(...note.answers.map(({ by, text }) => make("p", { className: `said ${by}` }, make("b", { textContent: by === "agent" ? "Agent" : "You" }), text)));
  const moved = [...note.moved, ...scenes(note)];
  part(".moved").textContent = moved.length ? `${moved.join(" ")} The note stayed at its time.` : "";
  part(".done").textContent = note.state === "done" ? "Open again" : "Done";
  part(".back").disabled = part(".on").disabled = notes.length < 2;
  settle();
}

function step(by) {
  const all = notes.toSorted((a, b) => a.time - b.time || a.id - b.id), at = all.findIndex((note) => note.id === open_);
  // With none open: the next from here.
  const next = at < 0 ? Math.max(0, all.findIndex((note) => note.state !== "done" && frameOf(note) >= frame)) : (at + by + all.length) % all.length;
  if (all.length) read(all[next].id);
}

reading.onsubmit = async (e) => {
  e.preventDefault();
  const field = reading.querySelector("textarea"), id = open_, text = field.value.trim();
  if (!text || reading.querySelector(".done").disabled) return;
  if (await send({ do: "say", id, text }, reading) === null) return;
  delete answers[id];
  if (open_ === id) field.value = "";
  settle();
};
reading.querySelector("textarea").oninput = (e) => { answers[open_] = e.target.value; settle(); };
reading.querySelector(".back").onclick = () => step(-1);
reading.querySelector(".on").onclick = () => step(1);
reading.querySelector(".shut").onclick = putAway;
reading.querySelector(".done").onclick = async () => {
  const note = notes.find((note) => note.id === open_), done = note.state !== "done";
  if (await send({ do: done ? "done" : "open", id: note.id }, reading) !== null && done) putAway();
};
reading.querySelector(".edit").onclick = () => {
  const { id, text, mark, ...note } = notes.find((note) => note.id === open_), [from, to] = span(note);
  drafts[id] ??= { id, text, frame: from, until: to > from ? to : null, mark };
  pen = Boolean(mark?.lines);
  write(null, id);
};
reading.querySelector(".delete").onclick = async (e) => {
  // Asked once more, in the same place.
  if (e.target.textContent === "Delete") e.target.textContent = "Really delete?";
  else if (await send({ do: "delete", id: open_ }, reading) !== null) putAway();
};
reading.querySelector(".delete").onblur = (e) => { e.target.textContent = "Delete"; };

$("#next").onclick = () => {
  const fresh = notes.find((note) => news.has(note.id));
  if (fresh) read(fresh.id); else step(1);
};
$("#note").onclick = () => write();

// ---------------------------------------------------------------- what the file says

function take(all) {
  for (const note of all) {
    const old = notes.find((n) => n.id === note.id), heard = (n) => n?.answers.filter(({ by }) => by === "agent").length ?? 0;
    const told = known && old ? heard(note) > heard(old) : note.state === "answered";
    const done = known && old && old.state !== "done" && note.state === "done";
    // What is open is being read, and what was closed there is no news.
    if (open_ !== note.id && (told || done)) news.add(note.id);
  }
  known = true;
  notes = all;
  trouble = "";
  for (const id of news) if (!notes.some((note) => note.id === id)) news.delete(id);
  if (open_ !== null && !notes.some((note) => note.id === open_)) putAway();
  if (key !== null && key !== "new" && !notes.some((note) => note.id === draft().id)) {
    // It was deleted meanwhile, but not what is being typed.
    drafts.new ??= { ...draft(), id: null };
    delete drafts[key];
    key = "new";
    keep();
  }
  if (open_ !== null) showReading();
  showRow();
  showNotes();
}

async function readNotes() {
  const said = await fetch("/__notes").then((r) => r.json(), () => null);
  if (said?.notes) take(said.notes);
  else if (said) { trouble = said.error; showRow(); }
}

new ResizeObserver(() => { showRow(); settle(); }).observe(row);
if (draft()) write(); else key = null;
