// WebGL 1 and 2 on the native side's ANGLE, which is the code Chrome uses: here is only what Blink adds to it, which is objects,
// arrays of any kind, pictures as textures, and a canvas behind framebuffer 0. The canvas's own rows run from the bottom up.
(() => {
  const window = globalThis, { names, only2, kinds, extensions, in1, in2, functions1 } = window.__gl, native = window.native.gl, N = names;
  const { refuse, missing, frames } = window.__inside;

  // ---- Functions: how a page gives their arguments ----
  // i a whole number, yes or no. f a fraction. o a place in a buffer. s a text. Capitals are objects: B buffer, F framebuffer, P program,
  // Q query, R renderbuffer, M sampler, S shader, T texture, X transform feedback, A vertex array, U place of a uniform. After >: what comes back.
  const PLAIN = `activeTexture i, attachShader PS, beginQuery iQ, beginTransformFeedback i, bindAttribLocation Pis, bindBuffer iB, bindBufferBase iiB, bindBufferRange iiBoo,
    bindRenderbuffer iR, bindSampler iM, bindTexture iT, bindTransformFeedback iX, bindVertexArray A, blendColor ffff, blendEquation i, blendEquationSeparate ii, blendFunc ii,
    blendFuncSeparate iiii, checkFramebufferStatus i>u, clearColor ffff, clearStencil i, compileShader S, copyBufferSubData iiooo, cullFace i, depthFunc i, depthMask i, detachShader PS,
    disable i, disableVertexAttribArray i, enable i, enableVertexAttribArray i, endQuery i, endTransformFeedback, finish, flush, framebufferRenderbuffer iiiR, framebufferTexture2D iiiTi,
    framebufferTextureLayer iiTii, frontFace i, generateMipmap i, getAttribLocation Ps>i, getFragDataLocation Ps>i, getUniformBlockIndex Ps>u, hint ii, isEnabled i>b, lineWidth f, linkProgram P,
    pauseTransformFeedback, polygonOffset ff, renderbufferStorage iiii, renderbufferStorageMultisample iiiii, resumeTransformFeedback, sampleCoverage fi, samplerParameterf Mif, samplerParameteri Mii,
    scissor iiii, stencilFunc iii, stencilFuncSeparate iiii, stencilMask i, stencilMaskSeparate ii, stencilOp iii, stencilOpSeparate iiii, texParameterf iif, texParameteri iii, texStorage2D iiiii,
    texStorage3D iiiiii, uniformBlockBinding Pii, useProgram P, validateProgram P, vertexAttribDivisor ii, vertexAttribI4i iiiii, vertexAttribI4ui iiiii, vertexAttribIPointer iiiio,
    vertexAttribPointer iiiiio, viewport iiii, vertexAttrib1f if, vertexAttrib2f iff, vertexAttrib3f ifff, vertexAttrib4f iffff, uniform1f Uf, uniform2f Uff, uniform3f Ufff, uniform4f Uffff, uniform1i Ui, uniform2i Uii,
    uniform3i Uiii, uniform4i Uiiii, uniform1ui Ui, uniform2ui Uii, uniform3ui Uiii, uniform4ui Uiiii`;
  // These change the canvas if framebuffer 0 is the one in use, or read it.
  const DRAWS = "clear i, drawArrays iii, drawArraysInstanced iiii, drawElements iiio, drawElementsInstanced iiioi, drawRangeElements iiiiio", READS = "copyTexImage2D iiiiiiii, copyTexSubImage2D iiiiiiii, copyTexSubImage3D iiiiiiiii";
  const CLASS = { B: "Buffer", F: "Framebuffer", P: "Program", Q: "Query", R: "Renderbuffer", M: "Sampler", S: "Shader", T: "Texture", X: "TransformFeedback", A: "VertexArrayObject", Y: "Sync" };
  const MANY = { B: "Buffers", F: "Framebuffers", Q: "Queries", R: "Renderbuffers", M: "Samplers", T: "Textures", X: "TransformFeedbacks", A: "VertexArrays" };
  const of = {};
  for (const [k, name] of Object.entries(CLASS)) of[k] = window[`WebGL${name}`] = { [`WebGL${name}`]: class { constructor(id) { this.id = id; } } }[`WebGL${name}`];
  const Place = window.WebGLUniformLocation = class WebGLUniformLocation { constructor(id, name) { this.id = id; this.name = name; } };
  const Info = window.WebGLActiveInfo = class WebGLActiveInfo { constructor(name, size, type) { Object.assign(this, { name, size, type }); } };

  const made = new Map();
  // GL's own function, found when it is first needed.
  const C = (name, what = "", back = "") => { let f = made.get(name); if (!f) { f = native.call(name, what, back); if (!f) missing(name, "the Mac's WebGL does not have it"); made.set(name, f); } return f; };
  const int = new Int32Array(4), fraction = new Float32Array(16), names1 = new Uint32Array(1), bytes = new Uint8Array(65536), wide = new BigInt64Array(1);
  const said = (n) => { let s = ""; for (let i = 0; i < n; i++) s += String.fromCharCode(bytes[i]); return decodeURIComponent(escape(s)); };
  const RENAMED = { clearDepth: "clearDepthf", depthRange: "depthRangef" };

  let here = null;
  class WebGL {
    constructor(canvas, version, asked = {}) {
      this.canvas = canvas; this.version = version;
      this.own = { alpha: asked.alpha ?? true, antialias: asked.antialias ?? true, depth: asked.depth ?? true, desynchronized: false, failIfMajorPerformanceCaveat: false, powerPreference: "default", premultipliedAlpha: asked.premultipliedAlpha ?? true, preserveDrawingBuffer: asked.preserveDrawingBuffer ?? false, stencil: asked.stencil ?? false, xrCompatible: false };
      this.id = frames.canvas(); this.context = native.context(version); if (this.context < 0) throw new Error("no WebGL"); here = this;
      this.objects = Object.fromEntries(Object.keys(CLASS).map((k) => [k, new Map()])); this.found = {};
      this.dirty = true; this.stale = false; this.draw = this.read = null; this.flip = this.multiply = false; this.mask = [true, true, true, true]; this.wrong = [];
      for (const name of ["GL_EXT_texture_format_BGRA8888", "GL_OES_EGL_image", ...(version < 2 ? ["GL_OES_rgb8_rgba8", "GL_ANGLE_framebuffer_multisample", "GL_ANGLE_framebuffer_blit"] : [])]) C("glRequestExtensionANGLE", "s")(name);
      this.size(); C("glViewport", "iiii")(0, 0, canvas.width, canvas.height); C("glScissor", "iiii")(0, 0, canvas.width, canvas.height);
    }
    use() { if (here !== this) { here = this; native.use(this.context); } }
    get drawingBufferWidth() { return this.canvas.width; } get drawingBufferHeight() { return this.canvas.height; }
    get drawingBufferFormat() { return this.own.alpha ? N.RGBA8 : N.RGB8; } get drawingBufferColorSpace() { return "srgb"; } set drawingBufferColorSpace(v) { if (v !== "srgb") refuse("drawingBufferColorSpace", v); }
    get unpackColorSpace() { return "srgb"; } set unpackColorSpace(v) { if (v !== "srgb") refuse("unpackColorSpace", v); }

    // Framebuffer 0, with smoothing four samples a pixel. What others read is a copy of it, so that it can change while they still have to.
    size() {
      this.use(); this.before(); const { width: w, height: h } = this.canvas, gen = C("glGenFramebuffers", "ip"), ren = C("glGenRenderbuffers", "ip"), one = (f) => { f(1, names1); return names1[0]; };
      const old = [N.FRAMEBUFFER_BINDING, N.READ_FRAMEBUFFER_BINDING, N.RENDERBUFFER_BINDING].map((n, i) => i === 1 && this.version < 2 ? 0 : this.int(n)), bind = C("glBindFramebuffer", "ii"), hold = C("glBindRenderbuffer", "ii"), attach = C("glFramebufferRenderbuffer", "iiii");
      this.final ??= one(gen); this.drawn ??= one(gen);
      native.canvas(this.id, w, h); bind(N.FRAMEBUFFER, this.final); C("glFramebufferTexture2D", "iiiii")(N.FRAMEBUFFER, N.COLOR_ATTACHMENT0, N.TEXTURE_2D, native.texture(this.id), 0);
      const store = (form) => this.own.antialias ? this.version < 2 ? C("glRenderbufferStorageMultisampleANGLE", "iiiii")(N.RENDERBUFFER, 4, form, w, h) : C("glRenderbufferStorageMultisample", "iiiii")(N.RENDERBUFFER, 4, form, w, h) : C("glRenderbufferStorage", "iiii")(N.RENDERBUFFER, form, w, h);
      bind(N.FRAMEBUFFER, this.drawn);
      hold(N.RENDERBUFFER, this.samples ??= one(ren)); store(N.RGBA8); attach(N.FRAMEBUFFER, N.COLOR_ATTACHMENT0, N.RENDERBUFFER, this.samples);
      if (this.own.depth || this.own.stencil) { hold(N.RENDERBUFFER, this.depths ??= one(ren)); store(this.own.stencil ? 0x88F0 /* DEPTH24_STENCIL8 */ : N.DEPTH_COMPONENT24); attach(N.FRAMEBUFFER, this.own.stencil ? N.DEPTH_STENCIL_ATTACHMENT : N.DEPTH_ATTACHMENT, N.RENDERBUFFER, this.depths); }
      const state = C("glCheckFramebufferStatus", "i", "u")(N.FRAMEBUFFER); if (state !== N.FRAMEBUFFER_COMPLETE) missing("webgl", `a canvas of ${w} x ${h}: framebuffer ${state}`);
      this.blank(); bind(N.FRAMEBUFFER, old[0] || this.drawn); if (this.version > 1) bind(N.READ_FRAMEBUFFER, old[1] || this.drawn); hold(N.RENDERBUFFER, old[2]); this.dirty = true;
    }
    reset() { this.size(); }
    // Empties framebuffer 0, whatever the page has set.
    blank() {
      const g = (n, ...a) => C(`gl${n}`, a.map(() => "i").join(""))(...a), on = C("glIsEnabled", "i", "b")(N.SCISSOR_TEST), colour = this.list(N.COLOR_CLEAR_VALUE, 4), [deep, mask, stencil, low] = [this.fraction(N.DEPTH_CLEAR_VALUE), this.int(N.DEPTH_WRITEMASK), this.int(N.STENCIL_CLEAR_VALUE), this.int(N.STENCIL_WRITEMASK)];
      if (on) g("Disable", N.SCISSOR_TEST); g("ColorMask", 1, 1, 1, 1); g("DepthMask", 1); g("StencilMask", -1); g("ClearStencil", 0); C("glClearDepthf", "f")(1); C("glClearColor", "ffff")(0, 0, 0, this.own.alpha ? 0 : 1);
      g("Clear", N.COLOR_BUFFER_BIT | N.DEPTH_BUFFER_BIT | N.STENCIL_BUFFER_BIT);
      if (on) g("Enable", N.SCISSOR_TEST); g("DepthMask", mask); g("StencilMask", low); g("ClearStencil", stencil); C("glClearDepthf", "f")(deep); C("glClearColor", "ffff")(...colour); this.masks();
    }
    // Without alpha the canvas is solid, whatever is drawn.
    masks() { const m = this.mask; C("glColorMask", "iiii")(m[0], m[1], m[2], m[3] && (this.own.alpha || !!this.draw)); }
    // Who has still to read the canvas reads it now, before it changes.
    before() {
      // What was sent off since it was given out has read it already.
      if (this.given !== undefined) { const waits = frames.waits(this.id), open = waits || this.given === native.sent(); if (waits) frames.send(); this.given = undefined; native.after(open); }
    }
    change() {
      if (this.draw) return;
      if (this.stale) { this.stale = false; const read = this.version > 1 ? this.int(N.READ_FRAMEBUFFER_BINDING) : 0; C("glBindFramebuffer", "ii")(N.FRAMEBUFFER, this.drawn); this.blank(); if (this.version > 1) C("glBindFramebuffer", "ii")(N.READ_FRAMEBUFFER, read); }
      this.dirty = true;
    }
    // The canvas's texture as it is now.
    settle() {
      const bind = C("glBindFramebuffer", "ii"), [draw, read] = this.version > 1 ? [this.int(N.DRAW_FRAMEBUFFER_BINDING), this.int(N.READ_FRAMEBUFFER_BINDING)] : [this.int(N.FRAMEBUFFER_BINDING), 0], { width: w, height: h } = this.canvas, cut = C("glIsEnabled", "i", "b")(N.SCISSOR_TEST);
      if (cut) C("glDisable", "i")(N.SCISSOR_TEST); bind(N.READ_FRAMEBUFFER, this.drawn); bind(N.DRAW_FRAMEBUFFER, this.final); C(this.version > 1 ? "glBlitFramebuffer" : "glBlitFramebufferANGLE", "iiiiiiiiii")(0, 0, w, h, 0, 0, w, h, N.COLOR_BUFFER_BIT, N.NEAREST);
      if (this.version > 1) { bind(N.DRAW_FRAMEBUFFER, draw); bind(N.READ_FRAMEBUFFER, read); } else bind(N.FRAMEBUFFER, draw); if (cut) C("glEnable", "i")(N.SCISSOR_TEST);
    }
    flush_() { if (this.dirty) { this.use(); this.before(); this.settle(); native.before(); this.dirty = false; } this.given = native.sent(); }
    // Somebody is about to draw this canvas.
    give(reader) { this.flush_(); if (reader) frames.use(reader, this.id); }
    shown() { if (!this.own.preserveDrawingBuffer) this.stale = true; }
    get high() { return this.canvas.height; }
    get how() { return 1 | (this.own.alpha ? 0 : 2) | (this.own.premultipliedAlpha || !this.own.alpha ? 0 : 4); }

    // ---- Asking ----
    int(n) { C("glGetIntegerv", "ip")(n, int); return int[0]; }
    fraction(n) { C("glGetFloatv", "ip")(n, fraction); return fraction[0]; }
    list(n, k) { C("glGetFloatv", "ip")(n, fraction); return [...fraction.subarray(0, k)]; }
    object(kind, id) { return this.objects[kind].get(id) ?? null; }
    getParameter(n) {
      this.use();
      const bound = BOUND[n]; if (bound) { const id = this.int(n); return bound === "F" && (id === this.drawn || id === this.final) ? null : this.object(bound, id); }
      const kind = KIND.get(n);
      switch (kind) {
        case "F": { const k = n === N.BLEND_COLOR || n === N.COLOR_CLEAR_VALUE ? 4 : 2; return new Float32Array(this.list(n, k)); }
        case "I": { C("glGetIntegerv", "ip")(n, int); return n === N.MAX_VIEWPORT_DIMS ? int.slice(0, 2) : int.slice(); }
        case "B": return [...this.mask];
        case "U": return new Uint32Array(this.formats ?? []);
        case "f": return this.fraction(n);
        case "s": return n === N.VENDOR ? "WebKit" : n === N.RENDERER ? "WebKit WebGL" : n === N.VERSION ? this.version > 1 ? "WebGL 2.0 (OpenGL ES 3.0 Chromium)" : "WebGL 1.0 (OpenGL ES 2.0 Chromium)" : this.version > 1 ? "WebGL GLSL ES 3.00 (OpenGL ES GLSL ES 3.0 Chromium)" : "WebGL GLSL ES 1.0 (OpenGL ES GLSL ES 1.0 Chromium)";
        case "b": if (n === N.UNPACK_FLIP_Y_WEBGL) return this.flip; if (n === N.UNPACK_PREMULTIPLY_ALPHA_WEBGL) return this.multiply; return this.int(n) !== 0;
      }
      if (n === N.UNPACK_COLORSPACE_CONVERSION_WEBGL) return N.BROWSER_DEFAULT_WEBGL; if (n === N.MAX_CLIENT_WAIT_TIMEOUT_WEBGL) return 0;
      if (n === 37445) return native.named?.(7936) ?? "Google Inc. (Apple)"; if (n === 37446) return native.named?.(7937) ?? "ANGLE (Apple, ANGLE Metal Renderer, Unspecified Version)";
      if (n === 34047) return this.fraction(n);
      if (n >= N.DRAW_BUFFER0 && n <= N.DRAW_BUFFER0 + 15 || n === N.READ_BUFFER) { const v = this.int(n); return v === N.COLOR_ATTACHMENT0 && !(n === N.READ_BUFFER ? this.read : this.draw) ? N.BACK : v; }
      if (n === N.MAX_ELEMENT_INDEX) { C("glGetInteger64v", "ip")(n, wide); return Number(wide[0]); }
      if (/STENCIL_.*MASK/.test(NAMED.get(n) ?? "")) return this.int(n) >>> 0;
      return this.int(n);
    }
    getIndexedParameter(n, i) { this.use(); if (n === N.UNIFORM_BUFFER_BINDING || n === N.TRANSFORM_FEEDBACK_BUFFER_BINDING) { C("glGetIntegeri_v", "iip")(n, i, int); return this.object("B", int[0]); } C("glGetInteger64i_v", "iip")(n, i, wide); return Number(wide[0]); }
    getError() { this.use(); return this.wrong.shift() ?? C("glGetError", "", "u")(); }
    getContextAttributes() { return { ...this.own }; }
    isContextLost() { return this.lost ?? false; }
    // What a page does when it is done with a canvas: its picture goes blank, and calls do nothing from now on.
    lose() {
      if (this.lost) return; this.before(); this.use(); C("glBindFramebuffer", "ii")(N.FRAMEBUFFER, this.final); C("glColorMask", "iiii")(1, 1, 1, 1); C("glDisable", "i")(N.SCISSOR_TEST); C("glClearColor", "ffff")(0, 0, 0, 0); C("glClear", "i")(N.COLOR_BUFFER_BIT); this.draw = null; this.given = undefined; this.dirty = this.lost = true; this.settle = () => {};
      const kept = new Set(["constructor", "isContextLost", "give", "lose", "use", "before", "settle", "change", "shown"]); for (const k of Object.getOwnPropertyNames(WebGL.prototype)) if (!kept.has(k) && typeof Object.getOwnPropertyDescriptor(WebGL.prototype, k).value === "function") this[k] = k === "getError" ? () => 0 : () => null; this.checkFramebufferStatus = () => N.FRAMEBUFFER_UNSUPPORTED;
    }
    getSupportedExtensions() { return [...(this.version > 1 ? in2 : in1)]; }
    getExtension(name) {
      const real = this.getSupportedExtensions().find((n) => n.toLowerCase() === String(name).toLowerCase()); if (!real) return null; if (this.found[real]) return this.found[real];
      this.use(); for (const one of ASK[real] ?? [real]) C("glRequestExtensionANGLE", "s")(`GL_${one}`);
      const e = { ...extensions[real] }, own = OWN[real]?.(this); if (own === null) { refuse("getExtension", real); return null; }
      if (own) Object.assign(e, own); if (/compressed_texture|texture_compression/.test(real)) this.formats = [...(this.formats ?? []), ...Object.values(extensions[real])];
      return this.found[real] = e;
    }

    // ---- Objects ----
    createShader(kind) { this.use(); const s = this.keep("S", C("glCreateShader", "i", "u")(kind)); if (s) s.kind = kind; return s; }
    createProgram() { this.use(); return this.keep("P", C("glCreateProgram", "", "u")()); }
    keep(kind, id) { if (!id) return null; const o = new of[kind](id); this.objects[kind].set(id, o); return o; }
    deleteShader(s) { if (s) { this.use(); C("glDeleteShader", "i")(s.id); this.objects.S.delete(s.id); } }
    deleteProgram(p) { if (p) { this.use(); C("glDeleteProgram", "i")(p.id); this.objects.P.delete(p.id); } }
    shaderSource(s, text) { this.use(); s.source = String(text); C("glShaderSource", "iiSp")(s.id, 1, s.source, 0); }
    getShaderSource(s) { return s.source ?? ""; }
    getAttachedShaders(p) { this.use(); const a = new Uint32Array(8); C("glGetAttachedShaders", "iipp")(p.id, 8, int, a); return [...a.subarray(0, int[0])].map((id) => this.object("S", id)); }
    getShaderParameter(s, n) { this.use(); C("glGetShaderiv", "iip")(s.id, n, int); return n === N.SHADER_TYPE ? int[0] : int[0] !== 0; }
    getProgramParameter(p, n) { this.use(); C("glGetProgramiv", "iip")(p.id, n, int); return [N.DELETE_STATUS, N.LINK_STATUS, N.VALIDATE_STATUS].includes(n) || n === 37297 ? int[0] !== 0 : int[0]; }
    getShaderInfoLog(s) { this.use(); C("glGetShaderInfoLog", "iipp")(s.id, bytes.length, int, bytes); return said(int[0]); }
    getProgramInfoLog(p) { this.use(); C("glGetProgramInfoLog", "iipp")(p.id, bytes.length, int, bytes); return said(int[0]); }
    getShaderPrecisionFormat(kind, how) { this.use(); C("glGetShaderPrecisionFormat", "iipp")(kind, how, int, int.subarray(2)); return { rangeMin: int[0], rangeMax: int[1], precision: int[2] }; }
    getActiveUniform(p, i) { this.use(); C("glGetActiveUniform", "iiipppp")(p.id, i, 1024, int, int.subarray(1), int.subarray(2), bytes); return new Info(said(int[0]), int[1], int[2]); }
    getActiveAttrib(p, i) { this.use(); C("glGetActiveAttrib", "iiipppp")(p.id, i, 1024, int, int.subarray(1), int.subarray(2), bytes); return new Info(said(int[0]), int[1], int[2]); }
    getUniformLocation(p, name) { this.use(); const id = C("glGetUniformLocation", "is", "i")(p.id, name); return id < 0 ? null : new Place(id, name); }
    getUniformIndices(p, list) { this.use(); const a = new Uint32Array(list.length); C("glGetUniformIndices", "iiLp")(p.id, list.length, list.join("\n"), a); return [...a]; }
    getActiveUniforms(p, list, n) { this.use(); const a = new Int32Array(list.length); C("glGetActiveUniformsiv", "iipip")(p.id, list.length, new Uint32Array(list), n, a); return [...a].map((v) => n === N.UNIFORM_IS_ROW_MAJOR ? !!v : v); }
    getActiveUniformBlockName(p, i) { this.use(); C("glGetActiveUniformBlockName", "iiipp")(p.id, i, 1024, int, bytes); return said(int[0]); }
    getActiveUniformBlockParameter(p, i, n) { this.use(); const f = C("glGetActiveUniformBlockiv", "iiip"); if (n === N.UNIFORM_BLOCK_ACTIVE_UNIFORM_INDICES) { f(p.id, i, N.UNIFORM_BLOCK_ACTIVE_UNIFORMS, int); const a = new Uint32Array(int[0]); f(p.id, i, n, a); return a; } f(p.id, i, n, int); return n === N.UNIFORM_BLOCK_REFERENCED_BY_VERTEX_SHADER || n === N.UNIFORM_BLOCK_REFERENCED_BY_FRAGMENT_SHADER ? !!int[0] : int[0]; }
    transformFeedbackVaryings(p, list, how) { this.use(); C("glTransformFeedbackVaryings", "iiLi")(p.id, list.length, list.join("\n"), how); }
    getTransformFeedbackVarying(p, i) { this.use(); C("glGetTransformFeedbackVarying", "iiipppp")(p.id, i, 1024, int, int.subarray(1), int.subarray(2), bytes); return new Info(said(int[0]), int[1], int[2]); }
    getUniform(p, at) {
      this.use(); const count = this.getProgramParameter(p, N.ACTIVE_UNIFORMS), plain = at.name.replace(/\[\d+\]$/, ""); let type = 0;
      for (let i = 0; i < count; i++) { const u = this.getActiveUniform(p, i); if (u.name.replace(/\[0\]$/, "") === plain) type = u.type; }
      const name = NAMED.get(type) ?? "", [, wide, high = wide] = /MAT(\d)(?:x(\d))?/.exec(name) ?? [], size = wide ? wide * high : +(/VEC(\d)/.exec(name)?.[1] ?? 1);
      if (/^FLOAT/.test(name)) { const a = new Float32Array(16); C("glGetUniformfv", "iip")(p.id, at.id, a); return size > 1 ? a.slice(0, size) : a[0]; }
      const unsigned = /^UNSIGNED/.test(name), a = new (unsigned ? Uint32Array : Int32Array)(4); C(unsigned ? "glGetUniformuiv" : "glGetUniformiv", "iip")(p.id, at.id, a);
      if (/^BOOL/.test(name)) return size > 1 ? [...a.slice(0, size)].map(Boolean) : !!a[0]; return size > 1 ? a.slice(0, size) : a[0];
    }
    getVertexAttrib(i, n) { this.use(); if (n === N.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) { C("glGetVertexAttribiv", "iip")(i, n, int); return this.object("B", int[0]); } if (n === N.CURRENT_VERTEX_ATTRIB) { const a = new Float32Array(4); C("glGetVertexAttribfv", "iip")(i, n, a); return a; } C("glGetVertexAttribiv", "iip")(i, n, int); return [N.VERTEX_ATTRIB_ARRAY_ENABLED, N.VERTEX_ATTRIB_ARRAY_NORMALIZED, N.VERTEX_ATTRIB_ARRAY_INTEGER].includes(n) ? !!int[0] : int[0]; }
    getVertexAttribOffset(i, n) { this.use(); C("glGetVertexAttribPointerv", "iip")(i, n, wide); return Number(wide[0]); }
    getBufferParameter(t, n) { this.use(); C("glGetBufferParameteriv", "iip")(t, n, int); return int[0]; }
    getRenderbufferParameter(t, n) { this.use(); C("glGetRenderbufferParameteriv", "iip")(t, n, int); return int[0]; }
    getTexParameter(t, n) { this.use(); if ([N.TEXTURE_MAX_LOD, N.TEXTURE_MIN_LOD, 34046].includes(n)) { C("glGetTexParameterfv", "iip")(t, n, fraction); return fraction[0]; } C("glGetTexParameteriv", "iip")(t, n, int); return n === N.TEXTURE_IMMUTABLE_FORMAT ? !!int[0] : int[0]; }
    getSamplerParameter(s, n) { this.use(); if ([N.TEXTURE_MAX_LOD, N.TEXTURE_MIN_LOD, 34046].includes(n)) { C("glGetSamplerParameterfv", "iip")(s.id, n, fraction); return fraction[0]; } C("glGetSamplerParameteriv", "iip")(s.id, n, int); return int[0]; }
    getInternalformatParameter(t, form, n) { this.use(); C("glGetInternalformativ", "iiiip")(t, form, N.NUM_SAMPLE_COUNTS ?? 0x9380, 1, int); const a = new Int32Array(int[0]); C("glGetInternalformativ", "iiiip")(t, form, n, a.length, a); return a; }
    getFramebufferAttachmentParameter(t, a, n) { this.use(); const own = t === N.READ_FRAMEBUFFER ? !this.read : !this.draw; C("glGetFramebufferAttachmentParameteriv", "iiip")(t, own && a === N.BACK ? N.COLOR_ATTACHMENT0 : a, n, int); const v = int[0]; if (n === N.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE && own && v) return N.FRAMEBUFFER_DEFAULT; if (n !== N.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME) return v; C("glGetFramebufferAttachmentParameteriv", "iiip")(t, a, N.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE, int); return this.object(int[0] === N.TEXTURE ? "T" : "R", v); }
    getQuery(t, n) { this.use(); C("glGetQueryiv", "iip")(t, n, int); return this.object("Q", int[0]); }
    getQueryParameter(q, n) { this.use(); C("glGetQueryObjectuiv", "iip")(q.id, n, int); return n === N.QUERY_RESULT_AVAILABLE ? !!int[0] : int[0]; }
    fenceSync(a, b) { this.use(); return this.keep("Y", C("glFenceSync", "ii", "p")(a, b)); }
    deleteSync(s) { if (s) { this.use(); C("glDeleteSync", "p")(s.id); this.objects.Y.delete(s.id); } }
    clientWaitSync(s, how, time) { this.use(); return C("glClientWaitSync", "pip", "u")(s.id, how, Math.max(0, time)); }
    waitSync(s, how, time) { this.use(); C("glWaitSync", "pip")(s.id, how, time); }
    getSyncParameter(s, n) { this.use(); C("glGetSynciv", "piipp")(s.id, n, 1, int, int.subarray(1)); return int[1]; }

    // ---- Framebuffers: null is the canvas ----
    bindFramebuffer(t, f) {
      this.use(); C("glBindFramebuffer", "ii")(t, f ? f.id : this.drawn);
      if (t !== N.READ_FRAMEBUFFER) { const was = !!this.draw; this.draw = f ?? null; if (!this.own.alpha && was !== !!this.draw) this.masks(); } if (t !== N.DRAW_FRAMEBUFFER) this.read = f ?? null;
    }
    colorMask(r, g, b, a) { this.use(); this.mask = [!!r, !!g, !!b, !!a]; this.masks(); }
    #own(list, mine) { return mine ? [...list].map((v) => v === N.BACK || v === N.COLOR ? N.COLOR_ATTACHMENT0 : v === N.DEPTH ? N.DEPTH_ATTACHMENT : v === N.STENCIL ? N.STENCIL_ATTACHMENT : v) : [...list]; }
    drawBuffers(list) { this.use(); C("glDrawBuffers", "ip")(list.length, new Uint32Array(this.#own(list, !this.draw))); }
    readBuffer(v) { this.use(); C("glReadBuffer", "i")(this.#own([v], !this.read)[0]); }
    invalidateFramebuffer(t, list) { this.use(); C("glInvalidateFramebuffer", "iip")(t, list.length, new Uint32Array(this.#own(list, t === N.READ_FRAMEBUFFER ? !this.read : !this.draw))); }
    invalidateSubFramebuffer(t, list, x, y, w, h) { this.use(); C("glInvalidateSubFramebuffer", "iipiiii")(t, list.length, new Uint32Array(this.#own(list, t === N.READ_FRAMEBUFFER ? !this.read : !this.draw)), x, y, w, h); }
    blitFramebuffer(...a) { this.use(); this.change(); this.#seen(() => C("glBlitFramebuffer", "iiiiiiiiii")(...a)); }
    // Reading from a canvas with four samples a pixel means reading their mean.
    #seen(f) { if (this.read || !this.own.antialias) return f(); if (this.dirty) { this.before(); this.settle(); } const t = this.version > 1 ? N.READ_FRAMEBUFFER : N.FRAMEBUFFER, bind = C("glBindFramebuffer", "ii"); bind(t, this.final); const out = f(); bind(t, this.drawn); return out; }
    clearBufferfv(b, i, v, from = 0) { this.use(); this.change(); C("glClearBufferfv", "iip")(b, i, array(Float32Array, v, from)); }
    clearBufferiv(b, i, v, from = 0) { this.use(); this.change(); C("glClearBufferiv", "iip")(b, i, array(Int32Array, v, from)); }
    clearBufferuiv(b, i, v, from = 0) { this.use(); this.change(); C("glClearBufferuiv", "iip")(b, i, array(Uint32Array, v, from)); }
    clearBufferfi(b, i, deep, low) { this.use(); this.change(); C("glClearBufferfi", "iifi")(b, i, deep, low); }
    clearDepth(v) { this.use(); C("glClearDepthf", "f")(v); } depthRange(a, b) { this.use(); C("glDepthRangef", "ff")(a, b); }
    renderbufferStorage(t, form, w, h) { this.use(); C("glRenderbufferStorage", "iiii")(t, form === N.DEPTH_STENCIL ? 0x88F0 : form, w, h); }

    // ---- Buffers and pixels ----
    bufferData(t, data, how, from = 0, n) { this.use(); const f = C("glBufferData", "iopi".replace("o", "p")); if (typeof data === "number") return f(t, data, 0, how); if (data === null) return; const a = view(data, from, n); f(t, a.byteLength, a, how); }
    bufferSubData(t, at, data, from = 0, n) { this.use(); const a = view(data, from, n); C("glBufferSubData", "ippp")(t, at, a.byteLength, a); }
    getBufferSubData(t, at, into, from = 0, n) { this.use(); native.look(t, at, view(into, from, n)); }
    readPixels(x, y, w, h, form, type, into, from = 0) {
      this.use();
      // From the canvas itself: its texture may lie where only the chip can read, which ANGLE cannot tell.
      if (!this.read && typeof into !== "number" && form === N.RGBA && type === N.UNSIGNED_BYTE) { this.before(); this.settle(); native.before(); const out = view(into, from); window.native.read(this.id, x, y, w, h, out, 0); if (!this.own.alpha) for (let i = 3; i < w * h * 4; i += 4) out[i] = 255; return; }
      if (!this.read) missing("readPixels", "of the canvas itself in another form"); this.#seen(() => C("glReadPixels", "iiiiiip")(x, y, w, h, form, type, typeof into === "number" ? into : view(into, from)));
    }
    pixelStorei(n, v) { this.use(); if (n === N.UNPACK_FLIP_Y_WEBGL) this.flip = !!v; else if (n === N.UNPACK_PREMULTIPLY_ALPHA_WEBGL) this.multiply = !!v; else if (n !== N.UNPACK_COLORSPACE_CONVERSION_WEBGL) C("glPixelStorei", "ii")(n, v); }

    // A picture that lies on the chip goes there without leaving it. Gives false if it has to be sent as numbers.
    #copy(t, level, form, type, from, sub) {
      const p = frames.picture(from); if (!p || type !== N.UNSIGNED_BYTE || !COPIED.has(form)) return false;
      p.give(); this.use(); const source = native.texture(p.id), face = t >= N.TEXTURE_CUBE_MAP_POSITIVE_X && t <= N.TEXTURE_CUBE_MAP_NEGATIVE_Z, to = this.int(face ? N.TEXTURE_BINDING_CUBE_MAP : N.TEXTURE_BINDING_2D); native.after(true);
      const flip = this.flip !== !!(p.how & 1), solid = p.how & 2, loose = p.how & 4, more = this.multiply && loose && !solid, less = !this.multiply && !loose && !solid;
      if (sub) C("glCopySubTextureCHROMIUM", "iiiiiiiiiiibbb")(source, 0, t, to, level, ...sub, flip, more, less); else C("glCopyTextureCHROMIUM", "iiiiiiibbb")(source, 0, t, to, level, form, type, flip, more, less);
      p.taken(); native.before(); return true;
    }
    // Numbers for a texture, laid as the page asks: rows upside down, colours multiplied by alpha.
    #numbers(data, w, h, form, type, from = 0) {
      const a = view(data, from); if (!this.flip && !this.multiply) return a;
      const per = SIZES[form] ?? 4, wide = data.BYTES_PER_ELEMENT ?? 1, packed = [N.UNSIGNED_SHORT_5_6_5, N.UNSIGNED_SHORT_4_4_4_4, N.UNSIGNED_SHORT_5_5_5_1].includes(type), align = this.int(N.UNPACK_ALIGNMENT);
      if (packed || this.version > 1 && (this.int(N.UNPACK_ROW_LENGTH) || this.int(N.UNPACK_SKIP_ROWS) || this.int(N.UNPACK_SKIP_PIXELS))) missing("texImage2D", "numbers turned or multiplied that are packed or lie in a larger picture");
      const row = Math.ceil(w * per * wide / align) * align / wide, out = new a.constructor(row * h);
      for (let y = 0; y < h; y++) { const line = a.subarray(y * row, y * row + w * per), at = (this.flip ? h - 1 - y : y) * row; out.set(line, at); if (this.multiply && (per === 4 || form === N.LUMINANCE_ALPHA)) { const top = wide === 1 ? 255 : 1; for (let i = at; i < at + w * per; i += per) for (let k = 0; k < per - 1; k++) out[i + k] = top === 255 ? Math.trunc(out[i + k] * out[i + per - 1] / 255 + .5) : out[i + k] * out[i + per - 1]; } }
      return out;
    }
    // The same for a picture that has to go as numbers: its colours as bytes, then the kind of number the texture wants.
    #sent(from, form, type) {
      const { data, width: w, height: h, multiplied } = frames.pixels(from, this.multiply), per = SIZES[form] ?? missing("texImage2D", `the format ${form}`), whole = INTEGER.has(form), pick = form === N.ALPHA ? [3] : form === N.LUMINANCE_ALPHA ? [0, 3] : [0, 1, 2, 3].slice(0, per), out = new Uint8Array(w * h * per);
      for (let y = 0; y < h; y++) for (let x = 0, i = y * w * 4, o = (this.flip ? h - 1 - y : y) * w * per; x < w; x++, i += 4) for (const k of pick) out[o++] = this.multiply && !multiplied && k < 3 ? Math.trunc(data[i + k] * data[i + 3] / 255 + .5) : data[i + k];
      if (type === N.UNSIGNED_BYTE) return [out, w, h]; if (type === N.FLOAT) return [Float32Array.from(out, (v) => v / 255), w, h]; if (type === N.HALF_FLOAT || type === 0x8D61) return [new Uint16Array(Float16Array.from(out, (v) => v / 255).buffer), w, h];
      const short = (f) => { const s = new Uint16Array(w * h); for (let i = 0; i < s.length; i++) s[i] = f(i * per); return s; };
      if (type === N.UNSIGNED_SHORT_5_6_5) return [short((i) => out[i] >> 3 << 11 | out[i + 1] >> 2 << 5 | out[i + 2] >> 3), w, h]; if (type === N.UNSIGNED_SHORT_4_4_4_4) return [short((i) => out[i] >> 4 << 12 | out[i + 1] >> 4 << 8 | out[i + 2] >> 4 << 4 | out[i + 3] >> 4), w, h]; if (type === N.UNSIGNED_SHORT_5_5_5_1) return [short((i) => out[i] >> 3 << 11 | out[i + 1] >> 3 << 6 | out[i + 2] >> 3 << 1 | out[i + 3] >> 7), w, h];
      return missing("texImage2D", `a picture as numbers of type ${type}${whole ? ", whole" : ""}`);
    }
    #tight(f) { const old = this.int(N.UNPACK_ALIGNMENT), set = C("glPixelStorei", "ii"); set(N.UNPACK_ALIGNMENT, 1); f(); set(N.UNPACK_ALIGNMENT, old); }
    // A bitmap goes as it was made, whatever the page asked for: neither turned nor multiplied (webgl_rendering_context_base.cc).
    #asked(from, f) { if (!(from instanceof window.ImageBitmap)) return f(); const { flip, multiply } = this; this.flip = false; this.multiply = !from.$plain; try { return f(); } finally { this.flip = flip; this.multiply = multiply; } }
    texImage2D(t, level, inner, ...r) { return this.#asked(r.length <= 3 ? r[2] : r[5], () => this.#image(t, level, inner, ...r)); }
    texSubImage2D(t, level, x, y, ...r) { return this.#asked(r.length <= 3 ? r[2] : r[4], () => this.#part(t, level, x, y, ...r)); }
    #image(t, level, inner, ...r) {
      this.use(); const all = C("glTexImage2D", "iiiiiiiip"), old = this.version < 2 && (this.found.OES_texture_float || this.found.WEBGL_color_buffer_float);
      // In the older WebGL a picture of 32-bit numbers can be drawn on only if its size is told, as Blink does.
      const f = (t, level, inner, w, h, border, form, type, data) => all(t, level, old && type === N.FLOAT ? { [N.RGBA]: 0x8814, [N.RGB]: 0x8815 }[inner] ?? inner : inner, w, h, border, form, type, data);
      if (r.length <= 3) { const [form, type, from] = r; if (this.#copy(t, level, inner, type, from)) return; const [data, w, h] = this.#sent(from, form, type); this.#tight(() => f(t, level, inner, w, h, 0, form, type, data)); return; }
      const [w, h, border, form, type, from = null, at] = r; if (picture(from)) { const [data] = this.#sent(from, form, type); this.#tight(() => f(t, level, inner, w, h, border, form, type, data)); return; }
      f(t, level, inner, w, h, border, form, type, from === null || typeof from === "number" ? from : this.#numbers(from, w, h, form, type, at));
    }
    #part(t, level, x, y, ...r) {
      this.use(); const f = C("glTexSubImage2D", "iiiiiiiip");
      if (r.length <= 3) { const [form, type, from] = r, p = frames.picture(from); if (p && this.#copy(t, level, form, type, from, [x, y, 0, 0, from.width, from.height])) return; const [data, w, h] = this.#sent(from, form, type); this.#tight(() => f(t, level, x, y, w, h, form, type, data)); return; }
      const [w, h, form, type, from, at] = r; if (picture(from)) { const [data] = this.#sent(from, form, type); this.#tight(() => f(t, level, x, y, w, h, form, type, data)); return; }
      f(t, level, x, y, w, h, form, type, typeof from === "number" ? from : this.#numbers(from, w, h, form, type, at));
    }
    texImage3D(t, level, inner, w, h, d, border, form, type, from = null, at = 0) { this.#asked(from, () => this.#image3(t, level, inner, w, h, d, border, form, type, from, at)); }
    #image3(t, level, inner, w, h, d, border, form, type, from, at) { this.use(); const f = C("glTexImage3D", "iiiiiiiiip"); if (picture(from)) { const [data] = this.#sent(from, form, type); return this.#tight(() => f(t, level, inner, w, h, d, border, form, type, data)); } if (from && typeof from !== "number" && (this.flip || this.multiply)) missing("texImage3D", "numbers turned or multiplied"); f(t, level, inner, w, h, d, border, form, type, from === null || typeof from === "number" ? from : view(from, at)); }
    texSubImage3D(t, level, x, y, z, w, h, d, form, type, from, at = 0) { this.#asked(from, () => this.#part3(t, level, x, y, z, w, h, d, form, type, from, at)); }
    #part3(t, level, x, y, z, w, h, d, form, type, from, at) { this.use(); const f = C("glTexSubImage3D", "iiiiiiiiiip"); if (picture(from)) { const [data] = this.#sent(from, form, type); return this.#tight(() => f(t, level, x, y, z, w, h, d, form, type, data)); } if (from && typeof from !== "number" && (this.flip || this.multiply)) missing("texSubImage3D", "numbers turned or multiplied"); f(t, level, x, y, z, w, h, d, form, type, typeof from === "number" ? from : view(from, at)); }
    compressedTexImage2D(t, level, inner, w, h, border, data, from = 0, n) { this.use(); const a = view(data, from, n); C("glCompressedTexImage2D", "iiiiiiip")(t, level, inner, w, h, border, a.byteLength, a); }
    compressedTexSubImage2D(t, level, x, y, w, h, form, data, from = 0, n) { this.use(); const a = view(data, from, n); C("glCompressedTexSubImage2D", "iiiiiiiip")(t, level, x, y, w, h, form, a.byteLength, a); }
    compressedTexImage3D(t, level, inner, w, h, d, border, data, from = 0, n) { this.use(); const a = view(data, from, n); C("glCompressedTexImage3D", "iiiiiiiip")(t, level, inner, w, h, d, border, a.byteLength, a); }
    compressedTexSubImage3D(t, level, x, y, z, w, h, d, form, data, from = 0, n) { this.use(); const a = view(data, from, n); C("glCompressedTexSubImage3D", "iiiiiiiiiip")(t, level, x, y, z, w, h, d, form, a.byteLength, a); }
    makeXRCompatible() { return Promise.resolve(); }
  }

  const view = (data, from = 0, n) => { if (data instanceof ArrayBuffer) return new Uint8Array(data); if (data instanceof DataView) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength); return from || n ? data.subarray(from, n ? from + n : undefined) : data; };
  const array = (Kind, v, from = 0, n) => { const a = v instanceof Kind ? v : new Kind(v); return from || n ? a.subarray(from, n ? from + n : undefined) : a; };
  const picture = (v) => v !== null && typeof v === "object" && !ArrayBuffer.isView(v) && !(v instanceof ArrayBuffer);
  const NAMED = new Map(Object.entries(N).map(([k, v]) => [v, k])), KIND = new Map(Object.entries(kinds).flatMap(([k, l]) => l.map((name) => [N[name], k])));
  const BOUND = {}; for (const [k, l] of Object.entries({ B: "ARRAY_BUFFER_BINDING ELEMENT_ARRAY_BUFFER_BINDING PIXEL_PACK_BUFFER_BINDING PIXEL_UNPACK_BUFFER_BINDING UNIFORM_BUFFER_BINDING TRANSFORM_FEEDBACK_BUFFER_BINDING COPY_READ_BUFFER_BINDING COPY_WRITE_BUFFER_BINDING", F: "FRAMEBUFFER_BINDING READ_FRAMEBUFFER_BINDING", R: "RENDERBUFFER_BINDING", P: "CURRENT_PROGRAM", T: "TEXTURE_BINDING_2D TEXTURE_BINDING_CUBE_MAP TEXTURE_BINDING_3D TEXTURE_BINDING_2D_ARRAY", A: "VERTEX_ARRAY_BINDING", M: "SAMPLER_BINDING", X: "TRANSFORM_FEEDBACK_BINDING" })) for (const name of l.split(" ")) BOUND[N[name]] = k;
  const SIZES = { [N.RGBA]: 4, [N.RGB]: 3, [N.RG]: 2, [N.RED]: 1, [N.ALPHA]: 1, [N.LUMINANCE]: 1, [N.LUMINANCE_ALPHA]: 2, [N.RGBA_INTEGER]: 4, [N.RGB_INTEGER]: 3, [N.RG_INTEGER]: 2, [N.RED_INTEGER]: 1 }, INTEGER = new Set([N.RGBA_INTEGER, N.RGB_INTEGER, N.RG_INTEGER, N.RED_INTEGER]);
  const COPIED = new Set([N.RGBA, N.RGB, N.RGBA8, N.RGB8, N.LUMINANCE, N.ALPHA, N.LUMINANCE_ALPHA, N.SRGB8, N.SRGB8_ALPHA8, N.R8, N.RG8, N.RGB565, N.RGBA4, N.RGB5_A1, N.RED, N.RG]);
  // What GL calls the extensions that do not have WebGL's name.
  const ASK = { WEBGL_debug_renderer_info: [], WEBGL_debug_shaders: ["ANGLE_translated_shader_source"], WEBGL_lose_context: [], WEBGL_depth_texture: ["OES_depth_texture", "ANGLE_depth_texture", "OES_packed_depth_stencil"], WEBGL_draw_buffers: ["EXT_draw_buffers"], WEBGL_multi_draw: ["ANGLE_multi_draw"], WEBGL_polygon_mode: ["ANGLE_polygon_mode"], WEBGL_provoking_vertex: ["ANGLE_provoking_vertex"], WEBGL_clip_cull_distance: ["ANGLE_clip_cull_distance"], WEBGL_blend_func_extended: ["EXT_blend_func_extended"], WEBGL_stencil_texturing: ["ANGLE_stencil_texturing"], WEBGL_render_shared_exponent: ["QCOM_render_shared_exponent"], WEBGL_shader_pixel_local_storage: ["ANGLE_shader_pixel_local_storage", "ANGLE_shader_pixel_local_storage_coherent"], WEBGL_color_buffer_float: ["CHROMIUM_color_buffer_float_rgba", "CHROMIUM_color_buffer_float_rgb", "EXT_float_blend"], EXT_color_buffer_float: ["EXT_color_buffer_float", "EXT_float_blend"], WEBGL_compressed_texture_astc: ["KHR_texture_compression_astc_ldr"], WEBGL_compressed_texture_etc: ["ANGLE_compressed_texture_etc"], WEBGL_compressed_texture_etc1: ["OES_compressed_ETC1_RGB8_texture"], WEBGL_compressed_texture_pvrtc: ["IMG_texture_compression_pvrtc"], WEBGL_compressed_texture_s3tc: ["EXT_texture_compression_dxt1", "ANGLE_texture_compression_dxt3", "ANGLE_texture_compression_dxt5"], WEBGL_compressed_texture_s3tc_srgb: ["EXT_texture_compression_s3tc_srgb"], EXT_disjoint_timer_query_webgl2: ["EXT_disjoint_timer_query"], OES_texture_half_float: ["OES_texture_half_float", "EXT_color_buffer_half_float"], OES_texture_float: ["OES_texture_float", "CHROMIUM_color_buffer_float_rgba", "CHROMIUM_color_buffer_float_rgb", "EXT_float_blend"] };
  // The functions that come with an extension. null: refused.
  const indexed = (g, what, gl = what.split(" ")[0]) => { const [name, args] = what.split(" "); return (...a) => { g.use(); C(`gl${gl[0].toUpperCase()}${gl.slice(1)}`, args)(...a); void name; }; };
  const multi = (g, name, what, lists) => (...a) => { g.use(); g.change(); const n = a[a.length - 1], out = []; let i = 0; for (const w of lists) { if (w === "l") { out.push(array(Int32Array, a[i], a[i + 1], n)); i += 2; } else out.push(a[i++]); } C(name, what)(...out); };
  const OWN = {
    ANGLE_instanced_arrays: (g) => ({ drawArraysInstancedANGLE(...a) { g.use(); g.change(); C("glDrawArraysInstancedANGLE", "iiii")(...a); }, drawElementsInstancedANGLE(...a) { g.use(); g.change(); C("glDrawElementsInstancedANGLE", "iiipi")(...a); }, vertexAttribDivisorANGLE: indexed(g, "vertexAttribDivisorANGLE ii") }),
    OES_vertex_array_object: (g) => ({ createVertexArrayOES() { g.use(); C("glGenVertexArraysOES", "ip")(1, names1); return g.keep("A", names1[0]); }, deleteVertexArrayOES(a) { if (a) { g.use(); names1[0] = a.id; C("glDeleteVertexArraysOES", "ip")(1, names1); } }, bindVertexArrayOES(a) { g.use(); C("glBindVertexArrayOES", "i")(a?.id ?? 0); }, isVertexArrayOES: (a) => a instanceof of.A }),
    WEBGL_draw_buffers: (g) => ({ drawBuffersWEBGL(list) { g.use(); C("glDrawBuffersEXT", "ip")(list.length, new Uint32Array(list.map((v) => v === N.BACK ? N.COLOR_ATTACHMENT0 : v))); } }),
    EXT_clip_control: (g) => ({ clipControlEXT: indexed(g, "clipControlEXT ii") }), EXT_polygon_offset_clamp: (g) => ({ polygonOffsetClampEXT: indexed(g, "polygonOffsetClampEXT fff") }),
    WEBGL_polygon_mode: (g) => ({ polygonModeWEBGL: indexed(g, "polygonModeANGLE ii") }), WEBGL_provoking_vertex: (g) => ({ provokingVertexWEBGL: indexed(g, "provokingVertexANGLE i") }),
    OES_draw_buffers_indexed: (g) => ({ enableiOES: indexed(g, "enableiOES ii"), disableiOES: indexed(g, "disableiOES ii"), blendEquationiOES: indexed(g, "blendEquationiOES ii"), blendEquationSeparateiOES: indexed(g, "blendEquationSeparateiOES iii"), blendFunciOES: indexed(g, "blendFunciOES iii"), blendFuncSeparateiOES: indexed(g, "blendFuncSeparateiOES iiiii"), colorMaskiOES: indexed(g, "colorMaskiOES iiiii") }),
    WEBGL_multi_draw: (g) => ({ multiDrawArraysWEBGL: multi(g, "glMultiDrawArraysANGLE", "ippi", "illi"), multiDrawArraysInstancedWEBGL: multi(g, "glMultiDrawArraysInstancedANGLE", "ipppi", "illli"), multiDrawElementsWEBGL: null, multiDrawElementsInstancedWEBGL: null }),
    WEBGL_debug_shaders: (g) => ({ getTranslatedShaderSource(s) { g.use(); C("glGetTranslatedShaderSourceANGLE", "iipp")(s.id, bytes.length, int, bytes); return said(int[0]); } }),
    WEBGL_lose_context: (g) => ({ loseContext() { g.lose(); }, restoreContext() { missing("WEBGL_lose_context", "restoreContext"); } }), WEBGL_compressed_texture_astc: () => ({ getSupportedProfiles: () => ["ldr"] }),
    WEBGL_shader_pixel_local_storage: () => null, EXT_disjoint_timer_query: () => null, EXT_disjoint_timer_query_webgl2: () => null,
  };

  // ---- The plain functions, each made as code of its own so that it is quick ----
  const P = WebGL.prototype;
  for (const [list, more] of [[PLAIN, ""], [DRAWS, "this.change();"], [READS, "read"]]) for (const one of list.split(",")) {
    const [name, how = ""] = one.trim().split(" "), [what, back = ""] = how.startsWith(">") ? ["", how.slice(1)] : how.split(">"), a = [...what].map((_, i) => `a${i}`);
    if (P[name]) continue;
    const gl = `gl${(RENAMED[name] ?? name).replace(/^./, (c) => c.toUpperCase())}`, plain = [...what].map((k) => k === "o" ? "p" : k >= "a" ? k : "i").join("");
    const give = [...what].map((k, i) => k >= "a" ? a[i] : `a${i} ? a${i}.id : 0`).join(", "), place = what.indexOf("U"), f = `f(${give})`;
    P[name] = new Function("C", `let f = (...a) => (f = C("${gl}", "${plain}", "${back}"))(...a); return function ${name}(${a.join(", ")}) { ${place >= 0 ? `if (!a${place}) return;` : ""} this.use(); ${more === "read" ? `return this.seen(() => ${f});` : `${more} ${back ? "return " : ""}${f};`} }`)(C);
  }
  P.seen = function (f) { if (this.read || !this.own.antialias) return f(); if (this.dirty) { this.before(); this.settle(); } const t = this.version > 1 ? N.READ_FRAMEBUFFER : N.FRAMEBUFFER, bind = C("glBindFramebuffer", "ii"); bind(t, this.final); f(); bind(t, this.drawn); };
  for (const [k, name] of Object.entries(MANY)) {
    const one = name === "Queries" ? "Query" : name === "VertexArrays" ? "VertexArray" : name.slice(0, -1);
    P[`create${one}`] = function () { this.use(); C(`glGen${name}`, "ip")(1, names1); return this.keep(k, names1[0]); };
    P[`delete${one}`] = function (o) { if (!o) return; this.use(); names1[0] = o.id; C(`glDelete${name}`, "ip")(1, names1); this.objects[k].delete(o.id); if (k === "F") { if (this.draw === o) this.bindFramebuffer(this.version > 1 ? N.DRAW_FRAMEBUFFER : N.FRAMEBUFFER, null); if (this.read === o && this.version > 1) this.bindFramebuffer(N.READ_FRAMEBUFFER, null); } };
  }
  for (const k in CLASS) { const one = k === "A" ? "VertexArray" : CLASS[k]; P[`is${one}`] = function (o) { return !!o && this.objects[k].get(o.id) === o; }; }
  for (const [kind, Kind, back] of [["f", Float32Array], ["i", Int32Array], ["ui", Uint32Array]]) for (let n = 1; n <= 4; n++) {
    P[`uniform${n}${kind}v`] = function (at, v, from, many) { if (!at) return; this.use(); const a = array(Kind, v, from, many); C(`glUniform${n}${kind}v`, "iip")(at.id, a.length / n | 0, a); };
    if (kind === "f") P[`vertexAttrib${n}fv`] = function (i, v) { this.use(); C(`glVertexAttrib${n}fv`, "ip")(i, array(Kind, v)); };
    if (n === 4 && kind !== "f") P[`vertexAttribI4${kind}v`] = function (i, v) { this.use(); C(`glVertexAttribI4${kind}v`, "ip")(i, array(Kind, v)); };
    void back;
  }
  for (const a of [2, 3, 4]) for (const b of [2, 3, 4]) { const name = a === b ? `${a}` : `${a}x${b}`; P[`uniformMatrix${name}fv`] = function (at, turned, v, from, many) { if (!at) return; this.use(); const l = array(Float32Array, v, from, many); C(`glUniformMatrix${name}fv`, "iiip")(at.id, l.length / (a * b) | 0, turned, l); }; }

  // The two kinds of context: the older one has only what is on its list.
  const split = (name, keep, constants) => {
    const Kind = { [name]: class { constructor() { throw new TypeError("Illegal constructor"); } } }[name], all = Object.getOwnPropertyDescriptors(P);
    for (const k of Object.keys(all)) if (k !== "constructor" && (keep(k) || !Object.hasOwn(only, k))) Object.defineProperty(Kind.prototype, k, all[k]);
    for (const k of constants) { const d = { value: N[k], enumerable: true }; Object.defineProperty(Kind, k, d); Object.defineProperty(Kind.prototype, k, d); }
    return window[name] = Kind;
  };
  // A page may look for what the older one does not have.
  const only = Object.fromEntries(window.__gl.functions2.filter((k) => !functions1.includes(k)).map((k) => [k, true]));
  const older = new Set(only2);
  const Kinds = [null, split("WebGLRenderingContext", () => false, Object.keys(N).filter((k) => !older.has(k))), split("WebGL2RenderingContext", () => true, Object.keys(N))];
  window.__inside.webgl = (canvas, version, asked) => { const g = new WebGL(canvas, version, asked ?? {}); Object.setPrototypeOf(g, Kinds[version].prototype); return g; };
  delete window.__gl;
})();
