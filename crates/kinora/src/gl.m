// WebGL for pages: the ANGLE that macOS brings in WebKit, the same code Chrome uses, on the same chip. gl.js makes a WebGL context of it.
// Canvases go to and fro as Metal textures; two events keep WebGL's work and our own in order without anybody waiting for the chip.
#import "mac.h"
#include <dlfcn.h>

#define ANGLE "/System/Library/Frameworks/WebKit.framework/Versions/A/Frameworks/WebCore.framework/Versions/A/Frameworks/libANGLE-shared.dylib"
typedef void *Ref; typedef intptr_t Attribute;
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
struct Call { Ref to; char what[16]; char back; };
typedef uint64_t (*Function)(uint64_t, uint64_t, uint64_t, uint64_t, uint64_t, uint64_t, uint64_t, uint64_t, float, float, float, float, float, float, float, float, uint64_t, uint64_t, uint64_t, uint64_t);
static uint64_t bytes_of(JSContextRef c, JSValueRef v) {
  if (JSValueIsObject(c, v)) {
    JSObjectRef o = (JSObjectRef)v; JSTypedArrayType t = JSValueGetTypedArrayType(c, v, NULL);
    if (t == kJSTypedArrayTypeArrayBuffer) return (uint64_t)JSObjectGetArrayBufferBytesPtr(c, o, NULL);
    if (t != kJSTypedArrayTypeNone) return (uint64_t)JSObjectGetTypedArrayBytesPtr(c, o, NULL) + JSObjectGetTypedArrayByteOffset(c, o, NULL);
    return 0;
  }
  return JSValueIsNull(c, v) || JSValueIsUndefined(c, v) ? 0 : (uint64_t)(int64_t)JSValueToNumber(c, v, NULL);
}
static JSValueRef call(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) {
  struct Call *k = JSObjectGetPrivate(f); uint64_t x[8] = {0}; union { uint64_t whole[4]; char bytes[32]; } rest = {{0}}; float s[8] = {0}; int nx = 0, ns = 0; size_t at = 0; char *texts[4]; int nt = 0; const char *lines[64];
  for (size_t i = 0; k->what[i]; i++) {
    char w = k->what[i]; JSValueRef a = i < n ? v[i] : NULL; uint64_t u = 0;
    if (w == 'f') { s[ns++] = a ? JSValueToNumber(c, a, NULL) : 0; continue; }
    if (!a) {}
    else if (w == 'i' || w == 'b') u = JSValueIsBoolean(c, a) ? JSValueToBoolean(c, a) : (uint64_t)(int64_t)JSValueToNumber(c, a, NULL);
    else if (w == 'p') u = bytes_of(c, a);
    else {
      JSStringRef t = JSValueToStringCopy(c, a, NULL); size_t room = JSStringGetMaximumUTF8CStringSize(t); char *b = texts[nt] = malloc(room); JSStringGetUTF8CString(t, b, room); JSStringRelease(t);
      if (w == 's') u = (uint64_t)b; else if (w == 'S') u = (uint64_t)&texts[nt]; else { int l = 0; for (char *p = b; p && l < 64;) lines[l++] = strsep(&p, "\n"); u = (uint64_t)lines; }
      nt++;
    }
    if (nx < 8) x[nx++] = u;
    else if (w == 'b') rest.bytes[at++] = u != 0;
    else if (w == 'i') { at = (at + 3) & ~3; memcpy(rest.bytes + at, &u, 4); at += 4; } else { at = (at + 7) & ~7; memcpy(rest.bytes + at, &u, 8); at += 8; }   // Apple packs what does not fit in registers
  }
  uint64_t out = ((Function)k->to)(x[0], x[1], x[2], x[3], x[4], x[5], x[6], x[7], s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], rest.whole[0], rest.whole[1], rest.whole[2], rest.whole[3]);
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
  NSMutableDictionary *kept = contexts[now][@"canvases"]; id<MTLTexture> t = canvas(number, 0, 0); NSArray *known = kept[@(number)];
  if (known && known[0] == t) return [known[1] unsignedIntValue];
  if (!t) { wrong([NSString stringWithFormat:@"WebGL: canvas %u was never drawn on", number]); return 0; }
  unsigned name; int before = 0;
  if (known) { name = [known[1] unsignedIntValue]; drop(1, &name); }
  Attribute none[] = {0x3038}; Ref image = egl.CreateImage(display, NULL, 0x34A7 /* METAL_TEXTURE */, (__bridge Ref)t, none);
  if (!image) { wrong([NSString stringWithFormat:@"WebGL: a canvas cannot be read, error %x", egl.GetError()]); return 0; }
  get(0x8069, &before); make(1, &name); bind(0x0DE1, name); target(0x0DE1, image); bind(0x0DE1, before); egl.DestroyImage(display, image);
  kept[@(number)] = @[t, @(name)]; return name;
}
// WebGL's next work waits until all of ours that was sent off is done.
static void after_ours(BOOL open) {   // open: some of it is not sent off yet
  static uint64_t waited; if (open) mac_commit(); if (waited >= sent) return; waited = sent;
  Attribute a[] = {0x34D9 /* EVENT */, (Attribute)(__bridge Ref)drawn, 0x34DA /* LOW */, sent & 0xffffffff, 0x34DB /* HIGH */, sent >> 32, 0x30F8 /* CONDITION */, 0x34DC /* SIGNALED */, 0x3038};
  Ref s = egl.CreateSync(display, 0x34D8, a); if (!s) { static BOOL told; if (!told) { told = YES; wrong([NSString stringWithFormat:@"WebGL: cannot wait, error %x", egl.GetError()]); } return; }
  egl.WaitSync(display, s, 0); egl.DestroySync(display, s);
}
// Our next work waits until all of WebGL's so far is done.
static void before_ours(void) {
  static Flush flush; if (!flush) flush = (Flush)find("glFlush"); gl_sent++;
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
    [contexts addObject:@{@"context": [NSValue valueWithPointer:c], @"canvases": [NSMutableDictionary new]}]; use((int)contexts.count - 1); return now;
  };
  gl[@"canvas"] = ^(int number, int w, int h) { gl_canvas(number, w, h); };
  gl[@"call"] = ^JSValue *(NSString *name, NSString *what, NSString *back) {
    if (!start()) return nil;
    Ref to = find(name.UTF8String); if (!to) return [JSValue valueWithNullInContext:page];
    struct Call *k = calloc(1, sizeof *k); k->to = to; strlcpy(k->what, what.UTF8String, 16); k->back = back.length ? back.UTF8String[0] : 0;
    return [JSValue valueWithJSValueRef:raw(call, k) inContext:page];
  };
  struct { NSString *name; JSObjectCallAsFunctionCallback f; } own[] = {{@"use", use_}, {@"texture", texture_}, {@"after", after_}, {@"before", before_}, {@"sent", sent_}};
  for (int i = 0; i < 5; i++) gl[own[i].name] = [JSValue valueWithJSValueRef:raw(own[i].f, NULL) inContext:page];
  // A copy of a buffer's bytes: ES has no call for it but looking at the buffer itself.
  gl[@"look"] = ^(int target, double from, JSValue *into) {
    static void *(*map)(unsigned, intptr_t, intptr_t, unsigned); static int (*done)(unsigned); if (!map) { map = (void *)find("glMapBufferRange"); done = (void *)find("glUnmapBuffer"); }
    JSContextRef c = page.JSGlobalContextRef; JSObjectRef o = (JSObjectRef)into.JSValueRef; size_t n = JSObjectGetTypedArrayByteLength(c, o, NULL);
    void *p = map(target, from, n, 1); if (p) { memcpy((char *)JSObjectGetTypedArrayBytesPtr(c, o, NULL) + JSObjectGetTypedArrayByteOffset(c, o, NULL), p, n); done(target); }
  };
}
