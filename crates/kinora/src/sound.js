// Web Audio for a page's score: nodes, settings and wires are only written down here; src/sound.rs makes all of the sound at once.
(() => {
  const window = globalThis, inside = window.__inside, { missing, wrongly } = inside, { EventTarget, Event } = window;
  const number = (v, what) => { const n = +v; if (!Number.isFinite(n)) throw new TypeError(`${what}: The provided float value is non-finite.`); return n; }, f32 = Math.fround;
  const BIG = f32(3.4028234663852886e38), CENTS = f32(1200 * Math.log2(BIG));
  const kinds = { target: 3, curve: 4, set: 0, line: 1, power: 2 };

  class AudioBuffer {
    constructor(o) {
      const { numberOfChannels = 1, length, sampleRate } = o; if (!(numberOfChannels > 0 && numberOfChannels <= 32 && length > 0 && sampleRate >= 3000 && sampleRate <= 768000)) throw wrongly("NotSupportedError", `Failed to construct 'AudioBuffer': ${numberOfChannels} channels, ${length} frames, ${sampleRate} Hz`);
      this.$sides = o.$sides ?? Array.from({ length: numberOfChannels }, () => new Float32Array(length)); this.$rate = f32(sampleRate);
    }
    get numberOfChannels() { return this.$sides.length; } get length() { return this.$sides[0].length; } get sampleRate() { return this.$rate; } get duration() { return this.length / this.$rate; }
    getChannelData(i) { if (!this.$sides[i]) throw wrongly("IndexSizeError", `channel index (${i}) exceeds number of channels (${this.$sides.length})`); return this.$sides[i]; }
    copyToChannel(from, i, at = 0) { const to = this.getChannelData(i); if (at < to.length) to.set(from.subarray(0, to.length - at), at); }
    copyFromChannel(to, i, at = 0) { to.set(this.getChannelData(i).subarray(at, at + to.length)); }
  }

  class AudioParam {
    constructor(ctx, value, low = -BIG, high = BIG, slow = false) { this.$ctx = ctx; this.$rate = slow ? "k-rate" : "a-rate"; this.$fixed = slow; this.defaultValue = this.$value = f32(value); this.minValue = f32(low); this.maxValue = f32(high); this.$events = []; this.$from = []; }
    get automationRate() { return this.$rate; } set automationRate(v) { if (v !== "a-rate" && v !== "k-rate") return; if (this.$locked && v !== this.$rate) throw wrongly("InvalidStateError", "automationRate cannot be changed for this node"); this.$rate = v; }
    get value() { return this.$value; } set value(v) { const n = Math.min(this.maxValue, Math.max(this.minValue, f32(number(v, "AudioParam.value")))); this.$value = n; this.setValueAtTime(n, 0); }
    $put(kind, value, time, more = 0, curve = []) {
      value = f32(number(value, "AudioParam")); time = number(time, "AudioParam"); if (time < 0) throw new RangeError(`Failed to execute on 'AudioParam': Time must be a finite non-negative number: ${time}`);
      const all = this.$events, end = time + more;
      for (const e of all) if (e.kind === "curve" && (kind === "curve" ? e.time < end && time < e.time + e.more : time >= e.time && time < e.time + e.more) || kind === "curve" && e.time > time && e.time < end) throw wrongly("NotSupportedError", `Failed to execute on 'AudioParam': ${kind} at ${time} overlaps ${e.kind} at ${e.time}`);
      if (!all.length && (kind === "line" || kind === "power")) all.push({ kind: "set", value: this.$value, time: 0, more: 0, curve: [] });
      let i = all.findIndex((e) => e.time > time || e.time === time && e.kind === kind); if (i < 0) i = all.length; all.splice(i, all[i]?.time === time ? 1 : 0, { kind, value, time, more, curve }); return this;
    }
    setValueAtTime(v, t) { return this.$put("set", v, t); } linearRampToValueAtTime(v, t) { return this.$put("line", v, t); }
    exponentialRampToValueAtTime(v, t) { if (f32(number(v, "AudioParam")) === 0) throw new RangeError("Failed to execute 'exponentialRampToValueAtTime' on 'AudioParam': The float target value provided (0) should not be in the range (-1.40130e-45, 1.40130e-45)."); return this.$put("power", v, t); }
    setTargetAtTime(v, t, slow) { slow = number(slow, "AudioParam"); if (slow < 0) throw new RangeError("Failed to execute 'setTargetAtTime' on 'AudioParam': Time constant must be a finite non-negative number"); return this.$put("target", v, t, f32(slow)); }
    setValueCurveAtTime(curve, t, long) {
      const c = Float32Array.from(curve); long = number(long, "AudioParam"); if (c.length < 2) throw wrongly("InvalidStateError", "Failed to execute 'setValueCurveAtTime' on 'AudioParam': The curve length provided is less than the minimum bound (2)."); if (c.some((v) => !Number.isFinite(v))) throw new TypeError("The provided float value is non-finite."); if (long <= 0) throw new RangeError("Failed to execute 'setValueCurveAtTime' on 'AudioParam': Duration must be a finite positive number");
      this.$put("curve", 0, t, long, [...c]); return this.$put("set", c.at(-1), +t + long);
    }
    cancelScheduledValues(t) { t = number(t, "AudioParam"); this.$events = this.$events.filter((e) => e.time < t && !(e.kind === "curve" && t < e.time + e.more)); return this; }
    cancelAndHoldAtTime() { missing("sound", "cancelAndHoldAtTime"); }
  }

  class AudioNode extends EventTarget {
    // counts: how many sides a sum of inputs has, 0 "max", 1 "clamped-max", 2 "explicit".
    constructor(ctx, kind, { inputs = 1, outputs = 1, count = 2, mode = "max", o = {} } = {}) {
      super(); if (!(ctx instanceof BaseAudioContext)) throw new TypeError(`Failed to construct '${this.constructor.name}': parameter 1 is not of type 'BaseAudioContext'.`);
      this.context = ctx; this.$kind = kind; this.numberOfInputs = inputs; this.numberOfOutputs = outputs; this.$count = o.channelCount ?? count; this.$mode = o.channelCountMode ?? mode; this.$way = o.channelInterpretation ?? "speakers"; this.$from = Array.from({ length: inputs }, () => []); this.$settings = [];
    }
    get channelCount() { return this.$count; } set channelCount(v) { if (!(v > 0 && v <= 32) || this.$most && v > this.$most) throw wrongly("NotSupportedError", `The channelCount provided (${v}) is outside the range`); this.$count = v | 0; }
    get channelCountMode() { return this.$mode; } set channelCountMode(v) { if (this.$most && v === "max") throw wrongly("NotSupportedError", "channelCountMode cannot be set to 'max'"); if (["max", "clamped-max", "explicit"].includes(v)) this.$mode = v; }
    get channelInterpretation() { return this.$way; } set channelInterpretation(v) { if (v === "speakers" || v === "discrete") this.$way = v; }
    $param(name, value, o, low, high, slow, fixed = slow) { const p = this[name] = new AudioParam(this.context, value, low, high, slow); p.$locked = fixed; this.$settings.push(p); if (o?.[name] !== undefined) p.value = o[name]; return p; }
    connect(to, out = 0, into = 0) {
      if (out >= this.numberOfOutputs || out < 0) throw wrongly("IndexSizeError", `output index (${out}) exceeds number of outputs (${this.numberOfOutputs})`);
      const param = to instanceof AudioParam; if (!param && !(to instanceof AudioNode)) throw new TypeError("Failed to execute 'connect' on 'AudioNode': Overload resolution failed.");
      if ((param ? to.$ctx : to.context) !== this.context) throw wrongly("InvalidAccessError", "cannot connect to a destination belonging to a different audio context."); if (!param && (into >= to.numberOfInputs || into < 0)) throw wrongly("IndexSizeError", `input index (${into}) exceeds number of inputs (${to.numberOfInputs})`);
      const list = param ? to.$from : to.$from[into]; if (!list.some((w) => w[0] === this && w[1] === out)) list.push([this, out]); (this.$to ??= new Set()).add(param ? to.$from : to); return param ? undefined : to;
    }
    disconnect(to, out, into) {
      if (typeof to === "number") { out = to; to = undefined; }
      const cut = (list) => { for (let i = list.length; i--;) if (list[i][0] === this && (out === undefined || list[i][1] === out)) list.splice(i, 1); };
      for (const n of this.$to ?? []) { if (to !== undefined && n !== to && n !== to.$from) continue; if (Array.isArray(n)) cut(n); else n.$from.forEach((list, i) => { if (into === undefined || into === i) cut(list); }); }
    }
    $more() { return []; }
  }
  // Nodes that play from one time to another.
  class AudioScheduledSourceNode extends AudioNode {
    $start = Infinity; $end = Infinity;
    start(t = 0) { t = number(t, "start"); if (this.$began) throw wrongly("InvalidStateError", `Failed to execute 'start' on '${this.constructor.name}': cannot call start more than once.`); if (t < 0) throw new RangeError(`The start time provided (${t}) is less than the minimum bound (0).`); this.$began = true; this.$start = t; }
    stop(t = 0) { t = number(t, "stop"); if (!this.$began) throw wrongly("InvalidStateError", `Failed to execute 'stop' on '${this.constructor.name}': cannot call stop without calling start first.`); if (t < 0) throw new RangeError(`The stop time provided (${t}) is less than the minimum bound (0).`); this.$end = t; }
    get onended() { return this.$ended ?? null; } set onended(fn) { this.$ended = fn; if (fn) missing("sound", "onended"); }
  }

  class GainNode extends AudioNode { constructor(ctx, o) { super(ctx, 1, { o }); this.$param("gain", 1, o); } }
  class ChannelMergerNode extends AudioNode { constructor(ctx, o) { super(ctx, 2, { inputs: o?.numberOfInputs ?? 6, count: 1, mode: "explicit" }); } }
  class ChannelSplitterNode extends AudioNode { constructor(ctx, o) { const n = o?.numberOfOutputs ?? 6; super(ctx, 3, { outputs: n, count: n, mode: "explicit" }); this.$way = "discrete"; } }
  class ConstantSourceNode extends AudioScheduledSourceNode { constructor(ctx, o) { super(ctx, 4, { inputs: 0 }); this.$param("offset", 1, o); } $more() { return [this.$start, this.$end]; } }
  class StereoPannerNode extends AudioNode { constructor(ctx, o) { super(ctx, 5, { mode: "clamped-max", o }); this.$most = 2; this.$param("pan", 0, o, -1, 1); } }
  class DynamicsCompressorNode extends AudioNode {
    constructor(ctx, o) { super(ctx, 6, { mode: "clamped-max", o }); this.$most = 2; this.$param("threshold", -24, o, -100, 0, true); this.$param("knee", 30, o, 0, 40, true); this.$param("ratio", 12, o, 1, 20, true); this.$param("attack", .003, o, 0, 1, true); this.$param("release", .25, o, 0, 1, true); }
    get reduction() { return 0; }
  }
  class PeriodicWave {
    constructor(ctx, o = {}) {
      const n = o.real?.length ?? o.imag?.length ?? 2; if (o.real && o.imag && o.real.length !== o.imag.length) throw wrongly("IndexSizeError", `length of real array (${o.real.length}) and length of imaginary array (${o.imag.length}) must match.`); if (n < 2) throw wrongly("IndexSizeError", "The length of the real array provided (1) is less than the minimum bound (2).");
      this.$real = o.real ? Float32Array.from(o.real) : new Float32Array(n); this.$imag = o.imag ? Float32Array.from(o.imag) : new Float32Array(n); if (!o.real && !o.imag) this.$imag[1] = 1; this.$plain = !!o.disableNormalization;
    }
  }
  const SHAPES = ["sine", "square", "sawtooth", "triangle"];
  class OscillatorNode extends AudioScheduledSourceNode {
    #type = "sine"; #wave = null;
    constructor(ctx, o) { super(ctx, 7, { inputs: 0, o }); const top = ctx.sampleRate / 2; this.$param("frequency", 440, o, -top, top); this.$param("detune", 0, o, -CENTS, CENTS); if (o?.periodicWave) this.setPeriodicWave(o.periodicWave); else if (o?.type) this.type = o.type; }
    get type() { return this.#type; } set type(v) { if (v === "custom") throw wrongly("InvalidStateError", "Failed to set the 'type' property on 'OscillatorNode': 'type' cannot be set directly to 'custom'.  Use setPeriodicWave() to create a custom Oscillator type."); if (SHAPES.includes(v)) { this.#type = v; this.#wave = null; } }
    setPeriodicWave(w) { if (!(w instanceof PeriodicWave)) throw new TypeError("parameter 1 is not of type 'PeriodicWave'."); this.#type = "custom"; this.#wave = w; }
    $more() { const w = this.#wave; return [this.$start, this.$end, ...w ? [4, +w.$plain, w.$real.length, ...w.$real, ...w.$imag] : [SHAPES.indexOf(this.#type)]]; }
  }
  class AudioBufferSourceNode extends AudioScheduledSourceNode {
    #buffer = null; #loop = false; #from = 0; #to = 0; #at = 0; #long = Infinity;
    constructor(ctx, o) { super(ctx, 8, { inputs: 0 }); this.$param("playbackRate", 1, o, -BIG, BIG, true); this.$param("detune", 0, o, -CENTS, CENTS, true); if (o) for (const k of ["buffer", "loop", "loopStart", "loopEnd"]) if (o[k] !== undefined) this[k] = o[k]; }
    get buffer() { return this.#buffer; } set buffer(b) { if (b !== null && !(b instanceof AudioBuffer)) throw new TypeError("Failed to set the 'buffer' property on 'AudioBufferSourceNode': Failed to convert value to 'AudioBuffer'."); if (b && this.#buffer) throw wrongly("InvalidStateError", "Failed to set the 'buffer' property on 'AudioBufferSourceNode': Cannot set buffer to non-null after it has been already been set to a non-null buffer"); this.#buffer = b; }
    get loop() { return this.#loop; } set loop(v) { this.#loop = !!v; } get loopStart() { return this.#from; } set loopStart(v) { this.#from = number(v, "loopStart"); } get loopEnd() { return this.#to; } set loopEnd(v) { this.#to = number(v, "loopEnd"); }
    start(t = 0, at, long) { at = at === undefined ? 0 : number(at, "start"); if (at < 0) throw new RangeError(`The offset provided (${at}) is less than the minimum bound (0).`); if (long !== undefined && number(long, "start") < 0) throw new RangeError(`The duration provided (${long}) is less than the minimum bound (0).`); super.start(t); this.#at = at; if (long !== undefined) this.#long = +long; }
    $more(side) { const b = this.#buffer; return b ? [this.$start, this.$end, Math.min(this.#at, b.duration), this.#long, +this.#loop, this.#from, this.#to, b.sampleRate, ...b.$sides.map((s) => side(s))] : [Infinity, Infinity, 0, 0, 0, 0, 0, this.context.sampleRate]; }
  }
  const FILTERS = ["lowpass", "highpass", "bandpass", "lowshelf", "highshelf", "peaking", "notch", "allpass"];
  class BiquadFilterNode extends AudioNode {
    #type = "lowpass";
    constructor(ctx, o) { super(ctx, 9, { o }); if (o?.type) this.type = o.type; this.$param("frequency", 350, o, 0, ctx.sampleRate / 2); this.$param("Q", 1, o); this.$param("gain", 0, o, -BIG, 40 * Math.log10(BIG)); this.$param("detune", 0, o, -CENTS, CENTS); }
    get type() { return this.#type; } set type(v) { if (FILTERS.includes(v)) this.#type = v; } getFrequencyResponse() { missing("sound", "getFrequencyResponse"); } $more() { return [FILTERS.indexOf(this.#type)]; }
  }
  class IIRFilterNode extends AudioNode {
    #ways;
    constructor(ctx, o) { super(ctx, 10, { o }); const b = [...o.feedforward].map(Number), a = [...o.feedback].map(Number); if (!b.length || b.length > 20 || !a.length || a.length > 20) throw wrongly("NotSupportedError", "The number of coefficients provided is outside the range [1, 20]"); if (a[0] === 0 || b.every((v) => v === 0)) throw wrongly("InvalidStateError", "First feedback coefficient cannot be zero."); this.#ways = [b.map((v) => v / a[0]), a.map((v) => v / a[0])]; }
    getFrequencyResponse() { missing("sound", "getFrequencyResponse"); } $more() { const [b, a] = this.#ways; return [b.length, ...b, ...a]; }
  }
  class ConvolverNode extends AudioNode {
    #buffer = null; #even = true; #level = false;
    constructor(ctx, o) { super(ctx, 11, { mode: "clamped-max", o }); this.$most = 2; if (o?.disableNormalization) this.#even = false; if (o?.buffer) this.buffer = o.buffer; }
    get normalize() { return this.#even; } set normalize(v) { this.#even = !!v; } get buffer() { return this.#buffer; }
    set buffer(b) {
      if (b && b.sampleRate !== this.context.sampleRate) throw wrongly("NotSupportedError", `The buffer sample rate of ${b.sampleRate} does not match the context rate of ${this.context.sampleRate} Hz.`); if (b && ![1, 2, 4].includes(b.numberOfChannels)) throw wrongly("NotSupportedError", "The buffer must have 1, 2, or 4 channels"); if (b?.numberOfChannels === 4) missing("sound", "an echo of four sides");
      this.#buffer = b; this.#level = this.#even;
    }
    $more(side) { return [+this.#level, ...this.#buffer?.$sides.map((s) => side(s)) ?? []]; }
  }
  class WaveShaperNode extends AudioNode {
    #curve = null; #over = "none"; constructor(ctx, o) { super(ctx, 12, { o }); if (o?.curve) this.curve = o.curve; if (o?.oversample) this.oversample = o.oversample; }
    get curve() { return this.#curve; } set curve(c) { if (c && c.length < 2) throw wrongly("InvalidStateError", "The curve length provided is less than the minimum bound (2)."); this.#curve = c ? Float32Array.from(c) : null; } get oversample() { return this.#over; } set oversample(v) { if (["none", "2x", "4x"].includes(v)) this.#over = v; }
    $more() { return [["none", "2x", "4x"].indexOf(this.#over), ...this.#curve ?? []]; }
  }
  class DelayNode extends AudioNode { #most; constructor(ctx, o) { super(ctx, 13, { o }); const most = this.#most = o?.maxDelayTime === undefined ? 1 : number(o.maxDelayTime, "maxDelayTime"); if (!(most > 0 && most < 180)) throw wrongly("NotSupportedError", `The max delay time provided (${most}) is outside the range (0, 180).`); this.$param("delayTime", 0, o, 0, most); } $more() { return [this.#most]; } }
  class AnalyserNode extends AudioNode { constructor(ctx, o) { super(ctx, 0, { o }); this.fftSize = o?.fftSize ?? 2048; this.minDecibels = o?.minDecibels ?? -100; this.maxDecibels = o?.maxDecibels ?? -30; this.smoothingTimeConstant = o?.smoothingTimeConstant ?? .8; } get frequencyBinCount() { return this.fftSize / 2; } }
  for (const k of ["getFloatFrequencyData", "getByteFrequencyData", "getFloatTimeDomainData", "getByteTimeDomainData"]) AnalyserNode.prototype[k] = () => missing("sound", k);
  class AudioDestinationNode extends AudioNode { constructor(ctx, n) { super(ctx, 0, { count: n, mode: "explicit" }); this.maxChannelCount = n; } }

  class BaseAudioContext extends EventTarget {
    constructor(sides, rate) { super(); this.sampleRate = f32(rate); this.currentTime = 0; this.state = "suspended"; this.destination = new AudioDestinationNode(this, sides); }
    createBuffer(numberOfChannels, length, sampleRate) { return new AudioBuffer({ numberOfChannels, length: Math.trunc(length), sampleRate }); }
    createPeriodicWave(real, imag, o) { return new PeriodicWave(this, { real, imag, ...o }); } createIIRFilter(feedforward, feedback) { return new IIRFilterNode(this, { feedforward, feedback }); } createDelay(maxDelayTime = 1) { return new DelayNode(this, { maxDelayTime }); }
    createChannelMerger(numberOfInputs = 6) { return new ChannelMergerNode(this, { numberOfInputs }); } createChannelSplitter(numberOfOutputs = 6) { return new ChannelSplitterNode(this, { numberOfOutputs }); }
    async decodeAudioData(bytes, done, fail) {
      if (!(bytes instanceof ArrayBuffer)) throw new TypeError("Failed to execute 'decodeAudioData' on 'BaseAudioContext': parameter 1 is not of type 'ArrayBuffer'."); if (bytes.detached) throw wrongly("DataCloneError", "Cannot decode detached ArrayBuffer");
      const file = new Uint8Array(bytes.transfer()); let b;
      try { b = wav(file) ?? wav(native.unpack(file) ?? file); if (!b) throw wrongly("EncodingError", "Unable to decode audio data"); } catch (e) { fail?.(e); throw e; }
      b = new AudioBuffer(b.sampleRate === this.sampleRate ? b : resampled(b, this.sampleRate)); done?.(b); return b;
    }
  }
  // The sides of a WAV file, as Chrome turns whole numbers into fractions. null: no such file, or not of a kind that is read here.
  function wav(file) {
    const v = new DataView(file.buffer, file.byteOffset, file.byteLength), word = (i) => String.fromCharCode(v.getUint8(i), v.getUint8(i + 1), v.getUint8(i + 2), v.getUint8(i + 3));
    if (v.byteLength < 44 || word(0) !== "RIFF" || word(8) !== "WAVE") return null; let at = 12, how = null; for (;;) {
      if (at + 8 > v.byteLength) return null; const name = word(at), n = v.getUint32(at + 4, true);
      if (name === "fmt ") { how = { kind: v.getUint16(at + 8, true), sides: v.getUint16(at + 10, true), rate: v.getUint32(at + 12, true), bits: v.getUint16(at + 22, true) }; if (how.kind === 0xfffe) how.kind = v.getUint16(at + 32, true); }
      if (name === "data") {
        const Numbers = { "1/8": Uint8Array, "1/16": Int16Array, "1/32": Int32Array, "3/32": Float32Array }[`${how?.kind}/${how?.bits}`]; if (!Numbers) return null;
        const size = how.sides * how.bits / 8, length = Math.floor(Math.min(n, v.byteLength - at - 8) / size), all = new Numbers(file.slice(at + 8, at + 8 + length * size).buffer), most = 2 ** (how.bits - 1), off = how.bits === 8 ? 128 : 0;
        const $sides = Array.from({ length: how.sides }, (_, c) => { const s = new Float32Array(length); for (let i = 0, j = c; i < length; i++, j += how.sides) { const x = all[j] - off; s[i] = how.kind === 3 ? x : x < 0 ? x / most : x / (most - 1); } return s; }); return { numberOfChannels: how.sides, length, sampleRate: how.rate, $sides };
      }
      at += 8 + n + (n & 1);
    }
  }
  // The same sound with other steps (sinc_resampler.cc): a sinc of 32 places, worked out for every 32nd between two of them.
  function resampled(b, rate) {
    const N = 32, step = b.sampleRate / rate, close = (step > 1 ? 1 / step : 1) * .9, kernel = new Float32Array(N * (N + 1));
    for (let k = 0; k <= N; k++) for (let i = 0; i < N; i++) { const s = close * Math.PI * (i - N / 2 - k / N), x = (i - k / N) / N; kernel[k * N + i] = (s ? Math.sin(s) / s : 1) * close * (.42 - .5 * Math.cos(2 * Math.PI * x) + .08 * Math.cos(4 * Math.PI * x)); }
    const length = Math.trunc(b.length / step), $sides = b.$sides.map((from) => {
      const all = new Float32Array(b.length + 2 * N), out = new Float32Array(length); all.set(from, N / 2);
      for (let i = 0; i < length; i++) { const at = i * step, whole = Math.trunc(at), part = (at - whole) * N, k = Math.trunc(part), more = part - k; let p = 0, q = 0; for (let j = 0, a = k * N; j < N; j++, a++) { p += all[whole + j] * kernel[a]; q += all[whole + j] * kernel[a + N]; } out[i] = (1 - more) * p + more * q; }
      return out; });
    return { numberOfChannels: b.numberOfChannels, length, sampleRate: rate, $sides };
  }
  for (const Kind of [GainNode, ConstantSourceNode, StereoPannerNode, DynamicsCompressorNode, OscillatorNode, AudioBufferSourceNode, BiquadFilterNode, ConvolverNode, WaveShaperNode, AnalyserNode]) BaseAudioContext.prototype[{ AudioBufferSourceNode: "createBufferSource", ConstantSourceNode: "createConstantSource" }[Kind.name] ?? `create${Kind.name.replace(/Node$/, "")}`] = function () { return new Kind(this); };
  for (const k of ["createPanner", "createScriptProcessor"]) BaseAudioContext.prototype[k] = () => missing("sound", k);
  Object.defineProperty(BaseAudioContext.prototype, "audioWorklet", { get: () => missing("sound", "audioWorklet") }); Object.defineProperty(BaseAudioContext.prototype, "listener", { get: () => missing("sound", "listener") });

  class OfflineAudioContext extends BaseAudioContext {
    constructor(sides, length, rate) { if (typeof sides === "object") ({ numberOfChannels: sides = 1, length, sampleRate: rate } = sides); length = Math.trunc(length); if (!(sides > 0 && sides <= 32 && length > 0 && rate >= 3000 && rate <= 768000)) throw wrongly("NotSupportedError", `Failed to construct 'OfflineAudioContext': ${sides} channels, ${length} frames, ${rate} Hz`); super(sides, rate); this.length = length; }
    // stage.js stops it once a second as a sign of life. Here the sound is made in one go, so that never comes.
    suspend() { return new Promise(() => {}); } resume() { missing("sound", "resume"); }
    async startRendering() {
      // stage.js itself waits for this one, and no script of the page: the video's frames may be drawn meanwhile.
      const alone = /stage\.js/.test(new Error().stack.split("\n")[1] ?? "");
      if (this.state !== "suspended") throw wrongly("InvalidStateError", "cannot call startRendering more than once"); this.state = "running";
      const numbers = new Map(), wires = [], sides = new Map(), nodes = [], find = (n) => { if (!numbers.has(n)) { numbers.set(n, nodes.length); nodes.push(n); } return numbers.get(n); }, side = (s) => { if (!sides.has(s)) sides.set(s, sides.size); return sides.get(s); };
      find(this.destination); for (let i = 0; i < nodes.length; i++) { const n = nodes[i]; n.$from.forEach((list, into) => { for (const [from, out] of list) wires.push(find(from), out, i, into); }); n.$settings.forEach((p, k) => { for (const [from, out] of p.$from) wires.push(find(from), out, i, 100 + k); }); }
      const list = [this.length, this.destination.$count, this.sampleRate, nodes.length], put = (all) => { list.push(all.length); for (const v of all) list.push(v); };
      for (const n of nodes) {
        list.push(n.$kind, n.numberOfInputs, n.numberOfOutputs, n.$count, ["max", "clamped-max", "explicit"].indexOf(n.$mode), +(n.$way === "discrete"), n.$settings.length);
        for (const p of n.$settings) { list.push(+(p.$rate === "k-rate"), p.$value, p.minValue, p.maxValue, p.$events.length); for (const e of p.$events) { list.push(kinds[e.kind], e.value, e.time, e.more); put(e.curve); } }
        put(n.$more(side));
      }
      list.push(wires.length / 4); for (const w of wires) list.push(w);
      const all = native.sound(Float64Array.from(list), [...sides.keys()], alone) ?? await new Promise((done) => { window.__sounded = done; }), $sides = Array.from({ length: this.destination.$count }, (_, c) => all.subarray(c * this.length, (c + 1) * this.length));
      this.state = "closed"; this.currentTime = Math.ceil(this.length / 128) * 128 / this.sampleRate; const made = new AudioBuffer({ numberOfChannels: $sides.length, length: this.length, sampleRate: this.sampleRate, $sides });
      const e = new Event("complete"); e.renderedBuffer = made; this.dispatchEvent(e); return made;
    }
  }
  const none = (name) => ({ [name]: class { constructor() { missing("sound", name); } } })[name];
  Object.assign(window, { AudioBuffer, AudioParam, AudioNode, AudioScheduledSourceNode, GainNode, ChannelMergerNode, ChannelSplitterNode, ConstantSourceNode, StereoPannerNode, DynamicsCompressorNode, PeriodicWave, OscillatorNode, AudioBufferSourceNode, BiquadFilterNode, IIRFilterNode, ConvolverNode, WaveShaperNode, DelayNode, AnalyserNode, AudioDestinationNode, BaseAudioContext, OfflineAudioContext, AudioContext: none("AudioContext"), PannerNode: none("PannerNode"), AudioWorkletNode: none("AudioWorkletNode"), Audio: none("Audio") });
  let voice = null; inside.voice = () => voice ??= native.voice();
})();
