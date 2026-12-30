// WebGL for pages: the ANGLE that macOS brings in WebKit, the same code Chrome uses, on the same chip. gl.js makes a WebGL context of it.
// Canvases go to and fro as Metal textures; two events keep WebGL's work and our own in order without anybody waiting for the chip.
#import "mac.h"
#include <dlfcn.h>

#define ANGLE "/System/Library/Frameworks/WebKit.framework/Versions/A/Frameworks/WebCore.framework/Versions/A/Frameworks/libANGLE-shared.dylib"
typedef void *Ref; typedef intptr_t Attribute;
// made.rs: what a call does to what things are made of.
struct Arg { int64_t v; const uint8_t *at; size_t n; };
int made_name(const char *name), made_call(int context, int id, const struct Arg *a, size_t n); void made_error(uint32_t what), made_program(int context, const int *samplers, size_t n, const int *attributes, size_t k, int blocks);
const uint8_t *made_vertex(int context, int *size, size_t *n); void made_reaches(int context, int all);
void made_canvas(int context, uint32_t texture, uint32_t canvas), made_look(int context, unsigned target, double from, size_t n);
static struct {
  Ref (*GetPlatformDisplay)(unsigned, Ref, const Attribute *); int (*Initialize)(Ref, int *, int *); int (*ChooseConfig)(Ref, const int *, Ref *, int, int *);
  Ref (*CreateContext)(Ref, Ref, Ref, const int *); int (*MakeCurrent)(Ref, Ref, Ref, Ref); int (*GetError)(void); Ref (*GetProcAddress)(const char *);
  Ref (*CreateImage)(Ref, Ref, unsigned, Ref, const Attribute *); int (*DestroyImage)(Ref, Ref); Ref (*CreateSync)(Ref, unsigned, const Attribute *); int (*WaitSync)(Ref, Ref, int); int (*DestroySync)(Ref, Ref);
} egl;
static Ref library, display, config; static NSMutableArray *contexts; static int now = -1;
id<MTLSharedEvent> gl_drawn; uint64_t gl_sent, gl_awaited;

static Ref find(const char *name) { Ref p = egl.GetProcAddress ? egl.GetProcAddress(name) : NULL; return p ?: dlsym(library, name); }
static BOOL start(void) {
  if (library) return config != NULL;
  library = dlopen(ANGLE, RTLD_NOW | RTLD_LOCAL); if (!library) { wrong([NSString stringWithFormat:@"no WebGL on this Mac: %s", dlerror()]); return NO; }
  static const char *names[] = {"GetPlatformDisplay", "Initialize", "ChooseConfig", "CreateContext", "MakeCurrent", "GetError", "GetProcAddress", "CreateImage", "DestroyImage", "CreateSync", "WaitSync", "DestroySync"};
  for (size_t i = 0; i < sizeof names / sizeof *names; i++) { char n[64]; snprintf(n, 64, "EGL_%s", names[i]); if (!(((Ref *)&egl)[i] = dlsym(library, n))) { wrong([NSString stringWithFormat:@"no WebGL on this Mac: %s is missing", n]); return NO; } }
  Attribute metal[] = {0x3203 /* PLATFORM_ANGLE_TYPE */, 0x3489 /* METAL */, 0x3038};
  int a, b, n = 0, want[] = {0x3040, 0x40, 0x3024, 8, 0x3023, 8, 0x3022, 8, 0x3021, 8, 0x3038}; Ref found = NULL;
  display = egl.GetPlatformDisplay(0x3202, NULL, metal);
  if (!egl.Initialize(display, &a, &b) || !egl.ChooseConfig(display, want, &found, 1, &n) || !n) { wrong(@"no WebGL on this Mac: ANGLE does not start"); return NO; }
  config = found; contexts = [NSMutableArray new]; gl_drawn = [gpu newSharedEvent]; return YES;
}
static void use(int n) { if (n != now) { now = n; if (!egl.MakeCurrent(display, NULL, NULL, [contexts[n][@"context"] pointerValue])) wrong(@"WebGL: a context cannot be used"); } }

// ---- Any function of GL, called with what a page gives ----
// what: one letter for each argument: i a whole number, b yes or no, f a fraction, p an array or a place in a buffer, s a text, S the same behind a pointer, L lines, each a text behind a pointer.
struct Call { Ref to; int id; char what[16]; char back; char error; };
typedef uint64_t (*Function)(uint64_t, uint64_t, uint64_t, uint64_t, uint64_t, uint64_t, uint64_t, uint64_t, float, float, float, float, float, float, float, float, uint64_t, uint64_t, uint64_t, uint64_t);
static uint64_t bytes_of(JSContextRef c, JSValueRef v, size_t *n) {
  if (JSValueIsObject(c, v)) {
    JSObjectRef o = (JSObjectRef)v; JSTypedArrayType t = JSValueGetTypedArrayType(c, v, NULL);
    if (t == kJSTypedArrayTypeArrayBuffer) *n = JSObjectGetArrayBufferByteLength(c, o, NULL); else if (t != kJSTypedArrayTypeNone) *n = JSObjectGetTypedArrayByteLength(c, o, NULL);
    if (t == kJSTypedArrayTypeArrayBuffer) return (uint64_t)JSObjectGetArrayBufferBytesPtr(c, o, NULL);
    if (t != kJSTypedArrayTypeNone) return (uint64_t)JSObjectGetTypedArrayBytesPtr(c, o, NULL) + JSObjectGetTypedArrayByteOffset(c, o, NULL);
    return 0;
  }
  return JSValueIsNull(c, v) || JSValueIsUndefined(c, v) ? 0 : (uint64_t)(int64_t)JSValueToNumber(c, v, NULL);
}
// What a program reads from, as made.rs wants to know it.
static void tell_program(void) {
  static void (*get)(unsigned, int *), (*about)(unsigned, unsigned, int *), (*uniform)(unsigned, unsigned, int, int *, int *, unsigned *, char *), (*attribute)(unsigned, unsigned, int, int *, int *, unsigned *, char *); static int (*place)(unsigned, const char *), (*where)(unsigned, const char *);
  if (!get) { get = (void *)find("glGetIntegerv"); about = (void *)find("glGetProgramiv"); uniform = (void *)find("glGetActiveUniform"); attribute = (void *)find("glGetActiveAttrib"); place = (void *)find("glGetUniformLocation"); where = (void *)find("glGetAttribLocation"); }
  int p = 0, n = 0, k = 0, blocks = 0; get(0x8B8D, &p); about(p, 0x8B86, &n); about(p, 0x8B89, &k); about(p, 0x8A36, &blocks); NSMutableData *samplers = [NSMutableData new], *places = [NSMutableData new]; char name[1024]; int long_, size; unsigned kind;
  for (int i = 0; i < n; i++) {
    uniform(p, i, sizeof name - 16, &long_, &size, &kind, name); int two[2] = {0, 0};
    switch (kind) { case 0x8B5E: case 0x8B62: case 0x8DCA: case 0x8DD2: two[1] = 0x0DE1; break; case 0x8B60: case 0x8DC5: case 0x8DCC: case 0x8DD4: two[1] = 0x8513; break; case 0x8B5F: case 0x8DCB: case 0x8DD3: two[1] = 0x806F; break; case 0x8DC1: case 0x8DC4: case 0x8DCF: case 0x8DD7: two[1] = 0x8C1A; break; default: continue; }
    char *end = strrchr(name, '['); if (end && strcmp(end, "[0]")) end = NULL; if (!end) end = name + strlen(name);
    for (int j = 0; j < size; j++) { if (size > 1) snprintf(end, 16, "[%d]", j); two[0] = place(p, name); [samplers appendBytes:two length:sizeof two]; }
  }
  for (int i = 0; i < k; i++) { attribute(p, i, sizeof name, &long_, &size, &kind, name); int at = where(p, name), wide = kind == 0x8B5A ? 2 : kind == 0x8B5B ? 3 : kind == 0x8B5C ? 4 : 1; if (at >= 0) for (int j = 0; j < wide * size; j++) { int one = at + j; [places appendBytes:&one length:4]; } }
  made_program(now, samplers.bytes, samplers.length / 8, places.bytes, places.length / 4, blocks > 0);
}
// Whether a drawing reaches every pixel of the viewport: it is made once more, uncut and all in white, on a black sheet of the same size. All of GL's state is put back.
static int reaches(void (^draw)(void)) {
  static void (*get)(unsigned, int *), (*gen)(int, unsigned *), (*gen_t)(int, unsigned *), (*drop)(int, unsigned *), (*drop_t)(int, unsigned *), (*bind)(unsigned, unsigned), (*hold)(unsigned, unsigned), (*image)(unsigned, int, int, int, int, int, unsigned, unsigned, const void *), (*attach)(unsigned, unsigned, unsigned, unsigned, int), (*colour)(float, float, float, float), (*fraction)(unsigned, float *), (*clear)(unsigned), (*use_p)(unsigned), (*source)(unsigned, int, const char **, const int *), (*one)(unsigned), (*join)(unsigned, unsigned), (*about)(unsigned, unsigned, int *), (*read)(int, int, int, int, unsigned, unsigned, void *), (*set)(unsigned, int), (*attribute)(unsigned, unsigned, int, int *, int *, unsigned *, char *), (*name_)(unsigned, unsigned, const char *), (*link)(unsigned), (*gone)(unsigned), (*gone_p)(unsigned), (*buffer)(unsigned, unsigned); static unsigned (*shader)(unsigned), (*program)(void); static int (*where)(unsigned, const char *);
  if (!get) { get = (void *)find("glGetIntegerv"); gen = (void *)find("glGenFramebuffers"); gen_t = (void *)find("glGenTextures"); drop = (void *)find("glDeleteFramebuffers"); drop_t = (void *)find("glDeleteTextures"); bind = (void *)find("glBindFramebuffer"); hold = (void *)find("glBindTexture"); image = (void *)find("glTexImage2D"); attach = (void *)find("glFramebufferTexture2D"); colour = (void *)find("glClearColor"); fraction = (void *)find("glGetFloatv"); clear = (void *)find("glClear"); use_p = (void *)find("glUseProgram"); source = (void *)find("glShaderSource"); one = (void *)find("glCompileShader"); join = (void *)find("glAttachShader"); about = (void *)find("glGetProgramiv"); read = (void *)find("glReadPixels"); set = (void *)find("glPixelStorei"); attribute = (void *)find("glGetActiveAttrib"); name_ = (void *)find("glBindAttribLocation"); link = (void *)find("glLinkProgram"); gone = (void *)find("glDeleteShader"); buffer = (void *)find("glBindBuffer"); shader = (void *)find("glCreateShader"); program = (void *)find("glCreateProgram"); where = (void *)find("glGetAttribLocation"); }
  int size[7]; size_t n; const uint8_t *text = made_vertex(now, size, &n); int three = [contexts[now][@"version"] intValue] > 1, was, lined, draws, reads = 0, held, packs = 0, unpacks = 0, packing[4] = {0}, state = 0, k = 0; static const unsigned PACK[] = {0x0D05, 0x0D02, 0x0D03, 0x0D04}; float old[4];
  get(0x8B8D, &was); get(three ? 0x8CA6 : 0x8CA6, &draws); if (three) { get(0x8CAA, &reads); get(0x88ED, &packs); get(0x88EF, &unpacks); buffer(0x88EB, 0); buffer(0x88EC, 0); } get(0x8069, &held); fraction(0x0C22, old); for (int i = 0; i < (three ? 4 : 1); i++) { get(PACK[i], &packing[i]); set(PACK[i], i ? 0 : 4); }
  NSString *own = [[NSString alloc] initWithBytes:text length:n encoding:NSUTF8StringEncoding]; const char *v = own.UTF8String, *f = [own containsString:@"#version 300 es"] ? "#version 300 es\nprecision mediump float; out vec4 c; void main() { c = vec4(1.0); }" : "void main() { gl_FragColor = vec4(1.0); }"; if (!v) v = "";
  about(was, 0x8B89, &k); char name[1024]; int long_, many; unsigned kind;
  NSMutableString *key = [NSMutableString stringWithFormat:@"%d|%d|", now, three]; [key appendString:own];
  for (int i = 0; i < k; i++) { attribute(was, i, sizeof name, &long_, &many, &kind, name); int at = where(was, name); if (at >= 0) [key appendFormat:@"|%d:%s", at, name]; }
  static NSMutableDictionary *tries; if (!tries) tries = [NSMutableDictionary new];
  NSNumber *kept_p = tries[key]; unsigned p;
  if (kept_p) p = [kept_p unsignedIntValue];
  else {
    unsigned a = shader(0x8B31), b = shader(0x8B30); p = program(); source(a, 1, &v, NULL); source(b, 1, &f, NULL); one(a); one(b); join(p, a); join(p, b);
    for (int i = 0; i < k; i++) { attribute(was, i, sizeof name, &long_, &many, &kind, name); int at = where(was, name); if (at >= 0) name_(p, at, name); }
    link(p); gone(a); gone(b); tries[key] = @(p);
  }
  about(p, 0x8B82, &lined);
  void (*cut)(unsigned) = (void *)find("glDisable"); unsigned char (*is_cut)(unsigned) = (void *)find("glIsEnabled"); int had = is_cut(0x0C11); cut(0x0C11); unsigned char masks[4]; void (*mask)(unsigned char, unsigned char, unsigned char, unsigned char) = (void *)find("glColorMask"); ((void (*)(unsigned, unsigned char *))find("glGetBooleanv"))(0x0C23, masks); mask(1, 1, 1, 1);
  int rx = MAX(size[3], 0), ry = MAX(size[4], 0), rw = MIN(size[3] + size[5], size[0]) - rx, rh = MIN(size[4] + size[6], size[1]) - ry; state = 1;
  if (lined && rw > 0 && rh > 0) {
    // Only the visible part of the viewport is tried, on a sheet of its own size: pixel for pixel the same points in it as in the big one.
    unsigned t, to, many = 0, into = 0; gen_t(1, &t); hold(0x0DE1, t); image(0x0DE1, 0, 0x1908, rw, rh, 0, 0x1908, 0x1401, NULL); gen(1, &to); bind(0x8D40, to); attach(0x8D40, 0x8CE0, 0x0DE1, t, 0);
    void (*view)(int, int, int, int) = (void *)find("glViewport"); view(size[3] - rx, size[4] - ry, size[5], size[6]);
    if (size[2]) {   // as many samples as there: their mean is white only if all of them are
      static void (*gen_r)(int, unsigned *), (*hold_r)(unsigned, unsigned), (*drop_r)(int, unsigned *), (*join_r)(unsigned, unsigned, unsigned, unsigned); if (!gen_r) { gen_r = (void *)find("glGenRenderbuffers"); hold_r = (void *)find("glBindRenderbuffer"); drop_r = (void *)find("glDeleteRenderbuffers"); join_r = (void *)find("glFramebufferRenderbuffer"); }
      void (*store)(unsigned, int, unsigned, int, int) = (void *)find(three ? "glRenderbufferStorageMultisample" : "glRenderbufferStorageMultisampleANGLE"); int stored; get(0x8CA7, &stored); gen_r(1, &many); hold_r(0x8D41, many); store(0x8D41, size[2], 0x8058, rw, rh); gen(1, &into); bind(0x8D40, into); join_r(0x8D40, 0x8CE0, 0x8D41, many); hold_r(0x8D41, stored);
      colour(0, 0, 0, 0); clear(0x4000); use_p(p); draw(); void (*blit)(int, int, int, int, int, int, int, int, unsigned, unsigned) = (void *)find(three ? "glBlitFramebuffer" : "glBlitFramebufferANGLE"); bind(0x8CA9, to); blit(0, 0, rw, rh, 0, 0, rw, rh, 0x4000, 0x2600); bind(0x8D40, to); drop(1, &into); drop_r(1, &many);
    } else { colour(0, 0, 0, 0); clear(0x4000); use_p(p); draw(); }
    view(size[3], size[4], size[5], size[6]);
    size_t all = (size_t)rw * rh; uint32_t *seen = calloc(all, 4); read(0, 0, rw, rh, 0x1908, 0x1401, seen); for (size_t i = 0; i < all && state; i++) if (seen[i] != 0xffffffff) state = 0; free(seen);
    use_p(was); bind(three ? 0x8CA9 : 0x8D40, draws); if (three) bind(0x8CA8, reads); drop(1, &to); hold(0x0DE1, held); drop_t(1, &t); colour(old[0], old[1], old[2], old[3]);
  }
  mask(masks[0], masks[1], masks[2], masks[3]); if (had) ((void (*)(unsigned))find("glEnable"))(0x0C11);
  for (int i = 0; i < (three ? 4 : 1); i++) set(PACK[i], packing[i]); if (three) { buffer(0x88EB, packs); buffer(0x88EC, unpacks); } return state;
}
static JSValueRef call(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) {
  struct Call *k = JSObjectGetPrivate(f); uint64_t x[8] = {0}; union { uint64_t whole[4]; char bytes[32]; } rest = {{0}}; float s[8] = {0}; int nx = 0, ns = 0; size_t at = 0; struct Arg told[16] = {{0}}; char *texts[4]; int nt = 0; const char *lines[64];
  for (size_t i = 0; k->what[i]; i++) {
    char w = k->what[i]; JSValueRef a = i < n ? v[i] : NULL; uint64_t u = 0;
    if (w == 'f') { double v_ = s[ns++] = a ? JSValueToNumber(c, a, NULL) : 0; memcpy(&told[i].v, &v_, 8); told[i].n = 1; continue; }
    if (!a) {}
    else if (w == 'i' || w == 'b') u = JSValueIsBoolean(c, a) ? JSValueToBoolean(c, a) : (uint64_t)(int64_t)JSValueToNumber(c, a, NULL);
    else if (w == 'p') { size_t many = 0; u = bytes_of(c, a, &many); if (JSValueIsObject(c, a)) { told[i].at = (uint8_t *)u; told[i].n = many; } }
    else {
      JSStringRef t = JSValueToStringCopy(c, a, NULL); size_t room = JSStringGetMaximumUTF8CStringSize(t); char *b = texts[nt] = malloc(room); JSStringGetUTF8CString(t, b, room); JSStringRelease(t); told[i].at = (uint8_t *)b; told[i].n = strlen(b);
      if (w == 's') u = (uint64_t)b; else if (w == 'S') u = (uint64_t)&texts[nt]; else { int l = 0; for (char *p = b; p && l < 64;) lines[l++] = strsep(&p, "\n"); u = (uint64_t)lines; }
      nt++;
    }
    if (!told[i].at) told[i].v = (int64_t)u;
    if (nx < 8) x[nx++] = u;
    else if (w == 'b') rest.bytes[at++] = u != 0;
    else if (w == 'i') { at = (at + 3) & ~3; memcpy(rest.bytes + at, &u, 4); at += 4; } else { at = (at + 7) & ~7; memcpy(rest.bytes + at, &u, 8); at += 8; }   // Apple packs what does not fit in registers
  }
  size_t many = strlen(k->what); int how = made_call(now, k->id, told, many); if (how == 3) { @autoreleasepool { tell_program(); } how = made_call(now, k->id, told, many); }
  if (how == 5) {
    const uint64_t *w = x, *q = rest.whole; const float *z = s; int all; @autoreleasepool { all = reaches(^{ ((Function)k->to)(w[0], w[1], w[2], w[3], w[4], w[5], w[6], w[7], z[0], z[1], z[2], z[3], z[4], z[5], z[6], z[7], q[0], q[1], q[2], q[3]); }); }
    made_reaches(now, all); how = made_call(now, k->id, told, many);
  }
  if (how == 2) { if (many <= 8) x[many - 1] = 0; else memset(rest.bytes + (k->what[8] == 'i' ? 8 : 0), 0, 8); }   // a texture without its picture: that is the last argument
  if (how == 4 && kept_answer((uint8_t *)told[many - 1].at, told[many - 1].n, 1)) how = 1;
  uint64_t out = how == 1 ? 0 : ((Function)k->to)(x[0], x[1], x[2], x[3], x[4], x[5], x[6], x[7], s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], rest.whole[0], rest.whole[1], rest.whole[2], rest.whole[3]);
  if (how == 4) kept_new(told[many - 1].at, told[many - 1].n);
  if (k->error) made_error((uint32_t)out);
  for (int i = 0; i < nt; i++) free(texts[i]);
  switch (k->back) { case 0: return JSValueMakeUndefined(c); case 'b': return JSValueMakeBoolean(c, out & 0xff); case 'u': return JSValueMakeNumber(c, (uint32_t)out); case 'p': return JSValueMakeNumber(c, out); default: return JSValueMakeNumber(c, (int32_t)out); }
}
// A function for the page: it gets no wrappers made around its numbers, as blocks would.
static JSObjectRef raw(JSObjectCallAsFunctionCallback f, void *own) {
  static JSClassRef kinds[64]; static JSObjectCallAsFunctionCallback known[64]; int i = 0; while (known[i] && known[i] != f) i++;
  if (!known[i]) { JSClassDefinition d = kJSClassDefinitionEmpty; d.callAsFunction = f; known[i] = f; kinds[i] = JSClassCreate(&d); }
  return JSObjectMake(page.JSGlobalContextRef, kinds[i], own);
}

// ---- Canvases to and fro ----
typedef void (*TargetTexture)(unsigned, Ref);
typedef void (*Name)(int, unsigned *); typedef void (*Bind)(unsigned, unsigned); typedef void (*Get)(unsigned, int *); typedef void (*Flush)(void);
// A canvas as a texture in the context in use. One is kept as long as the canvas keeps its size.
static unsigned as_texture(uint32_t number) {
  static TargetTexture target; static Name make, drop; static Bind bind; static Get get;
  if (!target) { target = (TargetTexture)find("glEGLImageTargetTexture2DOES"); make = (Name)find("glGenTextures"); drop = (Name)find("glDeleteTextures"); bind = (Bind)find("glBindTexture"); get = (Get)find("glGetIntegerv"); }
  NSMutableDictionary *kept = contexts[now][@"canvases"]; id t = canvas(number, 0, 0); NSArray *known = kept[@(number)]; if (!t && made_looks()) t = NSNull.null;
  if (known && known[0] == t && t == NSNull.null) made_canvas(now, [known[1] unsignedIntValue], number);
  if (known && known[0] == t) return [known[1] unsignedIntValue];
  if (!t) { wrong([NSString stringWithFormat:@"WebGL: canvas %u was never drawn on", number]); return 0; }
  unsigned name; int before = 0;
  if (known) { name = [known[1] unsignedIntValue]; drop(1, &name); }
  if (t == NSNull.null) { make(1, &name); made_canvas(now, name, number); kept[@(number)] = @[t, @(name)]; return name; }
  Attribute none[] = {0x3038}; Ref image = egl.CreateImage(display, NULL, 0x34A7 /* METAL_TEXTURE */, (__bridge Ref)t, none);
  if (!image) { wrong([NSString stringWithFormat:@"WebGL: a canvas cannot be read, error %x", egl.GetError()]); return 0; }
  get(0x8069, &before); make(1, &name); bind(0x0DE1, name); target(0x0DE1, image); bind(0x0DE1, before); egl.DestroyImage(display, image);
  made_canvas(now, name, number); kept[@(number)] = @[t, @(name)]; return name;
}
// WebGL's next work waits until all of ours that was sent off is done.
static void after_ours(BOOL open) {   // open: some of it is not sent off yet
  static uint64_t waited; if (open) mac_commit(); if (made_looks()) return; if (waited >= sent) return; waited = sent;
  Attribute a[] = {0x34D9 /* EVENT */, (Attribute)(__bridge Ref)drawn, 0x34DA /* LOW */, sent & 0xffffffff, 0x34DB /* HIGH */, sent >> 32, 0x30F8 /* CONDITION */, 0x34DC /* SIGNALED */, 0x3038};
  Ref s = egl.CreateSync(display, 0x34D8, a); if (!s) { static BOOL told; if (!told) { told = YES; wrong([NSString stringWithFormat:@"WebGL: cannot wait, error %x", egl.GetError()]); } return; }
  egl.WaitSync(display, s, 0); egl.DestroySync(display, s);
}
// Our next work waits until all of WebGL's so far is done.
static void before_ours(void) {
  if (made_looks()) return; static Flush flush; if (!flush) flush = (Flush)find("glFlush"); gl_sent++;
  Attribute a[] = {0x34D9, (Attribute)(__bridge Ref)gl_drawn, 0x34DA, gl_sent & 0xffffffff, 0x34DB, gl_sent >> 32, 0x3038};
  Ref s = egl.CreateSync(display, 0x34D8, a); flush(); if (!s) { wrong([NSString stringWithFormat:@"WebGL: cannot tell when it is done, error %x", egl.GetError()]); return; } egl.DestroySync(display, s);
}

static JSValueRef number(JSContextRef c, double v) { return JSValueMakeNumber(c, v); }
static uint32_t whole(JSContextRef c, JSValueRef v) { return JSValueToNumber(c, v, NULL); }
static JSValueRef use_(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { use(whole(c, v[0])); return JSValueMakeUndefined(c); }
static JSValueRef texture_(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { return number(c, as_texture(whole(c, v[0]))); }
static JSValueRef after_(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { after_ours(JSValueToBoolean(c, v[0])); return JSValueMakeUndefined(c); }
static JSValueRef sent_(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { return number(c, sent); }
static JSValueRef before_(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { before_ours(); return JSValueMakeUndefined(c); }

void gl_page(JSValue *native) {
  JSValue *gl = [JSValue valueWithNewObjectInContext:page]; native[@"gl"] = gl;
  // A new context, as Chrome asks for one: checked as WebGL wants it, everything blank at first, extensions only once asked for.
  gl[@"context"] = ^(int version) {
    if (!start()) return -1;
    int want[] = {0x3098, version == 2 ? 3 : 2, 0x30FB, 0, 0x33AC /* WEBGL_COMPATIBILITY */, 1, 0x3453 /* ROBUST_RESOURCE_INITIALIZATION */, 1, 0x345F /* EXTENSIONS_ENABLED */, 0, 0x3038};
    Ref c = egl.CreateContext(display, config, NULL, want); if (!c) { wrong([NSString stringWithFormat:@"WebGL: no context, error %x", egl.GetError()]); return -1; }
    [contexts addObject:@{@"context": [NSValue valueWithPointer:c], @"canvases": [NSMutableDictionary new], @"version": @(version)}]; use((int)contexts.count - 1); return now;
  };
  gl[@"canvas"] = ^(int number, int w, int h) { gl_canvas(number, w, h); made_sized(number, w, h); };
  gl[@"call"] = ^JSValue *(NSString *name, NSString *what, NSString *back) {
    if (!start()) return nil;
    Ref to = find(name.UTF8String); if (!to) return [JSValue valueWithNullInContext:page];
    struct Call *k = calloc(1, sizeof *k); k->to = to; k->id = made_name(name.UTF8String); k->error = [name isEqual:@"glGetError"]; strlcpy(k->what, what.UTF8String, 16); k->back = back.length ? back.UTF8String[0] : 0;
    return [JSValue valueWithJSValueRef:raw(call, k) inContext:page];
  };
  struct { NSString *name; JSObjectCallAsFunctionCallback f; } own[] = {{@"use", use_}, {@"texture", texture_}, {@"after", after_}, {@"before", before_}, {@"sent", sent_}};
  for (int i = 0; i < 5; i++) gl[own[i].name] = [JSValue valueWithJSValueRef:raw(own[i].f, NULL) inContext:page];
  // A copy of a buffer's bytes: ES has no call for it but looking at the buffer itself.
  gl[@"look"] = ^(int target, double from, JSValue *into) {
    static void *(*map)(unsigned, intptr_t, intptr_t, unsigned); static int (*done)(unsigned); if (!map) { map = (void *)find("glMapBufferRange"); done = (void *)find("glUnmapBuffer"); }
    JSContextRef c = page.JSGlobalContextRef; JSObjectRef o = (JSObjectRef)into.JSValueRef; size_t n = JSObjectGetTypedArrayByteLength(c, o, NULL);
    uint8_t *to = (uint8_t *)JSObjectGetTypedArrayBytesPtr(c, o, NULL) + JSObjectGetTypedArrayByteOffset(c, o, NULL); made_look(now, target, from, n); if (kept_answer(to, n, 0)) return;
    void *p = map(target, from, n, 1); if (p) { memcpy(to, p, n); done(target); }
    kept_new(to, n);
  };
}
