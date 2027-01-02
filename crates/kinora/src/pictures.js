// Pictures from files: <img>, Image, ImageBitmap. src/skia.rs reads and keeps them; here a picture is its number and its size.
(() => {
  const window = globalThis, inside = window.__inside, { missing, wrongly } = inside, { Event } = window;
  const named = new Map();   // a file's picture, by its address
  let last = 1 << 21;
  // { id, width, height, opaque }, or null for what cannot be read. from: an address or bytes.
  function read(from) {
    if (typeof from === "string" && named.has(from)) return named.get(from);
    if (typeof from === "string" && /(\.svg|svg\+xml[^#]*)#/i.test(from)) missing("SVG", "a view of a file"); const plate = typeof from === "string" && /(?:^|\/)layers\/plate\/(\d+)\.png$/.exec(from); if (plate) { const { width, height } = window.stage.footage; return { plate: +plate[1], width, height, opaque: true }; }
    let given = from; if (typeof from === "string") { const p = inside.place_of_file(from); given = typeof p === "string" ? p : p.$bytes; if (p.type === "image/svg+xml" || typeof p === "string" && /\.svg$/i.test(p) || typeof given !== "string" && /^\s*<(\?xml|svg)/.test(new TextDecoder().decode(given.subarray(0, 200)))) return drawn(from, given); }
    const size = native.picture(++last, given); if (size?.[0] < 0) missing("HTML", "a picture that was taken turned"); const made = size ? { id: last, width: size[0], height: size[1], opaque: !!size[2] } : null;
    if (typeof from === "string" && !/^\/?layers\//.test(from.replace(/^https?:\/\/[^/]*/, ""))) named.set(from, made); return made;
  }
  // An SVG file is a document of its own.
  function drawn(name, given) { const bytes = typeof given === "string" ? inside.file(name) : given; if (!bytes) return null; const p = inside.svg_picture(new TextDecoder().decode(bytes)); named.set(name, p); return p; }
  inside.read_picture = read;
  class HTMLImageElement extends inside.HTMLElement {
    constructor(w, h) { super("img"); if (typeof w === "number") this.width = w; if (typeof h === "number") this.height = h; }
    get src() { const s = this.getAttribute("src"); return s === null ? "" : new URL(s, location.href).href; } set src(v) { this.setAttribute("src", v); }
    get alt() { return this.getAttribute("alt") ?? ""; } set alt(v) { this.setAttribute("alt", v); } get currentSrc() { return this.src; }
    get width() { const b = inside.shown_box?.(this); return b ? Math.round(b.w - b.ex) : +(this.getAttribute("width") ?? this.naturalWidth); } set width(v) { this.setAttribute("width", v); }
    get height() { const b = inside.shown_box?.(this); return b ? Math.round(b.h - b.ey) : +(this.getAttribute("height") ?? this.naturalHeight); } set height(v) { this.setAttribute("height", v); }
    get naturalWidth() { return this.$picture?.width ?? 0; } get naturalHeight() { return this.$picture?.height ?? 0; } get complete() { return !this.$waits; }
    $attribute(k, v) {
      if (k === "srcset" && v) missing("HTML", "srcset"); if (k !== "src") return; const turn = this.$waits = {}; this.$bad = false; let p = null; this.$picture = null; if (v === null || v === "") { this.$waits = null; return; }
      p = read(v); this.$picture = p; this.$bad = !p; if (!p) console.error(`cannot load ${v}`); if (this.isConnected) inside.on_change?.("size", this);
      Promise.resolve().then(() => { if (this.$waits !== turn) return; this.$waits = null; this.dispatchEvent(new Event(p ? "load" : "error")); });
    }
    async decode() { if (!this.$picture) throw wrongly("EncodingError", "The source image cannot be decoded."); }
  }
  for (const k of ["crossOrigin", "decoding", "loading", "fetchPriority", "referrerPolicy"]) Object.defineProperty(HTMLImageElement.prototype, k, { get() { return this.getAttribute(k.toLowerCase()) ?? (k === "decoding" ? "auto" : ""); }, set(v) { this.setAttribute(k.toLowerCase(), v); } });
  window.HTMLImageElement = HTMLImageElement; window.Image = HTMLImageElement; inside.kind("img", HTMLImageElement);
  class ImageBitmap { constructor(p) { this.$picture = p; } get width() { return this.$picture?.width ?? 0; } get height() { return this.$picture?.height ?? 0; } close() { this.$picture = null; } }
  window.ImageBitmap = ImageBitmap;
  window.createImageBitmap = async (from, ...rest) => {
    const how = typeof rest.at(-1) === "object" ? rest.pop() : {}, [x, y, w, h] = rest; for (const k in how) if (!["default", "none", "from-image", undefined].includes(how[k]) && !(k === "premultiplyAlpha" && how[k] === "premultiply")) missing("createImageBitmap", `${k}: ${how[k]}`);
    let p; if (from instanceof Blob) { p = read(from.$bytes); if (!p) throw wrongly("InvalidStateError", "The source image could not be decoded."); if (w === undefined) return Object.assign(new ImageBitmap(p), { $plain: how.premultiplyAlpha === "none" }); from = new ImageBitmap(p); }
    if (w === undefined && from.$picture?.id !== undefined) return Object.assign(new ImageBitmap(from.$picture), { $plain: how.premultiplyAlpha === "none" });
    // Of anything else, a copy as it is now.
    const W = Math.abs(w ?? from.naturalWidth ?? from.width), H = Math.abs(h ?? from.naturalHeight ?? from.height), c = inside.plain_canvas(W, H), g = c.getContext("2d"); if (from instanceof ImageData) g.putImageData(from, -(x ?? 0), -(y ?? 0)); else g.drawImage(from, -(x ?? 0), -(y ?? 0)); const b = new ImageBitmap({ canvas: c, width: W, height: H }); return b;
  };
  // Where the picture of anything that can be drawn is, for skia.rs: { id, how, high, width, height }. null: there is nothing in it.
  inside.source = (from, reader) => {
    if (from?.localName === "canvas") { const c = from.__context; if (!c) return null; c.give(reader); return { id: c.id, how: c.how, high: c.high, width: from.width, height: from.height }; }
    if (from instanceof HTMLImageElement || from instanceof ImageBitmap) { const p = from.$picture; if (!p) { if (from.$bad) throw wrongly("InvalidStateError", "The image is broken."); return null; } if (p.canvas) return inside.source(p.canvas, reader); if (p.drawing) return { drawing: p, width: p.width, height: p.height }; if (p.plate !== undefined) return { id: native.plate(p.plate), how: 2, frame: p.plate % 65535 + 1, high: p.height, width: p.width, height: p.height, element: from instanceof HTMLImageElement }; return { id: p.id, how: 8, high: p.height, width: p.width, height: p.height, smooth: 2, element: from instanceof HTMLImageElement }; }
    if (from?.localName === "image") return inside.source(from.$image, reader);
    throw new TypeError("The provided value is not of type '(CSSImageValue or HTMLCanvasElement or HTMLImageElement or HTMLVideoElement or ImageBitmap or OffscreenCanvas or SVGImageElement or VideoFrame)'.");
  };
  inside.image_of = (n) => inside.source(n, inside);
})();
