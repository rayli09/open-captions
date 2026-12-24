// Finds the text a page shows, for `check`. Loaded only by that tool.
(() => {
  const SKIP = "script, style, title, template, noscript";
  const flows = (el) => /^(inline|contents|ruby)/.test(getComputedStyle(el).display);
  const ids = new Map();
  // Words split into letters say so with an aria-label, as they do for readers.
  function home(el) {
    const whole = el.closest("[aria-label]");
    if (whole) return whole;
    while (flows(el) && el !== document.body) el = el.parentElement;
    return el;
  }

  const sheet = document.createElement("style");
  sheet.textContent = `
    * { transition: none !important; }
    html[data-oc-mode] [data-oc-ink] {
      text-shadow: none !important; box-shadow: none !important; text-decoration-color: transparent !important; }
    html[data-oc-mode="without"] [data-oc-ink~="on"] {
      color: transparent !important; -webkit-text-fill-color: transparent !important;
      -webkit-text-stroke-color: transparent !important; }
    html[data-oc-mode="without"] svg [data-oc-ink~="on"] { fill: transparent !important; stroke: transparent !important; }
    html[data-oc-mode="without"] [data-oc-ink~="clip"] { background: none !important; }
    html[data-oc-mode="alone"], html[data-oc-mode="alone"] body { background: none !important; }
    html[data-oc-mode="alone"] * { visibility: hidden !important; }
    html[data-oc-mode="alone"] [data-oc-ink~="on"] {
      visibility: visible !important; border-color: transparent !important; }
    html[data-oc-mode="alone"] [data-oc-ink~="on"]:not([data-oc-ink~="clip"]) { background: none !important; }`;
  document.head.append(sheet);

  // From here on nothing is drawn on a canvas: only what the page says counts. Canvases that
  // are not on the page may be there to be read, and are drawn on.
  window.__blind = () => {
    const off = (type, names, here = () => true) => {
      for (const name of names) {
        const real = type.prototype[name];
        if (real) type.prototype[name] = function (...args) { if (!here(this)) return real.apply(this, args); };
      }
    };
    for (const type of [WebGLRenderingContext, WebGL2RenderingContext]) {
      off(type, ["clear", "drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced",
        "drawRangeElements", "blitFramebuffer"]);
      // Pages look for black, to see that the graphics card did its work.
      type.prototype.readPixels = (...args) => {
        const pixels = args.find((arg) => ArrayBuffer.isView(arg));
        pixels?.fill?.(pixels instanceof Float32Array ? 1 : 255);
      };
    }
    off(CanvasRenderingContext2D, ["fill", "stroke", "fillRect", "strokeRect", "fillText", "strokeText", "drawImage",
      "putImageData"], ({ canvas }) => canvas.isConnected);
    const read = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = function (...args) {
      const image = read.apply(this, args);
      if (this.canvas.isConnected) image.data.fill(255);
      return image;
    };
  };

  // The part of a box that scrolling and hiding ancestors let through.
  function seen(rect, el) {
    let [l, t, r, b] = [rect.left, rect.top, rect.right, rect.bottom];
    for (let up = el; up && up !== document.body; up = up.parentElement) {
      if (getComputedStyle(up).overflow === "visible") continue;
      const box = up.getBoundingClientRect();
      [l, t, r, b] = [Math.max(l, box.left), Math.max(t, box.top), Math.min(r, box.right), Math.min(b, box.bottom)];
    }
    return r - l > 0.5 && b - t > 0.5;
  }

  // Words set apart by layout alone, with no space between them in the page.
  function apart(last, rect, el) {
    return !el.closest("[aria-label]")
      && (rect.left - last.right > 0.18 * parseFloat(getComputedStyle(el).fontSize) || rect.top > last.top + last.height / 2);
  }

  // Every block of text on screen now: its words, box and elements.
  let blocks = new Map();
  window.__blocks = () => {
    blocks = new Map();
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      const parent = node.parentElement;
      if (!parent || parent.closest(SKIP)) continue;
      const owner = home(parent);
      const blank = !node.data.trim();
      if (blank) {
        if (blocks.has(owner)) blocks.get(owner).text += " ";
        continue;
      }
      if (!parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter((r) => seen(r, parent));
      if (!rects.length) continue;
      if (!blocks.has(owner)) blocks.set(owner, { text: "", box: null, size: 0, last: null, ink: new Set() });
      const block = blocks.get(owner);
      if (block.last && apart(block.last, rects[0], parent)) block.text += " ";
      block.last = rects.at(-1);
      block.text += node.data;
      block.ink.add(parent);
      for (const r of rects) {
        const b = (block.box ??= [r.left, r.top, r.right, r.bottom]);
        b[0] = Math.min(b[0], r.left); b[1] = Math.min(b[1], r.top);
        b[2] = Math.max(b[2], r.right); b[3] = Math.max(b[3], r.bottom);
        // A line is some 1.2 times as high as its type, however the page has scaled it.
        block.size = Math.max(block.size, Math.min(r.height, r.width * 2) / 1.2);
      }
    }
    return [...blocks].map(([owner, { text, box, size }]) => {
      if (!ids.has(owner)) ids.set(owner, ids.size);
      return { id: ids.get(owner), text: text.replace(/\s+/g, " ").trim(), box, size };
    });
  };

  // "without" paints the page minus one block's letters, or all with id null;
  // "alone" only them.
  window.__only = (id, mode) => {
    for (const el of document.querySelectorAll("[data-oc-ink]")) el.removeAttribute("data-oc-ink");
    document.documentElement.toggleAttribute("data-oc-mode", false);
    if (!mode) return;
    for (const [owner, { ink }] of blocks) {
      if (id !== null && ids.get(owner) !== id) continue;
      for (const el of ink) {
        el.setAttribute("data-oc-ink", "on");
        // Letters may be painted by a background higher up, cut to their shape.
        for (let up = el; up; up = up.parentElement) {
          if (getComputedStyle(up).webkitBackgroundClip === "text") up.setAttribute("data-oc-ink", "on clip");
        }
      }
    }
    document.documentElement.setAttribute("data-oc-mode", mode);
  };

  // One element for each different font a block asks for.
  let asked = [];
  window.__fonts = (id) => {
    const found = new Map();
    for (const [owner, { ink }] of blocks) {
      if (ids.get(owner) !== id) continue;
      for (const el of ink) found.set(getComputedStyle(el).fontFamily, el);
    }
    asked = [...found.values()];
    return [...found.keys()];
  };
  window.__asked = (n) => asked[n];
})();
