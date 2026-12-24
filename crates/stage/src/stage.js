// The stage's side of the page. Loaded before anything the page brings.
(() => {
  const clip = __CLIP__;
  const AHEAD = 8;
  const callbacks = [];
  const animations = new Set();
  const images = {};
  const nativeFrame = window.requestAnimationFrame.bind(window);
  let time = 0;
  let queue = [];
  let shown = -1;
  // `lean`: frames come without their layers, which are slow to read. `bare`: this one
  // did. `asked`: the page wanted them all the same.
  let lean = false, bare = false, asked = false;
  let said = [];
  let muted = null;
  let layers = clip.layers;
  let score = null;

  // The clock is the stage's: code that reads it, or loops on it, draws the
  // same picture for the same moment.
  window.requestAnimationFrame = (fn) => queue.push(fn);
  window.cancelAnimationFrame = (id) => { queue[id - 1] = null; };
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
    // These words are on a canvas now. If draw() puts them there, `check` can leave
    // it out to see what they change; it gives what draw() returns.
    says(text, draw) {
      const here = muted === "all" || muted?.includes(said.length);
      said.push({ text: String(text), drawn: Boolean(draw) });
      if (draw && !here) return draw();
    },
    // A fragment shader over a whole canvas: call what it returns with the uniforms.
    shader(canvas, code) { return shader(canvas, code); },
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
  hidden.replaceSync("[data-scene][data-off] { opacity: 0 !important; }");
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
    if (next === 0) return list[0][1];
    if (next < 0) return list.at(-1)[1];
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

  function shader(canvas, code) {
    // One triangle over everything has no edges to smooth, and that would take four times the memory.
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
    if (!gl) throw new Error("no WebGL 2 here: does this canvas already have another context?");
    const program = gl.createProgram();
    const add = (kind, text) => {
      const part = gl.createShader(kind);
      gl.shaderSource(part, text);
      gl.compileShader(part);
      if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error(`shader: ${gl.getShaderInfoLog(part)}`);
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
      in vec2 at; out vec4 colour;
#line 1
${code}`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`shader: ${gl.getProgramInfoLog(program)}`);
    gl.useProgram(program);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);

    const vector = { [gl.FLOAT]: "1f", [gl.FLOAT_VEC2]: "2f", [gl.FLOAT_VEC3]: "3f", [gl.FLOAT_VEC4]: "4f",
      [gl.INT]: "1i", [gl.INT_VEC2]: "2i", [gl.INT_VEC3]: "3i", [gl.INT_VEC4]: "4i", [gl.BOOL]: "1i" };
    const square = { [gl.FLOAT_MAT2]: 2, [gl.FLOAT_MAT3]: 3, [gl.FLOAT_MAT4]: 4 };
    const uniforms = {};
    let units = 0;
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name, type } = gl.getActiveUniform(program, i), place = gl.getUniformLocation(program, name);
      if (type === gl.SAMPLER_2D) {
        const unit = units++, texture = gl.createTexture();
        let last;
        const bind = () => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); };
        bind();
        gl.uniform1i(place, unit);
        for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        uniforms[name] = (picture) => {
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
      for (const [name, value] of Object.entries(values)) {
        // The compiler drops uniforms that change nothing; a name not in the code is a slip.
        if (uniforms[name]) uniforms[name](value);
        else if (!new RegExp(`\\b${name}\\b`).test(code)) throw new Error(`shader: no uniform "${name}"`);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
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
      if (!image) throw new Error(`no layer "${canvas.dataset.layer}": this stage has ${clip.layers.join(", ")}`);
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
      for (let n = frame + 1; live && n <= Math.min(frame + AHEAD, clip.frames - 1); n++) pictures(n, how);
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
    hold();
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

  const drawings = new WeakMap();
  const context = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...args) {
    const made = context.apply(this, args);
    if (made) drawings.set(this, made);
    return made;
  };

  // The canvas that is the whole picture, with the colour behind it, if there is one: no
  // other element shows, and nothing is done to it on its way to the screen.
  function alone() {
    const shows = (el) => {
      if (el.matches("script, style, template, link, meta, title")) return false;
      const { visibility, display } = getComputedStyle(el), box = el.getBoundingClientRect();
      return visibility !== "hidden" && display !== "none" && box.width > 0 && box.height > 0;
    };
    const seen = [...document.body.querySelectorAll("*")].filter(shows);
    const canvas = seen.find((el) => el.tagName === "CANVAS"), made = drawings.get(canvas);
    if (!canvas || !made || document.body.innerText.trim()) return null;
    if (canvas.width !== clip.width || canvas.height !== clip.height) return null;
    const box = canvas.getBoundingClientRect();
    if (box.x || box.y || box.width !== clip.width || box.height !== clip.height) return null;
    // A canvas that is emptied once shown can only be read in the moment it was drawn.
    if (!(made instanceof CanvasRenderingContext2D) && !(made.getContextAttributes?.()?.preserveDrawingBuffer || drawn.has(made))) return null;
    const colours = [];
    for (let el = canvas; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      const more = ["::before", "::after"].some((k) => !["none", "normal"].includes(getComputedStyle(el, k).content));
      const plain = !more && style.opacity === "1" && style.mixBlendMode === "normal" && style.borderRadius === "0px" && style.boxShadow === "none"
        && ["filter", "backdropFilter", "transform", "translate", "rotate", "scale", "clipPath", "maskImage", "backgroundImage"].every((k) => style[k] === "none");
      if (!plain) return null;
      colours.unshift(style.backgroundColor);
    }
    return seen.every((el) => el.contains(canvas)) ? { canvas, colours } : null;
  }

  // Such a page's picture, without the way over the screen.
  let flat = null;
  function flatten() {
    const only = alone();
    if (!only) return null;
    flat ??= new OffscreenCanvas(clip.width & ~1, clip.height & ~1).getContext("2d", { alpha: false });
    for (const colour of ["#fff", ...only.colours]) {
      flat.fillStyle = colour;
      flat.fillRect(0, 0, clip.width, clip.height);
    }
    flat.drawImage(only.canvas, 0, 0);
    return flat.canvas;
  }
  const text64 = async (blob) => new Uint8Array(await blob.arrayBuffer()).toBase64();
  // Moves without layers. False when the page asks for one.
  async function lightly(to) {
    lean = true;
    try { await move(to); } catch (e) { if (!asked) throw e; }
    return !asked;
  }
  window.__flat = async (to) => {
    const picture = await lightly(to) && flatten();
    return picture && text64(await picture.convertToBlob());
  };

  // Frames `from` up to `to` as H.264, made here by the video chip. Null when this
  // page or this computer cannot; then its pictures have to be taken one by one.
  let encoder = null, parts = [], failed = null;
  window.__encode = async (from, to, quantizer) => {
    if (!encoder) {
      const how = { codec: "avc1.640033", width: clip.width & ~1, height: clip.height & ~1, framerate: clip.fps,
        hardwareAcceleration: "prefer-hardware", bitrateMode: "quantizer", avc: { format: "annexb" } };
      if (!window.VideoEncoder || !(await VideoEncoder.isConfigSupported(how)).supported) return null;
      encoder = new VideoEncoder({
        output(part) {
          const bytes = new Uint8Array(part.byteLength);
          part.copyTo(bytes);
          parts.push(bytes);
        },
        error(e) { failed = e; },
      });
      encoder.configure(how);
    }
    for (let n = from; n < to; n++) {
      const picture = await lightly(n / clip.fps) && flatten();
      if (!picture || failed) return null;
      const frame = new VideoFrame(picture, { timestamp: Math.round(n * 1e6 / clip.fps) });
      encoder.encode(frame, { keyFrame: n === from, avc: { quantizer } });
      frame.close();
      while (encoder.encodeQueueSize > 6 && !failed) await new Promise((done) => encoder.addEventListener("dequeue", done, { once: true }));
    }
    await encoder.flush().catch((e) => { failed = e; });
    if (failed || parts.length !== to - from) return null;
    return text64(new Blob(parts.splice(0)));
  };
})();
