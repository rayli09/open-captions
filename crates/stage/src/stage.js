// The stage's side of the page. Loaded before anything the page brings.
(() => {
  const clip = __CLIP__;
  const callbacks = [];
  const animations = new Set();
  const images = {};
  const nativeFrame = window.requestAnimationFrame.bind(window);
  let time = 0;
  let queue = [];
  let shown = -1;
  let said = [];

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

  const frameAt = (at) => Math.min(clip.frames - 1, Math.max(0, Math.floor(at * clip.fps + 1e-6)));
  const file = (name, frame) => `/layers/${name}/${String(frame).padStart(5, "0")}.png`;
  const stills = new Map();

  window.stage = {
    ...clip,
    get time() { return time; },
    get frame() { return shown; },
    // Calls fn(time) at every moment drawn. It may return a promise.
    draw(fn) { callbacks.push(fn); },
    // This frame's picture of a layer, for drawImage or a texture.
    image(name) { return images[name]; },
    // A promise of a layer's picture at another time, to hold or repeat it.
    still(name, at) {
      const frame = frameAt(at), key = `${name}/${frame}`;
      if (!stills.has(key)) {
        if (stills.size > 24) stills.delete(stills.keys().next().value);
        stills.set(key, load(file(name, frame)));
      }
      return stills.get(key);
    },
    // Tells `check` which words a canvas shows at this moment.
    says(text) { said.push(String(text)); },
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
    // six numbers of CSS matrix(). Needs `track`; within one shot.
    ride(from) { return ride(from); },
  };

  function heard() {
    if (!clip.sound) throw new Error("nothing heard yet: run `hear` on this stage first");
    return clip.sound;
  }

  function ride(from) {
    const { track } = clip;
    if (!track) throw new Error("nothing to ride: run `track` on this stage first");
    const at = frameAt(from);
    const shot = (frame) => track.shots.findLast((start) => start <= frame);
    if (shot(at) !== shot(shown)) return [1, 0, 0, 1, 0, 0];
    const m = new DOMMatrix(track.frames[shown]).multiply(new DOMMatrix(track.frames[at]).inverse());
    return [m.a, m.b, m.c, m.d, m.e, m.f];
  }

  // <div data-ride="1.2"> stays on the background as it was placed at 1.2 s.
  function carry() {
    for (const el of document.querySelectorAll("[data-ride]")) {
      el.style.transformOrigin = `${-el.offsetLeft}px ${-el.offsetTop}px`;
      el.style.transform = `matrix(${ride(Number(el.dataset.ride))})`;
    }
  }

  // <canvas data-layer="subject"> shows that layer, on time.
  function paint() {
    for (const canvas of document.querySelectorAll("canvas[data-layer]")) {
      const image = images[canvas.dataset.layer];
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
      animation.currentTime = time * 1000;
    }
  }

  document.addEventListener("DOMContentLoaded", hold);

  window.__said = () => said;
  window.__seek = async (to) => {
    time = to;
    said = [];
    const frame = frameAt(to);
    if (frame !== shown) {
      const loaded = await Promise.all(clip.layers.map((name) => load(file(name, frame))));
      clip.layers.forEach((name, i) => { images[name] = loaded[i]; });
      shown = frame;
      paint();
    }
    document.documentElement.style.setProperty("--time", to);
    hold();
    const due = queue;
    queue = [];
    for (const fn of due) if (fn) fn(time * 1000);
    for (const fn of callbacks) await fn(to);
    carry();
    hold();
    await document.fonts.ready;
    await new Promise((done) => nativeFrame(() => nativeFrame(done)));
  };
})();
