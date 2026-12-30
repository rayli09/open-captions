// What the clip is that stage.js is told of, from the files of a stage. read(name): a file's text, or undefined.
(read, layers) => {
  const s = JSON.parse(read("stage.json")), [a, b = 1] = s.rate.split("/").map(Number), fps = a / b, data = (name, none) => { const t = read(name); return t === undefined ? none : JSON.parse(t) ?? none; };
  const clip = { words: s.words, width: s.width, height: s.height, footage: { width: s.footage[0], height: s.footage[1] }, fps, frames: s.frames, duration: s.frames / fps, layers: [...s.source ? ["plate"] : [], ...layers].sort(), look: data("look.json", null), tracks: data("track.json", {}), sound: data("sound.json", null) };
  return [JSON.stringify(clip), s.width, s.height, fps, s.frames, typeof s.source === "string" ? s.source : "", s.from ?? 0, read("index.html") ?? "", s.rate, ...s.footage];
}
