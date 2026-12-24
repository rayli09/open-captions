// What the page has at a note's mark. Loaded after check.js, which finds the words.
({ spots, bounds, from, to }) => {
  // Nobody points to the pixel.
  const { innerWidth: w, innerHeight: h } = window, near = Math.min(w, h) / 60, MOST = 5;
  const area = (r) => [r.left, r.top, r.width, r.height].map(Math.round);
  // Short, and enough to find it again in the page.
  const name = (el) => {
    const own = el.localName + (el.id ? `#${el.id}` : [...el.classList].slice(0, 3).map((c) => `.${c}`).join(""));
    if (own !== el.localName || el.parentElement === document.body || !el.parentElement) return own;
    return `${name(el.parentElement)} > ${own}:nth-child(${[...el.parentElement.children].indexOf(el) + 1})`;
  };

  const [l, t, r, b] = bounds ? [bounds[0] - near, bounds[1] - near, bounds[2] + near, bounds[3] + near] : [0, 0, w, h];
  const text = __blocks().filter(({ text, box }) => text && box && box[0] <= r && box[2] >= l && box[1] <= b && box[3] >= t);

  // Words often let the mouse through, and count all the same.
  const all = new CSSStyleSheet(), found = new Set();
  all.replaceSync("* { pointer-events: auto !important; }");
  document.adoptedStyleSheets.push(all);
  // What is right there first, then what is around it.
  const around = bounds ? [l, (l + r) / 2, r].flatMap((x) => [t, (t + b) / 2, b].map((y) => [x, y])) : [];
  for (const [x, y] of [...spots, ...around]) {
    for (const el of document.elementsFromPoint(Math.max(0, Math.min(w - 1, x)), Math.max(0, Math.min(h - 1, y)))) {
      const seen = el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      if (seen && el !== document.body && el !== document.documentElement) found.add(el);
    }
  }
  document.adoptedStyleSheets.pop();
  // A layer over the whole page says little, unless there is nothing else.
  const whole = (el) => { const { width, height } = el.getBoundingClientRect(); return width >= w && height >= h; };
  const elements = [...found].sort((a, b) => whole(a) - whole(b)).map((el) => ({ is: name(el), area: area(el.getBoundingClientRect()) }))
    .filter((el, n, all) => all.findIndex((other) => other.is === el.is && `${other.area}` === `${el.area}`) === n).slice(0, MOST);

  return {
    text: [...new Set(text.map(({ text }) => text))],
    elements,
    drawn: [...new Set(__said().map(({ text }) => text.trim()).filter(Boolean))],
    scenes: __timeline().scenes.filter((s) => s.from <= to && s.to > from).map(({ name, from, to }) => ({ name, from, to })),
  };
}
