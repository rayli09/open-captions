// What macOS only offers through Objective-C or blocks, behind plain C calls for Rust:
// JavaScriptCore, Core Text, Metal and VideoToolbox. No drawing decisions are made here.
#import "mac.h"
#import <AVFoundation/AVFoundation.h>
#import <CoreText/CoreText.h>
#import <ImageIO/ImageIO.h>
#import <VideoToolbox/VideoToolbox.h>
#include <mach/mach_time.h>
#include <objc/runtime.h>

static NSString *text(const uint8_t *p, size_t n) { return [[NSString alloc] initWithBytes:p length:n encoding:NSUTF8StringEncoding]; }
int wrong(NSString *what) { fprintf(stderr, "%s\n", what.UTF8String); return -1; }
double mac_now(void) { static mach_timebase_info_data_t b; if (!b.denom) mach_timebase_info(&b); return mach_absolute_time() * 1e-9 * b.numer / b.denom; }

// ---- Fonts ----
#define FACES 4096
static CTFontRef faces[FACES];           // each at 1000 units to the em
static NSMutableArray<NSString *> *face_names;

static int css_weight(double w) {        // Core Text's weights, as the browser reads them
  static const double at[] = {-.8, -.6, -.4, 0, .23, .3, .4, .56, .62};
  int best = 3; for (int i = 0; i < 9; i++) if (fabs(at[i] - w) < fabs(at[best] - w)) best = i;
  return (best + 1) * 100;
}
// Whether a font has small capitals by Apple's own table of features.
static BOOL has_capitals(CTFontRef font) {
  for (NSDictionary *f in (NSArray *)CFBridgingRelease(CTFontCopyFeatures(font))) if ([f[(id)kCTFontFeatureTypeIdentifierKey] intValue] == kLetterCaseType)
    for (NSDictionary *s in f[(id)kCTFontFeatureTypeSelectorsKey]) if ([s[(id)kCTFontFeatureSelectorIdentifierKey] intValue] == kSmallCapsSelector) return YES;
  return NO;
}
// The member of a family nearest to a CSS weight, by the CSS rules.
// caps: 1 small capitals, 2 and for the large ones too. -1: no such family; -2: it has no small capitals.
static int face(NSString *family, int weight, int italic, int caps) {
  NSString *key = [NSString stringWithFormat:@"%@/%d/%d/%d", family, weight, italic, caps];
  if (!face_names) face_names = [NSMutableArray new];
  NSUInteger known = [face_names indexOfObject:key]; if (known != NSNotFound) return (int)known;
  CTFontDescriptorRef want = CTFontDescriptorCreateWithAttributes((CFDictionaryRef)@{(id)kCTFontFamilyNameAttribute: family});
  __attribute__((objc_precise_lifetime)) NSArray *all = CFBridgingRelease(CTFontDescriptorCreateMatchingFontDescriptors(want, (CFSetRef)[NSSet setWithObject:(id)kCTFontFamilyNameAttribute])); CFRelease(want);
  CTFontDescriptorRef best = NULL; double least = 1e9;
  for (id one in all) {
    NSDictionary *t = CFBridgingRelease(CTFontDescriptorCopyAttribute((__bridge CTFontDescriptorRef)one, kCTFontTraitsAttribute));
    uint32_t signs = [t[(id)kCTFontSymbolicTrait] unsignedIntValue]; int w = css_weight([t[(id)kCTFontWeightTrait] doubleValue]);
    double off = abs(w - weight); if (signs & (kCTFontTraitCondensed | kCTFontTraitExpanded)) off += 5e4;
    if (weight > 500 && w < weight) off += 1000; if (weight < 400 && w > weight) off += 1000; if (weight >= 400 && weight <= 500 && (w < weight ? 1 : w > 500)) off += w < weight ? 1000 : 2000;
    if (!!(signs & kCTFontTraitItalic) != !!italic) off += 1e5;
    if (off < least) { least = off; best = (__bridge CTFontDescriptorRef)one; }
  }
  if (face_names.count >= FACES) return -1;
  CTFontRef made = best ? CTFontCreateWithFontDescriptor(best, 1000, NULL) : CTFontCreateWithName((CFStringRef)family, 1000, NULL);
  if (!best) for (NSString *name in @[CFBridgingRelease(CTFontCopyPostScriptName(made)), CFBridgingRelease(CTFontCopyFullName(made))]) if (![name caseInsensitiveCompare:family]) goto found;   // one font by its own name
  if (!best) { CFRelease(made); return -1; }
found:
  if (caps) {
    // By the features the font has: OpenType's, or Apple's own, which make only small letters small capitals.
    __attribute__((objc_precise_lifetime)) NSData *table = CFBridgingRelease(CTFontCopyTable(made, kCTFontTableGSUB, kCTFontTableOptionNoOptions));
    __attribute__((objc_precise_lifetime)) NSData *own = CFBridgingRelease(CTFontCopyTable(made, kCTFontTableMorx, kCTFontTableOptionNoOptions));
    NSMutableArray *on = [NSMutableArray new];
    if (own && !table) { if (caps != 1 || !has_capitals(made)) { CFRelease(made); return -2; } [on addObject:@{(id)kCTFontFeatureTypeIdentifierKey: @(kLetterCaseType), (id)kCTFontFeatureSelectorIdentifierKey: @(kSmallCapsSelector)}]; }
    else for (NSString *tag in caps == 2 ? @[@"smcp", @"c2sc"] : @[@"smcp"]) {
      if (!table || [table rangeOfData:[tag dataUsingEncoding:NSASCIIStringEncoding] options:0 range:NSMakeRange(0, table.length)].location == NSNotFound) { CFRelease(made); return -2; }
      [on addObject:@{(id)kCTFontOpenTypeFeatureTag: tag, (id)kCTFontOpenTypeFeatureValue: @1}];
    }
    CTFontDescriptorRef more = CTFontDescriptorCreateWithAttributes((CFDictionaryRef)@{(id)kCTFontFeatureSettingsAttribute: on}); CTFontRef small = CTFontCreateCopyWithAttributes(made, 1000, NULL, more); CFRelease(more); CFRelease(made); made = small;
  }
  faces[face_names.count] = made; [face_names addObject:key];
  return (int)face_names.count - 1;
}
// How far the top of the em lies above the baseline, as Blink has it (simple_font_data.cc): in proportion to OS/2's typographic ascent and descent.
static double em_ascent(CTFontRef font, double size) {
  double up = CTFontGetAscent(font), down = CTFontGetDescent(font); NSData *t = CFBridgingRelease(CTFontCopyTable(font, kCTFontTableOS2, kCTFontTableOptionNoOptions));
  if (t.length >= 72) { const uint8_t *p = t.bytes; int16_t a = p[68] << 8 | p[69], d = p[70] << 8 | p[71]; if (a > 0 && d <= 0) { up = a; down = -d; } }
  return round(up * size / (up + down) * 64) / 64;
}
// Blink keeps the way from letter to letter in 65536ths of a pixel: the letter's own width, from single precision and cut off, and what
// kerning adds, rounded.
static double onward(double own, double way) { return (trunc((double)(float)own * 65536) + round((way - own) * 65536)) / 65536; }
// The number of a font that macOS chose for a letter the asked one lacks. -3: its letters are pictures.
static int stand_in(CTFontRef used) {
  NSString *key = [@"=" stringByAppendingString:CFBridgingRelease(CTFontCopyPostScriptName(used))]; NSUInteger known = [face_names indexOfObject:key]; if (known != NSNotFound) return (int)known;
  if (CTFontGetSymbolicTraits(used) & kCTFontTraitColorGlyphs) return -3; if (face_names.count >= FACES) return -1;
  faces[face_names.count] = CTFontCreateCopyWithAttributes(used, 1000, NULL, NULL); [face_names addObject:key]; return (int)face_names.count - 1;
}
// Width, ascent, descent, ink to the left, right, up and down, the em's top, then a piece for each font: its number, size, and each letter with its place, right and down.
// Like Blink, word by word: nothing is kerned with a space. The ink is that of the outlines (skia_text_metrics.cc).
// list: the fonts to look for each letter in; what is in none macOS finds. word: what every space gets besides; how: 1 without kerning, 2 not word by word, 4 without joined letters, 8 from right to left.
static NSArray *shape(NSArray *list, double size, NSString *s, double gap, double word, int how) {
  int f = [list[0] intValue];
  BOOL loose = how & 1, whole = how & 2, apart = how & 4 || gap, left = how & 8;
  // What is written from right to left is laid out as a line, not word by word.
  static NSCharacterSet *leftward; if (!leftward) { NSMutableCharacterSet *all = [NSMutableCharacterSet characterSetWithRange:NSMakeRange(0x590, 0x370)]; [all addCharactersInRange:NSMakeRange(0xfb1d, 0x1e3)]; [all addCharactersInRange:NSMakeRange(0xfe70, 0x8f)]; leftward = all; }
  if ([s rangeOfCharacterFromSet:leftward].location != NSNotFound) whole = YES; else left = NO;
  CTFontRef font = CTFontCreateCopyWithAttributes(faces[f], size, NULL, NULL); NSString *asked = CFBridgingRelease(CTFontCopyPostScriptName(font)), *family = CFBridgingRelease(CTFontCopyFamilyName(font));
  double up = round(CTFontGetAscent(font)), down = round(CTFontGetDescent(font)), wide = 0;
  if ([@[@"Times", @"Helvetica", @"Courier"] containsObject:family]) up += floor((up + down) * .15 + .5);   // as Blink does, to match other systems' fonts
  NSMutableArray *out = [NSMutableArray arrayWithObjects:@0, @(up), @(down), @0, @0, @0, @0, @(em_ascent(font, size)), nil]; CGRect ink = CGRectNull; NSMutableArray *piece = nil;
  BOOL heavy = CTFontGetSymbolicTraits(font) & kCTFontTraitBold;
  NSMutableDictionary *way = [@{(id)kCTFontAttributeName: (__bridge id)font, (id)kCTLigatureAttributeName: @(!apart)} mutableCopy]; if (loose) way[(id)kCTKernAttributeName] = @0;
  if (whole) { CTWritingDirection to = left ? kCTWritingDirectionRightToLeft : kCTWritingDirectionLeftToRight; CTParagraphStyleSetting set = {kCTParagraphStyleSpecifierBaseWritingDirection, sizeof to, &to}; way[(id)kCTParagraphStyleAttributeName] = CFBridgingRelease(CTParagraphStyleCreate(&set, 1)); }
  for (NSUInteger from = 0, to; from < s.length; from = to) {
    to = whole ? s.length : from + 1; if (!whole && [s characterAtIndex:from] != ' ') while (to < s.length && [s characterAtIndex:to] != ' ') to++;
    NSMutableAttributedString *a = [[NSMutableAttributedString alloc] initWithString:[s substringWithRange:NSMakeRange(from, to - from)] attributes:way];
    BOOL thin = NO; for (NSUInteger i = from, n; i < to; i += n) {
      NSRange one = [s rangeOfComposedCharacterSequenceAtIndex:i]; n = one.length; UniChar c[2] = {[s characterAtIndex:i], n > 1 ? [s characterAtIndex:i + 1] : 0}; CGGlyph g[2]; CFIndex wide = CFStringIsSurrogateHighCharacter(c[0]) ? 2 : 1; if (CTFontGetGlyphsForCharacters(font, c, g, wide)) continue;
      CTFontRef other = NULL; for (NSUInteger k = 1; !other && k < list.count; k++) if (CTFontGetGlyphsForCharacters(faces[[list[k] intValue]], c, g, wide)) other = CTFontCreateCopyWithAttributes(faces[[list[k] intValue]], size, NULL, NULL);
      // What macOS finds is a regular one: beside bold letters its family's bold is taken, if that has the letter.
      if (!other) { other = CTFontCreateForString(font, (CFStringRef)s, CFRangeMake(i, n)); if (heavy && !(CTFontGetSymbolicTraits(other) & kCTFontTraitBold)) { CTFontRef bold = CTFontCreateCopyWithSymbolicTraits(other, size, NULL, kCTFontTraitBold, kCTFontTraitBold); if (bold && CTFontGetGlyphsForCharacters(bold, c, g, wide)) { CFRelease(other); other = bold; } else { if (bold) CFRelease(bold); thin = YES; } } }
      [a addAttribute:(id)kCTFontAttributeName value:(__bridge id)other range:NSMakeRange(i - from, n)]; CFRelease(other);
    }
    if (thin) { CFRelease(font); return @[@(-4)]; }
    CTLineRef line = CTLineCreateWithAttributedString((CFAttributedStringRef)a); double x = wide, before = 0, own = 0, more = 0; BOOL last = NO;   // more: what comes after the letter before
    for (id r in (__bridge NSArray *)CTLineGetGlyphRuns(line)) {
      CTRunRef run = (__bridge CTRunRef)r; CFIndex n = CTRunGetGlyphCount(run); CGGlyph g[n]; CGPoint p[n];
      // Without joined letters Core Text hands back a font of its own, so fonts are told apart by name. Another one has the letters this one lacks.
      CTFontRef used = CFDictionaryGetValue(CTRunGetAttributes(run), kCTFontAttributeName); int by = f; if (![(__bridge_transfer NSString *)CTFontCopyPostScriptName(used) isEqual:asked]) by = stand_in(used); if (by < 0) { CFRelease(line); CFRelease(font); return @[@(by)]; }
      if (!piece || [piece[0] intValue] != by) [out addObject:piece = [NSMutableArray arrayWithObjects:@(by), @(size), nil]];
      CGSize step[n]; CFIndex of[n]; CTRunGetStringIndices(run, CFRangeMake(0, 0), of); CTRunGetGlyphs(run, CFRangeMake(0, 0), g); CTRunGetPositions(run, CFRangeMake(0, 0), p); CTFontGetAdvancesForGlyphs(used, kCTFontOrientationHorizontal, g, step, n);
      for (CFIndex i = 0; i < n; i++) {
        if (i || last) x += onward(own, p[i].x - before) + more;
        more = gap + (from + of[i] && [s characterAtIndex:from + of[i]] == ' ' ? word : 0); before = p[i].x; own = step[i].width; last = YES; [piece addObject:@(g[i])]; [piece addObject:@(x)]; [piece addObject:@(-p[i].y)];
        CGPathRef path = CTFontCreatePathForGlyph(used, g[i], NULL); if (!path) continue;
        CGRect b = CGPathGetBoundingBox(path); CGPathRelease(path); if (!CGRectIsEmpty(b)) ink = CGRectUnion(ink, CGRectOffset(b, x, p[i].y));
      }
    }
    wide = x + onward(own, CTLineGetTypographicBounds(line, NULL, NULL, NULL) - before) + more; CFRelease(line);
  }
  out[0] = @(wide);
  if (!CGRectIsNull(ink)) { out[3] = @(CGRectGetMinX(ink)); out[4] = @(CGRectGetMaxX(ink)); out[5] = @(CGRectGetMaxY(ink)); out[6] = @(-CGRectGetMinY(ink)); }
  CFRelease(font); return out;
}
// A face as Core Text has it: Skia makes its typeface of it.
const void *mac_face(int f) { return faces[f]; }

// ---- The page ----
static NSString *stills; static double fps_;
JSContext *page; static JSValue *seek, *picture; static NSString *fault;
id<MTLDevice> gpu;
int kinora_submit(const float *list, size_t n);   // main.rs: the engine
static JSValueRef submit(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) {
  JSObjectRef o = (JSObjectRef)v[0]; const float *list = (float *)((char *)JSObjectGetTypedArrayBytesPtr(c, o, NULL) + JSObjectGetTypedArrayByteOffset(c, o, NULL));
  if (kinora_submit(list, JSObjectGetTypedArrayLength(c, o, NULL)) && !fault) fault = @"the engine could not draw this"; return JSValueMakeUndefined(c);
}
int kinora_hit(const float *list, size_t n);
static uint8_t *bytes_of(JSContextRef c, JSValueRef v, size_t *n) { JSObjectRef o = (JSObjectRef)v; *n = JSObjectGetTypedArrayByteLength(c, o, NULL); return (uint8_t *)JSObjectGetTypedArrayBytesPtr(c, o, NULL) + JSObjectGetTypedArrayByteOffset(c, o, NULL); }
static JSValueRef hit(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) {
  size_t room; uint8_t *list = bytes_of(c, v[0], &room); return JSValueMakeBoolean(c, kinora_hit((float *)list, room / 4));
}
// A part of a canvas as bytes: read(canvas, x, y, w, h, into, plain) and write(canvas, x, y, w, h, from, where in it, bytes a row, plain).
// Red, green, blue, alpha. plain: not multiplied by alpha, which the canvas's own always are. Beside the canvas there is nothing.
static JSValueRef read_part(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) {
  int a[5]; for (int i = 0; i < 5; i++) a[i] = JSValueToNumber(c, v[i], NULL); size_t room; uint8_t *out = bytes_of(c, v[5], &room);
  if (room >= (size_t)a[3] * a[4] * 4) mac_read(a[0], a[1], a[2], a[3], a[4], out, JSValueToBoolean(c, v[6])); return JSValueMakeUndefined(c);
}
static JSValueRef write_part(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) {
  int a[9]; for (int i = 0; i < 9; i++) if (i != 5) a[i] = JSValueToNumber(c, v[i], NULL); size_t room; uint8_t *from = bytes_of(c, v[5], &room);
  if (room >= (size_t)a[6] + (size_t)a[7] * (a[4] - 1) + a[3] * 4) mac_write(a[0], a[1], a[2], a[3], a[4], from + a[6], a[7], a[8]); return JSValueMakeUndefined(c);
}
int mac_page(const uint8_t *dir, size_t dn, const uint8_t *stage_js, size_t sn, const uint8_t *canvas_js, size_t cn, float *about, size_t about_n) { @autoreleasepool {
  NSString *folder = text(dir, dn), *(^read)(NSString *) = ^(NSString *p) { return [NSString stringWithContentsOfFile:p encoding:NSUTF8StringEncoding error:nil]; };
  NSData *raw = [NSData dataWithContentsOfFile:[folder stringByAppendingPathComponent:@"stage.json"]]; if (!raw) return wrong(@"no stage.json in this folder");
  NSDictionary *s = [NSJSONSerialization JSONObjectWithData:raw options:0 error:nil]; NSArray *rate = [s[@"rate"] componentsSeparatedByString:@"/"];
  double fps = [rate[0] doubleValue] / [rate[1] doubleValue], frames = [s[@"frames"] doubleValue];
  NSDictionary *clip = @{@"words": s[@"words"], @"width": s[@"width"], @"height": s[@"height"], @"footage": @{@"width": s[@"footage"][0], @"height": s[@"footage"][1]}, @"fps": @(fps), @"frames": s[@"frames"], @"duration": @(frames / fps), @"layers": @[], @"look": NSNull.null, @"tracks": @{}, @"sound": NSNull.null};
  about[0] = [s[@"width"] floatValue]; about[1] = [s[@"height"] floatValue]; about[2] = fps; about[3] = frames;
  page = [JSContext new]; page.exceptionHandler = ^(JSContext *c, JSValue *e) { fault = [NSString stringWithFormat:@"%@ (line %@:%@, %@)", e, e[@"line"], e[@"column"], e[@"stack"]]; };
  JSValue *native = [JSValue valueWithNewObjectInContext:page]; page[@"native"] = native;
  native[@"face"] = ^(NSString *family, int weight, int italic, int caps) { return face(family, weight, italic, caps); };
  native[@"shape"] = ^(NSArray *f, double size, NSString *t, double gap, double word, int how) { return shape(f, size, t, gap, word, how); };
  native[@"submit"] = [JSValue valueWithJSValueRef:JSObjectMakeFunctionWithCallback(page.JSGlobalContextRef, NULL, submit) inContext:page]; gl_page(native);
  native[@"hit"] = [JSValue valueWithJSValueRef:JSObjectMakeFunctionWithCallback(page.JSGlobalContextRef, NULL, hit) inContext:page];
  native[@"read"] = [JSValue valueWithJSValueRef:JSObjectMakeFunctionWithCallback(page.JSGlobalContextRef, NULL, read_part) inContext:page]; native[@"write"] = [JSValue valueWithJSValueRef:JSObjectMakeFunctionWithCallback(page.JSGlobalContextRef, NULL, write_part) inContext:page];
  [page evaluateScript:text(canvas_js, cn)]; if (fault) return wrong(fault);
  NSString *json = [[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:clip options:0 error:nil] encoding:NSUTF8StringEncoding];
  // The footage is left out: a page that asks for it is refused.
  [page evaluateScript:[text(stage_js, sn) stringByReplacingOccurrencesOfString:@"__CLIP__" withString:json]];
  JSValue *code = [page[@"__page"] callWithArguments:@[read([folder stringByAppendingPathComponent:@"index.html"]) ?: @""]];
  if (!fault) [page evaluateScript:code.toString];
  if (fault) return wrong(fault);
  seek = [page evaluateScript:@"((t) => { globalThis.__fault = null; __seek(t).then(() => {}, (e) => { __fault = `${e.message}\\n${e.stack}`; }); })"]; picture = page[@"__picture"];
  return 0;
} }
// Moves the page to a time, which hands what it draws to the engine. canvas: the one that is the picture.
int mac_draw(double time, uint32_t *shown) { @autoreleasepool {
  [seek callWithArguments:@[@(time)]];
  JSValue *bad = page[@"__fault"]; if (bad.isString) fault = bad.toString;
  if (!fault) *shown = [picture callWithArguments:@[]].toUInt32;
  NSString *said = [page evaluateScript:@"__console()"].toString; if (said.length) fprintf(stderr, "%s\n", said.UTF8String);
  // What lies outside the proven ranges (src/proven.json): a video stops here, a folder of pictures tells and goes on.
  NSString *no = [page evaluateScript:@"__refused()"].toString; for (NSString *l in no.length ? [no componentsSeparatedByString:@"\n"] : @[]) fprintf(stderr, "refused %05.0f %s\n", round(time * fps_), l.UTF8String);
  if (no.length && !stills) return -1;
  if (fault) { wrong([NSString stringWithFormat:@"at %.3f s: %@", time, fault]); if (!stills) return -1; fault = nil; *shown = [picture callWithArguments:@[]].toUInt32; }   // a folder of pictures shows how far each got
  return 0;
} }

// ---- The graphics chip ----
#define ALIVE 8
static id<MTLCommandQueue> queue; static id<MTLComputePipelineState> plane_way;
static NSMutableDictionary<NSNumber *, id<MTLTexture>> *canvases;
static dispatch_semaphore_t room; static double wait_time; static _Atomic int failed;
id<MTLSharedEvent> drawn; uint64_t sent;

// device, queue: what Skia is given, so that its work and ours stand in one line.
// Skia writes its shaders with 16-bit numbers for a Mac's own Metal, but Chrome, which goes through Dawn, has it use 32 bits; a wide blur shows
// the rounding. So Skia's shaders are made full before they are compiled. Only what the processor fills keeps its layout.
static IMP as_written;
static NSRegularExpression *pattern(NSString *p) { return [NSRegularExpression regularExpressionWithPattern:p options:NSRegularExpressionAnchorsMatchLines error:nil]; }
static NSString *change(NSString *s, NSString *p, NSString *to) { return [pattern(p) stringByReplacingMatchesInString:s options:0 range:NSMakeRange(0, s.length) withTemplate:to]; }
static NSString *full(NSString *source) {
  NSMutableArray<NSString *> *kept = [NSMutableArray new]; NSMutableSet<NSArray *> *halves = [NSMutableSet new]; NSMutableString *s = [source mutableCopy];
  for (NSTextCheckingResult *r in [pattern(@"struct \\w*(?:Data|Uniforms)\\w* \\{[^}]*\\};") matchesInString:source options:0 range:NSMakeRange(0, source.length)].reverseObjectEnumerator) {
    NSString *b = [source substringWithRange:r.range]; [s replaceCharactersInRange:r.range withString:[NSString stringWithFormat:@"@@%lu@@", kept.count]]; [kept addObject:b];
    for (NSTextCheckingResult *f in [pattern(@"^\\s*(?:array<)?half(\\d?(?:x\\d)?)(?:, *\\d+>)? (\\w+);") matchesInString:b options:0 range:NSMakeRange(0, b.length)]) [halves addObject:@[[b substringWithRange:[f rangeAtIndex:1]], [b substringWithRange:[f rangeAtIndex:2]]]];
  }
  NSString *t = change(change(s, @"\\bhalf(\\d(?:x\\d)?)?\\b", @"float$1"), @"(\\d)h\\b", @"$1f");
  for (NSArray *f in halves) t = change(t, [NSString stringWithFormat:@"(_globals\\._anonInterface\\d+->(?:\\w+(?:\\[[^\\]]*\\])?\\.)?%@\\b(?:\\[[^\\]]*\\])?)", f[1]], [NSString stringWithFormat:@"float%@($1)", f[0]]);
  for (NSUInteger i = 0; i < kept.count; i++) t = [t stringByReplacingOccurrencesOfString:[NSString stringWithFormat:@"@@%lu@@", i] withString:kept[i]];
  return t;
}
static id compiled(id self, SEL how, NSString *source, MTLCompileOptions *options, NSError **e) {
  BOOL skia = [source containsString:@"_globals"] && [source containsString:@"half"];   // ANGLE's come through here too, and stay as they are
  return ((id(*)(id, SEL, id, id, NSError **))as_written)(self, how, skia ? full(source) : source, options, e);
}
int mac_gpu(const uint8_t *source, size_t n, void **device, void **line) { @autoreleasepool {
  gpu = MTLCreateSystemDefaultDevice(); queue = [gpu newCommandQueue]; canvases = [NSMutableDictionary new]; drawn = [gpu newSharedEvent]; room = dispatch_semaphore_create(ALIVE - 1);
  NSError *e; id<MTLLibrary> lib = [gpu newLibraryWithSource:text(source, n) options:nil error:&e]; if (!lib) return wrong(e.localizedDescription);
  plane_way = [gpu newComputePipelineStateWithFunction:[lib newFunctionWithName:@"planes"] error:&e]; if (!plane_way) return wrong(e.localizedDescription);
  as_written = method_setImplementation(class_getInstanceMethod(object_getClass(gpu), @selector(newLibraryWithSource:options:error:)), (IMP)compiled);
  *device = (__bridge void *)gpu; *line = (__bridge void *)queue; return 0;
} }

// ---- The video ----
static AVAssetWriter *writer; static AVAssetWriterInput *track; static AVAssetWriterInputPixelBufferAdaptor *into; static CVMetalTextureCacheRef cache;
static dispatch_queue_t order; static double write_time;
int mac_video(const uint8_t *path, size_t n, uint32_t w, uint32_t h, double fps) { @autoreleasepool {
  NSString *out = text(path, n); fps_ = fps; order = dispatch_queue_create("frames", DISPATCH_QUEUE_SERIAL);
  if (![out.pathExtension isEqual:@"mp4"]) { stills = out; [NSFileManager.defaultManager createDirectoryAtPath:out withIntermediateDirectories:YES attributes:nil error:nil]; return 0; }
  NSURL *url = [NSURL fileURLWithPath:out]; [NSFileManager.defaultManager removeItemAtURL:url error:nil];
  NSError *e; writer = [AVAssetWriter assetWriterWithURL:url fileType:AVFileTypeMPEG4 error:&e]; if (!writer) return wrong(e.description);
  track = [AVAssetWriterInput assetWriterInputWithMediaType:AVMediaTypeVideo outputSettings:@{AVVideoCodecKey: AVVideoCodecTypeH264, AVVideoWidthKey: @(w), AVVideoHeightKey: @(h),
    AVVideoColorPropertiesKey: @{AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2},
    AVVideoCompressionPropertiesKey: @{AVVideoQualityKey: @.73, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoAllowFrameReorderingKey: @NO, AVVideoExpectedSourceFrameRateKey: @(fps)}}];
  track.expectsMediaDataInRealTime = NO; track.mediaTimeScale = 90000;
  into = [AVAssetWriterInputPixelBufferAdaptor assetWriterInputPixelBufferAdaptorWithAssetWriterInput:track sourcePixelBufferAttributes:@{(id)kCVPixelBufferPixelFormatTypeKey: @(kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange), (id)kCVPixelBufferWidthKey: @(w), (id)kCVPixelBufferHeightKey: @(h), (id)kCVPixelBufferIOSurfacePropertiesKey: @{}, (id)kCVPixelBufferMetalCompatibilityKey: @YES}];
  [writer addInput:track]; if (![writer startWriting]) return wrong(writer.error.description); [writer startSessionAtSourceTime:kCMTimeZero];
  CVMetalTextureCacheCreate(NULL, NULL, gpu, NULL, &cache); return 0;
} }
static dispatch_group_t saving; static dispatch_semaphore_t hands;   // pictures are packed by several hands at once
static void save(id<MTLTexture> t, NSString *path) {
  if (!saving) { saving = dispatch_group_create(); hands = dispatch_semaphore_create(8); } dispatch_semaphore_wait(hands, DISPATCH_TIME_FOREVER);
  size_t w = t.width, h = t.height; uint8_t *raw = malloc(w * h * 4); [t getBytes:raw bytesPerRow:w * 4 fromRegion:MTLRegionMake2D(0, 0, w, h) mipmapLevel:0];
  dispatch_group_async(saving, dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{ @autoreleasepool {
  for (size_t i = 0; i < w * h * 4; i += 4) { int bare = 255 - raw[i + 3]; raw[i] += bare; raw[i + 1] += bare; raw[i + 2] += bare; }   // a page is white where nothing is drawn
  CGColorSpaceRef rgb = CGColorSpaceCreateWithName(kCGColorSpaceSRGB); CGContextRef c = CGBitmapContextCreate(raw, w, h, 8, w * 4, rgb, kCGBitmapByteOrder32Little | (CGBitmapInfo)kCGImageAlphaNoneSkipFirst); CGImageRef i = CGBitmapContextCreateImage(c);
  CGImageDestinationRef d = CGImageDestinationCreateWithURL((CFURLRef)[NSURL fileURLWithPath:path], CFSTR("public.png"), 1, NULL); CGImageDestinationAddImage(d, i, NULL); if (!CGImageDestinationFinalize(d)) failed = 1;
  CFRelease(d); CGImageRelease(i); CGContextRelease(c); CGColorSpaceRelease(rgb); free(raw); dispatch_semaphore_signal(hands); } });
}
static id<MTLTexture> made(uint32_t number, uint32_t w, uint32_t h, MTLPixelFormat form) {
  id<MTLTexture> t = canvases[@(number)]; if (t && (!w || (t.width == w && t.height == h))) return t; if (!w) return nil;
  MTLTextureDescriptor *d = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:form width:w height:h mipmapped:NO]; d.usage = MTLTextureUsageRenderTarget | MTLTextureUsageShaderRead; d.storageMode = stills ? MTLStorageModeShared : MTLStorageModePrivate;
  return canvases[@(number)] = [gpu newTextureWithDescriptor:d];
}
id<MTLTexture> canvas(uint32_t number, uint32_t w, uint32_t h) { return made(number, w, h, MTLPixelFormatBGRA8Unorm); }
id<MTLTexture> gl_canvas(uint32_t number, uint32_t w, uint32_t h) { return made(number, w, h, MTLPixelFormatRGBA8Unorm); }
// A canvas's texture for Skia; w 0: as it is.
void *mac_texture(uint32_t number, uint32_t w, uint32_t h) { return (__bridge void *)canvas(number, w, h); }
void mac_size(uint32_t number, uint32_t *size) { id<MTLTexture> t = canvases[@(number)]; size[0] = (uint32_t)t.width; size[1] = (uint32_t)t.height; }
// What is sent to the queue after this waits until all of WebGL's work so far is done.
void mac_await(void) {
  if (gl_sent <= gl_awaited) return;
  gl_awaited = gl_sent; id<MTLCommandBuffer> b = [queue commandBuffer]; [b encodeWaitForEvent:gl_drawn value:gl_sent]; [b commit];
}
int kinora_flush(void);   // main.rs: Skia hands its drawing to the queue
static id<MTLCommandBuffer> opened(void) { if (kinora_flush()) failed = 1; mac_await(); return [queue commandBuffer]; }
static void close_(id<MTLCommandBuffer> b, BOOL frame) {
  [b encodeSignalEvent:drawn value:++sent];
  [b addCompletedHandler:^(id<MTLCommandBuffer> w) { if (w.error) { wrong(w.error.description); failed = 1; } if (frame) dispatch_semaphore_signal(room); }];
  [b commit];
}
void mac_commit(void) { close_(opened(), NO); }
void mac_read(uint32_t number, int x, int y, int w, int h, uint8_t *out, int plain) { @autoreleasepool {
  id<MTLTexture> t = canvases[@(number)]; memset(out, 0, (size_t)w * h * 4); int l = MAX(0, x), up = MAX(0, y), r = MIN(x + w, (int)t.width), d = MIN(y + h, (int)t.height), wide = r - l, high = d - up; if (!t || wide <= 0 || high <= 0) return;
  id<MTLBuffer> b = [gpu newBufferWithLength:(size_t)wide * high * 4 options:MTLResourceStorageModeShared]; id<MTLCommandBuffer> mine = opened(); id<MTLBlitCommandEncoder> k = [mine blitCommandEncoder];
  [k copyFromTexture:t sourceSlice:0 sourceLevel:0 sourceOrigin:MTLOriginMake(l, up, 0) sourceSize:MTLSizeMake(wide, high, 1) toBuffer:b destinationOffset:0 destinationBytesPerRow:wide * 4 destinationBytesPerImage:(size_t)wide * high * 4]; [k endEncoding];
  close_(mine, NO); [mine waitUntilCompleted]; int red = t.pixelFormat == MTLPixelFormatBGRA8Unorm ? 2 : 0;
  for (int j = 0; j < high; j++) { const uint8_t *p = (const uint8_t *)b.contents + (size_t)j * wide * 4; uint8_t *q = out + ((size_t)(j + up - y) * w + l - x) * 4;
    for (int i = 0; i < wide; i++, p += 4, q += 4) { uint8_t c[4] = {p[red], p[1], p[2 - red], p[3]}; if (plain && c[3] < 255) for (int n = 0; n < 3; n++) c[n] = c[3] ? MIN(255, (int)(c[n] * (255.f / c[3]) + .5f)) : 0; memcpy(q, c, 4); } }
} }
void mac_write(uint32_t number, int x, int y, int w, int h, const uint8_t *from, int row, int plain) { @autoreleasepool {
  id<MTLTexture> t = canvases[@(number)]; if (!t || x < 0 || y < 0 || x + w > (int)t.width || y + h > (int)t.height) return; int red = t.pixelFormat == MTLPixelFormatBGRA8Unorm ? 2 : 0;
  id<MTLBuffer> b = [gpu newBufferWithLength:(size_t)w * h * 4 options:MTLResourceStorageModeShared]; uint8_t *q = b.contents;
  for (int j = 0; j < h; j++) { const uint8_t *p = from + (size_t)j * row; for (int i = 0; i < w; i++, p += 4, q += 4) { int a = p[3]; for (int n = 0; n < 3; n++) q[n == 1 ? 1 : n == 0 ? red : 2 - red] = plain && a < 255 ? (int)(p[n] * (a / 255.f) + .5f) : p[n]; q[3] = a; } }
  id<MTLCommandBuffer> mine = opened(); id<MTLBlitCommandEncoder> k = [mine blitCommandEncoder]; [k copyFromBuffer:b sourceOffset:0 sourceBytesPerRow:w * 4 sourceBytesPerImage:(size_t)w * h * 4 sourceSize:MTLSizeMake(w, h, 1) toTexture:t destinationSlice:0 destinationLevel:0 destinationOrigin:MTLOriginMake(x, y, 0)]; [k endEncoding]; close_(mine, NO);
} }
// A canvas becomes a frame of the video, or a picture in the folder.
int mac_show(int64_t frame, uint32_t shown) { @autoreleasepool {
  double t0 = mac_now(); dispatch_semaphore_wait(room, DISPATCH_TIME_FOREVER); wait_time += mac_now() - t0; id<MTLCommandBuffer> mine = opened(); id<MTLTexture> made = canvases[@(shown)];
  if (stills) { close_(mine, YES); [mine waitUntilCompleted]; save(made, [stills stringByAppendingPathComponent:[NSString stringWithFormat:@"%05lld.png", frame]]); return 0; }
  CVPixelBufferRef image = NULL; CVMetalTextureRef light = NULL, tint = NULL;
  if (CVPixelBufferPoolCreatePixelBuffer(NULL, into.pixelBufferPool, &image)) return wrong(@"no room for a frame of video"); size_t w = CVPixelBufferGetWidth(image), h = CVPixelBufferGetHeight(image);
  CVMetalTextureCacheCreateTextureFromImage(NULL, cache, image, NULL, MTLPixelFormatR8Unorm, w, h, 0, &light); CVMetalTextureCacheCreateTextureFromImage(NULL, cache, image, NULL, MTLPixelFormatRG8Unorm, w / 2, h / 2, 1, &tint);
  id<MTLComputeCommandEncoder> c = [mine computeCommandEncoder]; [c setComputePipelineState:plane_way]; [c setTexture:made atIndex:0]; [c setTexture:CVMetalTextureGetTexture(light) atIndex:1]; [c setTexture:CVMetalTextureGetTexture(tint) atIndex:2]; [c dispatchThreads:MTLSizeMake(w / 2, h / 2, 1) threadsPerThreadgroup:MTLSizeMake(32, 8, 1)]; [c endEncoding];
  close_(mine, YES);
  dispatch_async(order, ^{ @autoreleasepool {
    [mine waitUntilCompleted]; double t = mac_now(); while (!track.readyForMoreMediaData) usleep(200);
    if (![into appendPixelBuffer:image withPresentationTime:CMTimeMakeWithSeconds(frame / fps_, 90000)]) { wrong(writer.error.description); failed = 1; }
    write_time += mac_now() - t; CFRelease(light); CFRelease(tint); CVPixelBufferRelease(image);
  } });
  return failed ? wrong(@"a frame failed") : 0;
} }
// times: waiting for a free slot, the writer's queue, the last frames of video.
int mac_finish(double *times, size_t n) {
  double t = mac_now(); dispatch_sync(order, ^{}); if (saving) dispatch_group_wait(saving, DISPATCH_TIME_FOREVER);
  if (writer) { [track markAsFinished]; dispatch_semaphore_t done = dispatch_semaphore_create(0); [writer finishWritingWithCompletionHandler:^{ dispatch_semaphore_signal(done); }]; dispatch_semaphore_wait(done, DISPATCH_TIME_FOREVER); if (writer.status != AVAssetWriterStatusCompleted) return wrong(writer.error.description); }
  times[0] = wait_time; times[1] = write_time; times[2] = mac_now() - t; return failed ? -1 : 0;
}
