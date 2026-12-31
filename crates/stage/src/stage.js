// The stage's side of the page. Loaded before anything the page brings.
(() => {
  if (location.pathname === "/__film") return;
  // kinora says no scale: it draws everything whole.
  const clip = { scale: 1, ...__CLIP__ };
  const AHEAD = 8;
  const callbacks = [];
  const animations = new Set();
  const images = {};
  const nativeFrame = window.requestAnimationFrame.bind(window);
  let time = 0;
  let queue = [];
  let shown = -1;
  // `lean`: frames come without their layers, which are slow to read. `bare`: this one
  // did. `asked`: the page wants them.
  let lean = false, bare = false, asked = false;
  let said = [];
  let muted = null;
  let layers = clip.layers;
  let score = null;

  // The clock is the stage's: code that reads it, or loops on it, draws the
  // same picture for the same moment.
  window.requestAnimationFrame = (fn) => queue.push(fn);
  window.cancelAnimationFrame = (id) => { queue[id - 1] = null; };
  const watch = performance.now?.bind(performance) ?? (() => 0);
  performance.now = () => time * 1000;
  Date.now = () => time * 1000;
  let seed = 1;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const load = (src) => new Promise((done, fail) => {
    const image = new Image();
    image.onload = () => image.decode().then(() => done(image), fail);
    image.onerror = () => fail(new Error(`cannot load ${src}`));
    image.src = src;
  });

  // The same, quickly: Chrome makes bitmaps side by side, and images one by one. A
  // canvas goes wherever an image does.
  const loadLive = async (src) => {
    const answer = await fetch(src);
    if (!answer.ok) throw new Error(`cannot load ${src}`);
    const bitmap = await createImageBitmap(await answer.blob());
    const canvas = document.createElement("canvas");
    canvas.width = canvas.naturalWidth = bitmap.width;
    canvas.height = canvas.naturalHeight = bitmap.height;
    canvas.getContext("2d").drawImage(bitmap, 0, 0);
    bitmap.close();
    return canvas;
  };

  const frameAt = (at) => Math.min(clip.frames - 1, Math.max(0, Math.floor(at * clip.fps + 1e-6)));
  const file = (name, frame) => `/layers/${name}/${String(frame).padStart(5, "0")}.png`;
  const stills = new Map();
  // Pictures of whole frames, asked for once: live, a few come before they are due.
  const soon = new Map();
  const pictures = (frame, load) => {
    if (!soon.has(frame)) {
      const all = Promise.all(layers.map((name) => load(file(name, frame))));
      all.catch(() => {});
      soon.set(frame, all);
    }
    return soon.get(frame);
  };

  // Numbers in long arrays go as they are, the rest as text: its length, the text, the arrays.
  function pack(what) {
    const arrays = [], even = (n) => Math.ceil(n / 8) * 8;
    let length = 0;
    const text = JSON.stringify([what], (key, value) => {
      if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
        const at = length;
        arrays.push(new Uint8Array(value.buffer, value.byteOffset, value.byteLength), new Uint8Array(even(value.byteLength) - value.byteLength));
        length += even(value.byteLength);
        return { __array: [value.constructor.name, at, value.length] };
      }
      const plain = typeof value === "object" ? value === null || Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype
        : typeof value === "number" ? Number.isFinite(value) : typeof value === "string" || typeof value === "boolean";
      if (!plain) throw new Error(`stage.once: ${key ? `"${key}"` : "this"} is ${value?.constructor?.name ?? typeof value} ${typeof value === "object" ? "" : String(value).slice(0, 40)}, and only numbers, text, lists, plain objects and typed arrays can be handed on`);
      return value;
    });
    const words = new TextEncoder().encode(text), head = new Uint8Array(8 + even(words.length));
    new DataView(head.buffer).setUint32(0, words.length);
    head.set(words, 8);
    return new Blob([head, ...arrays]);
  }

  function unpack(buffer) {
    const words = new DataView(buffer).getUint32(0), start = 8 + Math.ceil(words / 8) * 8;
    const text = new TextDecoder().decode(new Uint8Array(buffer, 8, words));
    return JSON.parse(text, (key, value) => {
      if (!value?.__array) return value;
      const [kind, at, length] = value.__array;
      return new window[kind](buffer, start + at, length);
    })[0];
  }

  const shared = new Map();
  async function once(name, make) {
    const at = `/__once/${encodeURIComponent(name)}`, give = (body) => fetch(at, { method: "POST", body }).catch((e) => { throw new Error(`stage.once: "${name}" cannot be handed on, is it more than 1 GB? ${e.message}`); });
    let answer, told;
    do {
      answer = await fetch(at).catch(() => null);
      told = answer?.ok ? answer.headers.get("content-type") : "";
    } while (told === "stage/wait");
    if (told === "stage/made") return unpack(await answer.arrayBuffer());
    // Where nobody shares, everyone makes their own.
    if (told !== "stage/make") return make();
    try {
      const made = await make();
      await give(pack(made));
      return made;
    } catch (e) {
      await give("").catch(() => {});
      throw e;
    }
  }

  window.stage = {
    ...clip,
    get time() { return time; },
    get frame() { return shown; },
    // Calls fn(time) at every moment drawn. It may return a promise.
    draw(fn) { callbacks.push(fn); },
    // When these words are said, on a whole frame: the first time from `after` on.
    cue(text, after = 0) { return cue(text, after); },
    // A stretch of time with a clock of its own: fn(t, p) gets the seconds since it
    // began and how far through it is, 0 to 1, and runs only while it plays. It gives
    // the scene, whose own .scene() counts from there and ends with it at the latest.
    scene(name, from, to, fn) { return scene(name, from, to, fn); },
    // The value at t between [time, value, easing], ... with any CSS easing, or a
    // function, for the way to that value.
    keys(t, list) { return keys(t, list); },
    // The sound of the video, made here: fn(audio, voice) connects what is to be heard to
    // audio.destination, an OfflineAudioContext as long as the stage. `voice` is the
    // clip's own sound, and only heard when it is connected too.
    score(fn) {
      if (score) throw new Error("this page has a score already: a second one would replace it");
      score = fn;
    },
    // This frame's picture of a layer, for drawImage or a texture.
    image(name) {
      if (name === "plate" && under()) throw new Error("this page reads the footage: take data-under off its canvas");
      if (bare) { asked = true; throw new Error("the layers are not loaded"); }
      return images[name];
    },
    // A promise of a layer's picture at another time, to hold or repeat it.
    still(name, at) {
      const frame = frameAt(at), key = `${name}/${frame}`;
      if (!stills.has(key)) {
        if (stills.size > 24) stills.delete(stills.keys().next().value);
        stills.set(key, load(file(name, frame)));
      }
      return stills.get(key);
    },
    // What every Chrome of a render needs: one makes it, and the others get it.
    once(name, make) {
      if (!shared.has(name)) shared.set(name, once(name, make));
      return shared.get(name);
    },
    // These words are on a canvas now. If draw() puts them there, `check` can leave
    // it out to see what they change; it gives what draw() returns.
    says(text, draw) {
      if (text == null) throw new Error(`stage.says: the words are ${text}`);
      // A line that is yet to be typed.
      if (!String(text).trim()) return draw?.();
      const here = muted === "all" || muted?.includes(said.length);
      said.push({ text: String(text), drawn: Boolean(draw) });
      if (draw && !here) return draw();
    },
    // A fragment shader over a whole canvas: call what it returns with the uniforms.
    shader(canvas, code) { return shader(canvas, code); },
    // The same for light that is worked out by chance: few rays, and the speckles cleaned away.
    rays(canvas, code, how) { return rays(canvas, code, how); },
    // How high the voice is at a time, in Hz, or 0 where there is none. Needs `hear`.
    pitch(at = time) {
      const { step, pitch } = heard();
      return pitch[Math.min(pitch.length - 1, Math.max(0, Math.round(at / step)))];
    },
    // How loud the clip is at a time, 0 to 1. Needs `hear`.
    loud(at = time) {
      const { step, loud } = heard(), n = Math.min(loud.length - 1, Math.max(0, at / step));
      const a = loud[Math.floor(n)], b = loud[Math.ceil(n)];
      return a + (b - a) * (n % 1);
    },
    // Where something drawn over the background at time `from` is now, as the
    // six numbers of CSS matrix(), or over a thing followed under a name.
    // Needs `track`; within one shot.
    ride(from, on) { return ride(from, on); },
  };

  const onFrame = (at) => Math.round(at * clip.fps) / clip.fps;
  const plain = (text) => String(text).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").split(/\s+/).filter(Boolean);
  const cues = [], scenes = [];

  function cue(text, after) {
    // Read now: a page may put a word right that was misheard, or its time.
    const spoken = clip.words.flatMap(({ text, start }) => plain(text).map((word) => ({ word, at: onFrame(start) })));
    const words = plain(text);
    const n = spoken.findIndex(({ at }, i) => at >= after - 1e-6 && words.every((word, k) => spoken[i + k]?.word === word));
    if (n < 0 || !words.length) throw new Error(`nobody says "${text}"${after ? ` from ${after.toFixed(2)} s on` : ""}`);
    const { at } = spoken[n];
    if (!cues.some((c) => c.text === text && c.at === at)) cues.push({ text, at });
    return at;
  }

  function scene(name, from, to = Infinity, fn, whole = { from: 0, to: clip.duration }) {
    if (shown >= 0) throw new Error(`scene "${name}" comes too late: make scenes once, before anything is drawn`);
    const start = onFrame(whole.from + from), end = Math.min(whole.to, onFrame(whole.from + to));
    if (!(end > start)) throw new Error(`scene "${name}" has no length: it goes from ${start.toFixed(2)} to ${end.toFixed(2)} s`);
    const own = { name, from: start, to: end };
    own.scene = (name, from, to, fn) => scene(name, from, to, fn, own);
    scenes.push(own);
    if (fn) callbacks.push((t) => { if (plays(own)) return fn(t - start, (t - start) / (end - start)); });
    return own;
  }

  const plays = ({ from, to }) => time >= from && time < to;

  // <div data-scene="title"> shows only while a scene of that name plays, and its CSS
  // animations and var(--time) count from the scene's start.
  const hidden = new CSSStyleSheet();
  hidden.replaceSync("[data-scene][data-off] { opacity: 0 !important; } [data-hf-clip-hidden] { visibility: hidden !important; }");
  function clock(el) {
    const name = el.dataset.scene, all = scenes.filter((s) => s.name === name);
    if (!all.length) throw new Error(`no scene "${name}": this page has ${scenes.map((s) => s.name).join(", ") || "none"}`);
    const on = all.findLast(plays);
    return { on, from: (on ?? all.findLast((s) => s.from <= time) ?? all[0]).from };
  }
  function set() {
    if (!document.adoptedStyleSheets.includes(hidden)) document.adoptedStyleSheets.push(hidden);
    for (const el of document.querySelectorAll("[data-scene]")) {
      const { on, from } = clock(el);
      el.toggleAttribute("data-off", !on);
      el.style.setProperty("--time", time - from);
    }
  }

  // HyperFrames-style clips: [data-start] shows from data-start for data-duration
  // seconds (or until data-end). A clip outside its window is hidden without
  // changing its layout, so data-start and data-duration work on any element.
  function hfClips() {
    if (!document.adoptedStyleSheets.includes(hidden)) document.adoptedStyleSheets.push(hidden);
    for (const el of document.querySelectorAll("[data-start]")) {
      const start = Number(el.getAttribute("data-start"));
      if (!Number.isFinite(start)) continue;
      const end = el.hasAttribute("data-end")
        ? Number(el.getAttribute("data-end"))
        : el.hasAttribute("data-duration")
          ? start + Number(el.getAttribute("data-duration"))
          : Infinity;
      el.toggleAttribute("data-hf-clip-hidden", !(time >= start && time < end));
    }
  }

  // HyperFrames-style seekable runtimes. Pages may bring their own GSAP,
  // lottie-web, anime.js or Three.js locally and register them the HyperFrames way.
  window.__hf = window.__hf || {};
  const unique = (items) => [...new Set(items)];
  let hfBuilt = false;
  async function hfBuild() {
    if (hfBuilt) return;
    const ready = window.__hf?.buildReady;
    if (ready && typeof ready === "object") {
      const waits = Object.values(ready).filter((p) => p && typeof p.then === "function");
      if (waits.length) await Promise.all(waits);
    }
    hfBuilt = true;
  }

  function lottieList() {
    const out = window.__hfLottie ?? (window.__hfLottie = []);
    try {
      const found = window.lottie?.getRegisteredAnimations?.();
      if (Array.isArray(found)) for (const anim of found) if (!out.includes(anim)) out.push(anim);
    } catch {}
    return out;
  }

  function seekLottie(anim, to) {
    const t = Math.max(0, to);
    try {
      if (typeof anim.goToAndStop === "function") {
        const frames = Number(anim.totalFrames) || 0;
        const fps = Number(anim.frameRate) || 30;
        const frame = t * fps;
        const loop = anim.loop === true;
        if (frames > 0 && loop) anim.goToAndStop(((frame % frames) + frames) % frames, true);
        else if (frames > 0 && frame >= frames) anim.goToAndStop(frames - 1, true);
        else anim.goToAndStop(t * 1000, false);
      } else if (typeof anim.setFrame === "function") {
        const frames = Number(anim.totalFrames) || 0;
        const duration = Number(anim.duration) || 0;
        if (frames > 0 && duration > 0) {
          const frame = (t * frames) / duration;
          const loop = anim.loop === true;
          anim.setFrame(Math.min(loop ? ((frame % frames) + frames) % frames : frame, frames - 1));
        }
      } else if (typeof anim.setCurrentRawFrameValue === "function") {
        const frames = Number(anim.totalFrames) || 0;
        const fps = Number(anim.frameRate) || 30;
        if (frames > 0) {
          const frame = t * fps;
          const loop = anim.loop === true;
          anim.setCurrentRawFrameValue(Math.min(loop ? frame % frames : frame, frames - 1));
        }
      } else if (typeof anim.seek === "function") {
        const duration = Number(anim.duration) || 0;
        if (duration > 0) {
          const loop = anim.loop === true;
          anim.seek(Math.min(100, ((loop ? t % duration : t) / duration) * 100));
        }
      }
      anim.pause?.();
    } catch {}
  }

  async function hfSeek(to) {
    await hfBuild();
    for (const timeline of unique(Object.values(window.__timelines ?? {}))) {
      if (!timeline || typeof timeline !== "object") continue;
      timeline.pause?.();
      const end = typeof timeline.totalDuration === "function" ? Number(timeline.totalDuration()) : NaN;
      const at = Number.isFinite(end) && end > 0 ? Math.min(to, end) : to;
      if (typeof timeline.totalTime === "function") timeline.totalTime(at, false);
      else if (typeof timeline.seek === "function") timeline.seek(at, false);
      else if (typeof timeline.time === "function") timeline.time(at, false);
    }
    for (const anim of window.__hfAnime ?? []) {
      try {
        anim.pause?.();
        anim.seek?.(Math.max(0, to) * 1000);
      } catch {}
    }
    for (const anim of lottieList()) seekLottie(anim, to);
    window.__hfThreeTime = to;
    window.__hfTypegpuTime = to;
    const waits = [];
    let accepting = true;
    try {
      window.dispatchEvent(new CustomEvent("hf-seek", {
        detail: {
          time: to,
          waitUntil(promise) {
            if (!accepting) throw new Error("hf-seek waitUntil() must be called synchronously from the event listener");
            waits.push(promise);
          },
        },
      }));
    } finally {
      accepting = false;
    }
    if (waits.length) await Promise.all(waits);
  }

  // The browser's own easing, read off an animation of nothing.
  const eases = new Map();
  function ease(how, x) {
    if (typeof how === "function") return how(x);
    if (!eases.has(how)) eases.set(how, new Animation(new KeyframeEffect(null, null, { duration: 1000, fill: "both", easing: how })));
    const animation = eases.get(how);
    animation.currentTime = x * 1000;
    return animation.effect.getComputedTiming().progress;
  }

  function mix(a, b, x) {
    if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], x));
    if (typeof a === "number") return a + (b - a) * x;
    if (typeof a === "object") return Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], x)]));
    return `color-mix(in oklab, ${a}, ${b} ${Math.min(1, Math.max(0, x)) * 100}%)`;
  }

  function keys(t, list) {
    const next = list.findIndex(([at]) => at > t);
    // Always a value of its own: a page may go on to change it.
    const own = (value) => typeof value === "object" ? structuredClone(value) : value;
    if (next === 0) return own(list[0][1]);
    if (next < 0) return own(list.at(-1)[1]);
    const [from, a] = list[next - 1], [to, b, how = "ease-in-out"] = list[next];
    return mix(a, b, ease(how, (t - from) / (to - from)));
  }

  function heard() {
    if (!clip.sound) throw new Error("nothing heard yet: run `hear` on this stage first");
    return clip.sound;
  }

  function ride(from, on = "background") {
    const track = clip.tracks[on];
    if (!track) throw new Error(`nothing to ride: run \`track\`${on === "background" ? "" : ` with --name ${on}`} on this stage first`);
    const at = frameAt(from);
    const shot = (frame) => track.shots.findLast((start) => start <= frame);
    if (shot(at) !== shot(shown)) return [1, 0, 0, 1, 0, 0];
    const m = new DOMMatrix(track.frames[shown]).multiply(new DOMMatrix(track.frames[at]).inverse());
    return [m.a, m.b, m.c, m.d, m.e, m.f];
  }

  // In a draft our canvases have fewer points, but the page goes on as if they were whole: it
  // reads the size it gave them, and what it draws from them comes out as large as ever.
  // Only what is a picture shrinks, on the page or as large as the film: other canvases hold
  // stuff that the page may read point by point.
  const small = new Map();
  function shrink(canvas) {
    if (clip.scale === 1 || small.has(canvas)) return;
    if (!canvas.isConnected && (canvas.width !== clip.width || canvas.height !== clip.height)) return;
    const full = { width: canvas.width, height: canvas.height };
    small.set(canvas, full);
    for (const side of ["width", "height"]) {
      const { set } = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(canvas), side);
      const change = (size) => { full[side] = size; set.call(canvas, Math.ceil(size * clip.scale)); };
      change(full[side]);
      Object.defineProperty(canvas, side, { get: () => full[side], set: change });
    }
    if (canvas.style) {
      const style = document.createElement("style"), n = canvas.dataset.whole = small.size;
      style.textContent = `:where(canvas[data-whole="${n}"]) { width: ${full.width}px }`;
      document.head.prepend(style);
    }
  }
  if (clip.scale !== 1) for (const { prototype } of [CanvasRenderingContext2D, OffscreenCanvasRenderingContext2D]) {
    const { drawImage } = prototype;
    prototype.drawImage = function (from, ...places) {
      const full = small.get(from);
      if (full && places.length === 2) places.push(full.width, full.height);
      if (full && places.length === 8) places.splice(0, 4, ...places.slice(0, 4).map((n) => n * clip.scale));
      return drawImage.call(this, from, ...places);
    };
  }

  function card(canvas) {
    shrink(canvas);
    // One triangle over everything has no edges to smooth, and that would take four times the memory.
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
    if (!gl) throw new Error("no WebGL 2 here: does this canvas already have another context?");
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (small.has(canvas) && !Object.hasOwn(gl, "readPixels")) gl.readPixels = (x, y, ...rest) => {
      const at = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) ? 1 : clip.scale;
      return Object.getPrototypeOf(gl).readPixels.call(gl, Math.floor(x * at), Math.floor(y * at), ...rest);
    };
    return gl;
  }

  // A fragment shader that `writes` these colours; `head` is ours, `code` the page's, `tail`
  // ours again. Its pictures lie from `units` on. Returns a function that draws it.
  function program(gl, { writes, head = "", code, tail = "", units = 0, draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3) }) {
    const program = gl.createProgram();
    const add = (kind, text) => {
      const part = gl.createShader(kind);
      gl.shaderSource(part, text);
      gl.compileShader(part);
      if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) {
        const wrong = gl.getShaderInfoLog(part), [, line] = wrong.match(/^ERROR: 0:(\d+)/) ?? [], own = code.split("\n")[line - 1];
        throw new Error(`shader: ${wrong}${own ? `line ${line}: ${own.trim()}` : ""}`);
      }
      gl.attachShader(program, part);
    };
    add(gl.VERTEX_SHADER, `#version 300 es
      out vec2 at;
      void main() {
        vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0);
        at = vec2(p.x, 1. - p.y);
        gl_Position = vec4(p * 2. - 1., 0, 1);
      }`);
    add(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; precision highp int;
      in vec2 at; ${writes.map((name, n) => `layout(location = ${n}) out vec4 ${name};`).join(" ")}
      ${head}
#line 1
${code}
${tail}`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`shader: ${gl.getProgramInfoLog(program)}`);
    gl.useProgram(program);

    const vector = { [gl.FLOAT]: "1f", [gl.FLOAT_VEC2]: "2f", [gl.FLOAT_VEC3]: "3f", [gl.FLOAT_VEC4]: "4f",
      [gl.INT]: "1i", [gl.INT_VEC2]: "2i", [gl.INT_VEC3]: "3i", [gl.INT_VEC4]: "4i", [gl.BOOL]: "1i" };
    const square = { [gl.FLOAT_MAT2]: 2, [gl.FLOAT_MAT3]: 3, [gl.FLOAT_MAT4]: 4 };
    const uniforms = {}, textures = [];
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name, type } = gl.getActiveUniform(program, i), place = gl.getUniformLocation(program, name);
      if (type === gl.SAMPLER_2D) {
        const unit = units + textures.length, texture = gl.createTexture();
        let last;
        const bind = () => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, textures[unit - units]); };
        textures.push(texture);
        bind();
        gl.uniform1i(place, unit);
        for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        uniforms[name] = (picture) => {
          if (picture instanceof WebGLTexture) {
            textures[unit - units] = picture;
            return bind();
          }
          // A loaded picture never changes; a canvas may have.
          if (picture === last && picture instanceof HTMLImageElement) return;
          last = picture;
          bind();
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
          gl.generateMipmap(gl.TEXTURE_2D);
        };
      } else if (square[type]) {
        uniforms[name.replace("[0]", "")] = (v) => gl[`uniformMatrix${square[type]}fv`](place, false, v);
      } else {
        uniforms[name.replace("[0]", "")] = (v) => gl[`uniform${vector[type]}v`](place, [v].flat(2).map(Number));
      }
    }
    return (values = {}) => {
      gl.useProgram(program);
      for (const [name, value] of Object.entries(values)) {
        // The compiler drops uniforms that change nothing; a name not in the code is a slip.
        if (uniforms[name]) uniforms[name](value);
        else if (!new RegExp(`\\b${name}\\b`).test(head + code)) throw new Error(`shader: no uniform "${name}"`);
      }
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      draw();
    };
  }

  // Draws a picture that may be a lot of work in strips, each done before the next is asked
  // for: a graphics card that is kept busy too long at one go is taken away. The strips grow
  // until one takes about this long, so an easy picture soon goes in one.
  const GO = 150;
  function strips(gl, width, height) {
    // A page may have put a way of its own in the place of gl.drawArrays.
    const { drawArrays } = Object.getPrototypeOf(gl), dot = new Float32Array(4);
    // Nobody takes the card away from Kinora, and strips cut by the clock would make every render another one.
    if (window.__kinora) return () => drawArrays.call(gl, gl.TRIANGLES, 0, 3);
    let rows = 1;
    return () => {
      gl.enable(gl.SCISSOR_TEST);
      for (let y = 0; y < height;) {
        const high = Math.min(rows, height - y), start = watch();
        gl.scissor(0, y, width, high);
        drawArrays.call(gl, gl.TRIANGLES, 0, 3);
        // Reading waits until it is there; Chrome's gl.finish() does not.
        gl.readPixels(0, y, 1, 1, gl.RGBA, gl.FLOAT, dot);
        const more = Math.min(8, GO / Math.max(watch() - start, 1));
        if (high === rows || more < 1) rows = Math.min(height, Math.max(1, Math.floor(high * more)));
        y += high;
      }
      gl.disable(gl.SCISSOR_TEST);
    };
  }

  // The page's code hears where a point lies in whole pixels, whatever is drawn.
  const POINT = `
      #define stage_point vec4(gl_FragCoord.xy / ${clip.scale.toFixed(2)}, gl_FragCoord.zw)`;
  const placed = (canvas, code) => small.has(canvas) ? code.replace(/\bgl_FragCoord\b/g, "stage_point") : code;

  function shader(canvas, code) {
    const gl = card(canvas);
    return program(gl, { writes: ["colour"], head: POINT, code: placed(canvas, code) });
  }

  // Few rays leave speckles. What falls on a surface is averaged with its neighbours, and
  // what the surface looks like is not: so the speckles go and the edges stay. After Schied
  // et al., Spatiotemporal Variance-Guided Filtering, 2017, but within one frame, since any
  // Chrome may start at any frame.
  function rays(canvas, code, { few = 4, many = 16 } = {}) {
    const gl = card(canvas), { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
    code = placed(canvas, code);
    if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("rays: this graphics card keeps no fractions");
    const plane = () => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, height);
      for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
      return texture;
    };
    const target = (planes) => {
      const frame = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      planes.forEach((texture, n) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + n, gl.TEXTURE_2D, texture, 0));
      gl.drawBuffers(planes.map((_, n) => gl.COLOR_ATTACHMENT0 + n));
      return { frame, planes };
    };
    const [a, b] = [0, 0].map(() => [plane(), plane(), plane()]), where = plane();
    const first = target([...a, where]), turns = [target(a), target(b)];

    const head = `${POINT}
      vec3 light, paint, glow, facing; float far, hint; int stage_ray;
      uniform int stage_frame; uint stage_state;
      float chance() {
        stage_state = stage_state * 747796405u + 2891336453u;
        uint w = ((stage_state >> ((stage_state >> 28u) + 4u)) ^ stage_state) * 277803737u;
        return float((w >> 22u) ^ w) / 4294967296.;
      }`;
    const draw = strips(gl, width, height);
    const trace = program(gl, { writes: ["stage_light", "stage_paint", "stage_glow", "stage_where"], head, code, draw, tail: `
      void main() {
        const vec3 LUMA = vec3(.2126, .7152, .0722);
        uvec2 px = uvec2(gl_FragCoord.xy);
        stage_state = px.x * 1973u + px.y * 9277u + uint(stage_frame) * 26699u; chance(); chance();
        vec3 back = vec3(0), own = vec3(0), rest = vec3(0), n = vec3(0);
        float back_[${many}], own_[${many}], rays = 0., z = 0., h = 0., own2 = 0., rest2 = 0., near = 1e9, deep = 0., low = 1e9, high = 0.;
        for (int i = 0; i < ${many}; i++) {
          light = paint = glow = facing = vec3(0); far = 1e3; hint = 0.; stage_ray = i;
          ray();
          // A ray that comes to no number would spread as a black square when it is cleaned. Told by its
          // bits: one isnan() makes the graphics card work out the whole shader several times slower.
          if ((floatBitsToUint(dot(light * paint + glow + facing, vec3(1)) + far + hint) & 0x7f800000u) == 0x7f800000u) { light = paint = glow = facing = vec3(0); far = 1e3; hint = 0.; }
          vec3 l = light * paint; float p = dot(paint, LUMA), g = dot(glow, LUMA), k = log(1. + 20. * max(hint, 0.));
          back += l; own += paint; rest += glow; n += facing; z += far; h += k; rays += 1.;
          back_[i] = dot(l, LUMA); own_[i] = p; own2 += p * p; rest2 += g * g;
          // Where the first rays disagree about what is there, all of them are needed.
          near = min(near, far); deep = max(deep, far); low = min(low, k); high = max(high, k);
          if (i == ${few - 1} && deep < near * 1.06 && high - low < .5) break;
        }
        back /= rays; own /= rays; rest /= rays; n /= rays;
        vec3 falls = back / max(own, 1e-4); float o = dot(own, LUMA), g = dot(rest, LUMA), per = dot(back, LUMA) / max(o, 1e-4), spread = 0.;
        for (int i = 0; i < int(rays); i++) { float e = back_[i] - per * own_[i]; spread += e * e; }
        float less = 1. / max(rays - 1., 1.);
        stage_light = vec4(falls, spread / rays / max(o * o, 1e-6) * less);
        stage_paint = vec4(own, max(own2 / rays - o * o, 0.) * less);
        stage_glow = vec4(rest, max(rest2 / rays - g * g, 0.) * less);
        // Which way it faces needs two numbers: the octahedron's.
        float size = dot(abs(n), vec3(1)); vec2 e = size > 0. ? n.xy / size : vec2(0);
        if (n.z < 0.) e = (1. - abs(e.yx)) * vec2(e.x < 0. ? -1. : 1., e.y < 0. ? -1. : 1.);
        stage_where = vec4(e, h / rays, z / rays);
      }` });
    const clean = program(gl, { writes: ["l_", "p_", "g_"], units: 24, code: `
      uniform sampler2D light, paint, glow, where; uniform int reach;
      const vec3 LUMA = vec3(.2126, .7152, .0722); const float K[3] = float[3](.375, .25, .0625);
      vec3 faces(vec2 e) { vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); if (n.z < 0.) n.xy = (1. - abs(n.yx)) * vec2(n.x < 0. ? -1. : 1., n.y < 0. ? -1. : 1.); return normalize(n); }
      void main() {
        ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(light, 0) - 1;
        vec4 l = texelFetch(light, p, 0), a = texelFetch(paint, p, 0), g = texelFetch(glow, p, 0), w = texelFetch(where, p, 0);
        vec3 spread = vec3(0), n = faces(w.xy); float all = 0.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          ivec2 q = clamp(p + ivec2(x, y), ivec2(0), top); float k = 1. / float(1 + x * x + y * y); all += k;
          spread += k * vec3(texelFetch(light, q, 0).w, texelFetch(paint, q, 0).w, texelFetch(glow, q, 0).w);
        }
        // How fast this surface runs away from the eye.
        #define DEEP(X, Y) abs(texelFetch(where, clamp(p + ivec2(X, Y), ivec2(0), top), 0).w - w.w)
        vec2 slope = vec2(min(DEEP(1, 0), DEEP(-1, 0)), min(DEEP(0, 1), DEEP(0, -1)));
        vec3 here = vec3(dot(l.rgb, LUMA), dot(a.rgb, LUMA), dot(g.rgb, LUMA)), sharp = 1. / (vec3(3, 1.5, 3) * sqrt(spread / all) + vec3(1e-3, 1e-3, 1e-4));
        vec4 ls = vec4(0), as = vec4(0), gs = vec4(0); vec3 sum = vec3(0);
        for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
          ivec2 q = p + ivec2(x, y) * reach; if (q != clamp(q, ivec2(0), top)) continue;
          vec4 l1 = texelFetch(light, q, 0), a1 = texelFetch(paint, q, 0), g1 = texelFetch(glow, q, 0), w1 = texelFetch(where, q, 0);
          float away = abs(w1.w - w.w) / (.01 * w.w + 1.5 * float(reach) * dot(abs(vec2(x, y)), slope)), bend = 6. * max(0., 1. - dot(faces(w1.xy), n)), own = dot(a1.rgb, LUMA);
          vec3 k = K[abs(x)] * K[abs(y)] * exp(-abs(vec3(dot(l1.rgb, LUMA), own, dot(g1.rgb, LUMA)) - here) * sharp - away * vec3(1, 1, .3) - vec3(bend, bend, 0));
          k.x *= exp(-5. * abs(w1.z - w.z)) * (.02 + own);
          ls += vec4(l1.rgb * k.x, l1.w * k.x * k.x); as += vec4(a1.rgb * k.y, a1.w * k.y * k.y); gs += vec4(g1.rgb * k.z, g1.w * k.z * k.z); sum += k;
        }
        sum = max(sum, 1e-9); vec3 twice = sum * sum;
        l_ = ls / vec4(sum.xxx, twice.x); p_ = as / vec4(sum.yyy, twice.y); g_ = gs / vec4(sum.zzz, twice.z);
      }` });
    const last = program(gl, { writes: ["colour"], units: 16, head: `${head}
      uniform sampler2D stage_light, stage_paint, stage_glow;`, code, tail: `
      void main() {
        ivec2 p = ivec2(gl_FragCoord.xy);
        colour = vec4(finish(texelFetch(stage_light, p, 0).rgb * texelFetch(stage_paint, p, 0).rgb + texelFetch(stage_glow, p, 0).rgb), 1);
      }` });

    return (values = {}) => {
      if (gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height) throw new Error("rays: the canvas changed its size");
      gl.bindFramebuffer(gl.FRAMEBUFFER, first.frame);
      trace({ ...values, stage_frame: shown });
      let [from, to] = turns;
      for (const reach of [1, 2, 4, 8]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
        clean({ light: from.planes[0], paint: from.planes[1], glow: from.planes[2], where, reach });
        [from, to] = [to, from];
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      last({ ...values, stage_light: from.planes[0], stage_paint: from.planes[1], stage_glow: from.planes[2] });
    };
  }

  // <div data-ride="1.2"> stays on the background as it was placed at 1.2 s;
  // data-ride="1.2 jacket" stays on what was followed under that name.
  function carry() {
    for (const el of document.querySelectorAll("[data-ride]")) {
      const [from, on] = el.dataset.ride.split(" ");
      el.style.transformOrigin = `${-el.offsetLeft}px ${-el.offsetTop}px`;
      el.style.transform = `matrix(${ride(Number(from), on)})`;
    }
  }

  // <canvas data-layer="subject"> shows that layer, on time.
  function paint() {
    for (const canvas of document.querySelectorAll("canvas[data-layer]")) {
      if (bare) { asked = true; throw new Error("the layers are not loaded"); }
      const image = images[canvas.dataset.layer];
      if (canvas.dataset.layer === "plate" && layers !== clip.layers) continue;
      if (!image) throw new Error(`no layer "${canvas.dataset.layer}": this stage has ${clip.layers.join(", ") || "none"}`);
      canvas.width = clip.footage.width;
      canvas.height = clip.footage.height;
      canvas.getContext("2d").drawImage(image, 0, 0);
    }
  }

  function hold() {
    for (const animation of document.getAnimations()) animations.add(animation);
    for (const animation of animations) {
      animation.pause();
      const scene = animation.effect?.target?.closest("[data-scene]");
      animation.currentTime = (time - (scene ? clock(scene).from : 0)) * 1000;
    }
  }

  document.addEventListener("DOMContentLoaded", hold);

  const under = () => document.querySelector('canvas[data-layer="plate"][data-under]');

  // Footage that goes under the page must be where the video has it, as it is.
  function lies(plate) {
    const box = plate.getBoundingClientRect(), style = getComputedStyle(plate);
    return !box.x && !box.y && box.width === clip.width && box.height === clip.height
      && style.opacity === "1" && style.filter === "none" && style.clipPath === "none" && style.maskImage === "none";
  }

  // The page as text: the same text is the same picture. Null when that cannot be told.
  let known = true, last = null;
  function text() {
    if (!known || document.querySelector("canvas:not([data-under]), video, animate, animateMotion, animateTransform, set")) return null;
    const root = document.documentElement;
    const own = root.getAttribute("style").replace(/--time:[^;]*;?/, "");
    const moves = document.getAnimations().map((a) => a.effect.getComputedTiming().progress);
    return [root.className, own, document.head.innerHTML, document.body.outerHTML.replace(/--time:[^;"]*;?/g, ""), moves].join("\n");
  }

  // Leaves the footage out, to be put under the page's picture afterwards.
  window.__under = () => {
    const plate = under();
    if (!plate || clip.width !== clip.footage.width || clip.height !== clip.footage.height) return false;
    const rules = (sheet) => { try { return [...sheet.cssRules].map((r) => r.cssText); } catch { return ["?"]; } };
    const code = [...document.scripts].map((s) => (s.src ? "import" : s.textContent));
    const all = [...[...document.styleSheets].flatMap(rules), ...code, document.body.innerHTML].join("\n");
    // The browser has to mix what mixes with the footage.
    if (/mix-blend-mode|mixBlendMode|backdrop-?filter/i.test(all.replace(/<!--[^]*?-->/g, ""))) return false;
    known = !/--time|insertRule|cssRules|adoptedStyleSheets|attachShadow|\bimport\b|scroll/i.test(all);
    plate.width = clip.width;
    plate.height = clip.height;
    plate.style.visibility = "hidden";
    document.documentElement.style.background = document.body.style.background = "none";
    layers = clip.layers.filter((name) => name !== "plate");
    return true;
  };
  // The page's sound as a WAV file, with its loudest moment. Null when it makes none.
  window.__score = async () => {
    if (!score) return null;
    seed = 1;
    const rate = 48000, audio = new OfflineAudioContext(2, Math.ceil(clip.duration * rate), rate);
    const voice = audio.createBufferSource();
    voice.buffer = await audio.decodeAudioData(await (await fetch("/__sound")).arrayBuffer());
    voice.start();
    await score(audio, voice);
    // Says that it goes on: a long sound of many notes takes minutes where others work too.
    for (let at = 1; at < clip.duration; at++) {
      audio.suspend(at).then(() => { window.__alive?.(""); return audio.resume(); }).catch(() => {});
    }
    const made = await audio.startRendering(), sides = [made.getChannelData(0), made.getChannelData(1)];
    const head = [0x46464952, 36 + made.length * 4, 0x45564157, 0x20746d66, 16, 0x20001, rate, rate * 4, 0x100004, 0x61746164, made.length * 4];
    const wav = new ArrayBuffer(44 + made.length * 4), body = new Int16Array(wav, 44);
    new Uint32Array(wav, 0, 11).set(head);
    let peak = 0, at = 0;
    for (let i = 0; i < made.length; i++) for (let c = 0; c < 2; c++) {
      const v = sides[c][i], size = Math.abs(v);
      if (size > peak) { peak = size; at = i / rate; }
      body[i * 2 + c] = Math.max(-1, Math.min(1, v)) * 32767;
    }
    return { wav, peak, at };
  };
  // It leaves the page in parts.
  let kept = null;
  window.__keep = (made) => {
    kept = made && new Blob([made.wav]);
    return made && { length: kept.size, peak: made.peak, at: made.at };
  };
  window.__kept = (from, to) => new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result.split(",")[1] ?? "");
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(kept.slice(from, to));
  });
  // Chrome may take the graphics card from a page and tells only the canvas: true when
  // one drawn on for this moment has lost it, and the page did not give it back itself.
  const drawn = new Set(), returned = new WeakSet();
  for (const { prototype: gl } of [WebGLRenderingContext, WebGL2RenderingContext]) {
    for (const name of ["clear", "drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
      const draw = gl[name];
      if (draw) gl[name] = function (...args) { drawn.add(this); return draw.apply(this, args); };
    }
    const extension = gl.getExtension;
    gl.getExtension = function (name) { if (/lose_context/i.test(name)) returned.add(this); return extension.call(this, name); };
  }
  window.__lost = () => [...drawn].some((gl) => gl.isContextLost() && !returned.has(gl));
  window.__timeline = () => ({ cues, scenes });
  window.__said = () => said;
  window.__mute = (which) => { muted = which; };
  // `live`: someone is watching it play, so nothing waits for the screen.
  window.__seek = async (to, live) => {
    lean = false;
    if (await move(to, live) === false) return false;
    if (!live) await new Promise((done) => nativeFrame(() => nativeFrame(done)));
  };

  async function move(to, live) {
    time = to;
    said = [];
    drawn.clear();
    const frame = frameAt(to);
    if (lean && layers.length) {
      shown = frame;
      bare = true;
      paint();
    } else if (frame !== shown || bare) {
      bare = false;
      for (const n of soon.keys()) if (n < frame || n > frame + AHEAD) soon.delete(n);
      const how = live ? loadLive : load, due = pictures(frame, how);
      for (let n = frame + 1; live && n <= Math.min(frame + AHEAD, (window.__until ?? clip.frames) - 1); n++) pictures(n, how);
      const loaded = await due;
      if (!live) soon.clear();
      layers.forEach((name, i) => { images[name] = loaded[i]; });
      shown = frame;
      paint();
    }
    // Chance is the same all through a frame, whatever was drawn before it.
    seed = Math.imul(frame + 1, 0x9e3779b1);
    document.documentElement.style.setProperty("--time", to);
    set();
    hfClips();
    hold();
    await hfSeek(to);
    const due = queue;
    queue = [];
    for (const fn of due) if (fn) fn(time * 1000);
    for (const fn of callbacks) await fn(to);
    carry();
    hold();
    const plate = under();
    if (plate && !lies(plate)) throw new Error("this page moves or changes the footage: take data-under off its canvas");
    if (layers !== clip.layers) {
      const now = text();
      if (now !== null && now === last) return false;
      last = now;
    }
    await document.fonts.ready;
  }

  // The same, for `film.html`, which waits for the screen itself. False if the page asked
  // for a layer and was to go without: it stopped halfway, and has to be loaded again.
  window.__place = async (to, without) => {
    lean = without;
    try { await move(to, true); } catch (e) { if (!asked) throw e; }
    return !asked;
  };
  // The same on the screen, for `film.html` to be held against.
  window.__show = async (to, without) => {
    const whole = await __place(to, without);
    if (whole) await new Promise((done) => nativeFrame(() => nativeFrame(done)));
    return whole;
  };
})();
