// What macOS only offers through Objective-C or blocks, behind plain C calls for Rust:
// JavaScriptCore, Core Text, Metal and VideoToolbox. No drawing decisions are made here.
#import <AVFoundation/AVFoundation.h>
#import <CoreText/CoreText.h>
#import <ImageIO/ImageIO.h>
#import <JavaScriptCore/JavaScriptCore.h>
#import <Metal/Metal.h>
#import <VideoToolbox/VideoToolbox.h>
#include <mach/mach_time.h>

static NSString *text(const uint8_t *p, size_t n) { return [[NSString alloc] initWithBytes:p length:n encoding:NSUTF8StringEncoding]; }
static int wrong(NSString *what) { fprintf(stderr, "%s\n", what.UTF8String); return -1; }
double mac_now(void) { static mach_timebase_info_data_t b; if (!b.denom) mach_timebase_info(&b); return mach_absolute_time() * 1e-9 * b.numer / b.denom; }

// ---- Fonts ----
#define FACES 256
static CTFontRef faces[FACES];           // each at 1000 units to the em
static NSMutableArray<NSString *> *face_names;

static int css_weight(double w) {        // Core Text's weights, as the browser reads them
  static const double at[] = {-.8, -.6, -.4, 0, .23, .3, .4, .56, .62};
  int best = 3; for (int i = 0; i < 9; i++) if (fabs(at[i] - w) < fabs(at[best] - w)) best = i;
  return (best + 1) * 100;
}
// The member of a family nearest to a CSS weight, by the CSS rules.
static int face(NSString *family, int weight, int italic) {
  NSString *key = [NSString stringWithFormat:@"%@/%d/%d", family, weight, italic];
  if (!face_names) face_names = [NSMutableArray new];
  NSUInteger known = [face_names indexOfObject:key]; if (known != NSNotFound) return (int)known;
  CTFontDescriptorRef want = CTFontDescriptorCreateWithAttributes((CFDictionaryRef)@{(id)kCTFontFamilyNameAttribute: family});
  __attribute__((objc_precise_lifetime)) NSArray *all = CFBridgingRelease(CTFontDescriptorCreateMatchingFontDescriptors(want, (CFSetRef)[NSSet setWithObject:(id)kCTFontFamilyNameAttribute])); CFRelease(want);
  CTFontDescriptorRef best = NULL; double least = 1e9;
  for (id one in all) {
    NSDictionary *t = CFBridgingRelease(CTFontDescriptorCopyAttribute((__bridge CTFontDescriptorRef)one, kCTFontTraitsAttribute));
    uint32_t signs = [t[(id)kCTFontSymbolicTrait] unsignedIntValue]; int w = css_weight([t[(id)kCTFontWeightTrait] doubleValue]);
    if ((signs & kCTFontTraitCondensed) || (signs & kCTFontTraitExpanded)) continue;
    double off = abs(w - weight);
    if (weight > 500 && w < weight) off += 1000; if (weight < 400 && w > weight) off += 1000; if (weight >= 400 && weight <= 500 && (w < weight ? 1 : w > 500)) off += w < weight ? 1000 : 2000;
    if (!!(signs & kCTFontTraitItalic) != !!italic) off += 1e5;
    if (off < least) { least = off; best = (__bridge CTFontDescriptorRef)one; }
  }
  if (!best || face_names.count >= FACES) return -1;
  faces[face_names.count] = CTFontCreateWithFontDescriptor(best, 1000, NULL); [face_names addObject:key];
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
// Width, ascent, descent, ink to the left, right, up and down, the em's top, then each letter and its place.
// Like Blink, word by word: nothing is kerned with a space. The ink is that of the outlines (skia_text_metrics.cc).
static NSArray *shape(int f, double size, NSString *s, double gap) {
  CTFontRef font = CTFontCreateCopyWithAttributes(faces[f], size, NULL, NULL); NSString *asked = CFBridgingRelease(CTFontCopyPostScriptName(font)), *family = CFBridgingRelease(CTFontCopyFamilyName(font));
  double up = round(CTFontGetAscent(font)), down = round(CTFontGetDescent(font)), wide = 0;
  if ([@[@"Times", @"Helvetica", @"Courier"] containsObject:family]) up += floor((up + down) * .15 + .5);   // as Blink does, to match other systems' fonts
  NSMutableArray *out = [NSMutableArray arrayWithObjects:@0, @(up), @(down), @0, @0, @0, @0, @(em_ascent(font, size)), nil]; CGRect ink = CGRectNull;
  for (NSUInteger from = 0, to; from < s.length; from = to) {
    to = from + 1; if ([s characterAtIndex:from] != ' ') while (to < s.length && [s characterAtIndex:to] != ' ') to++;
    NSAttributedString *a = [[NSAttributedString alloc] initWithString:[s substringWithRange:NSMakeRange(from, to - from)] attributes:@{(id)kCTFontAttributeName: (__bridge id)font, (id)kCTLigatureAttributeName: @(!gap)}];
    CTLineRef line = CTLineCreateWithAttributedString((CFAttributedStringRef)a); double x = wide, before = 0, own = 0; BOOL last = NO;
    for (id r in (__bridge NSArray *)CTLineGetGlyphRuns(line)) {
      CTRunRef run = (__bridge CTRunRef)r; CFIndex n = CTRunGetGlyphCount(run); CGGlyph g[n]; CGPoint p[n];
      // Without joined letters Core Text hands back a font of its own, so fonts are told apart by name.
      if (![(__bridge_transfer NSString *)CTFontCopyPostScriptName(CFDictionaryGetValue(CTRunGetAttributes(run), kCTFontAttributeName)) isEqual:asked]) wrong([NSString stringWithFormat:@"a letter of \"%@\" is not in the font", s]);
      CGSize step[n]; CTRunGetGlyphs(run, CFRangeMake(0, 0), g); CTRunGetPositions(run, CFRangeMake(0, 0), p); CTFontGetAdvancesForGlyphs(font, kCTFontOrientationHorizontal, g, step, n);
      for (CFIndex i = 0; i < n; i++) {
        if (i || last) x += onward(own, p[i].x - before) + gap;
        before = p[i].x; own = step[i].width; last = YES; [out addObject:@(g[i])]; [out addObject:@(x)];
        CGPathRef path = CTFontCreatePathForGlyph(font, g[i], NULL); if (!path) continue;
        CGRect b = CGPathGetBoundingBox(path); CGPathRelease(path); if (!CGRectIsEmpty(b)) ink = CGRectUnion(ink, CGRectOffset(b, x, p[i].y));
      }
    }
    wide = x + onward(own, CTLineGetTypographicBounds(line, NULL, NULL, NULL) - before) + (last ? gap : 0); CFRelease(line);
  }
  out[0] = @(wide);
  if (!CGRectIsNull(ink)) { out[3] = @(CGRectGetMinX(ink)); out[4] = @(CGRectGetMaxX(ink)); out[5] = @(CGRectGetMaxY(ink)); out[6] = @(-CGRectGetMinY(ink)); }
  CFRelease(font); return out;
}
// A letter's outline, 64 units to the em as Skia keeps it in single precision, y down: the numbers canvas.js uses for paths.
struct Sink { float *out; size_t room, n; };
static void add(struct Sink *s, int verb, const CGPoint *p, int points) {
  if (s->n + 1 + 2 * points <= s->room) { s->out[s->n] = verb; for (int i = 0; i < points; i++) { s->out[s->n + 1 + 2 * i] = p[i].x * .064; s->out[s->n + 2 + 2 * i] = -p[i].y * .064; } }
  s->n += 1 + 2 * points;
}
static void each(void *info, const CGPathElement *e) { static const int points[] = {1, 1, 2, 3, 0}; add(info, e->type, e->points, points[e->type]); }
int64_t mac_outline(int f, uint32_t glyph, float *out, size_t room) {
  CGPathRef path = CTFontCreatePathForGlyph(faces[f], glyph, NULL); struct Sink s = {out, room, 0};
  if (path) { CGPathApply(path, &s, each); CGPathRelease(path); }
  return s.n;
}

// ---- The page ----
static NSString *stills; static double fps_;
static JSContext *page; static JSValue *seek, *picture, *take; static NSString *fault;
static id<MTLDevice> gpu;
int mac_page(const uint8_t *dir, size_t dn, const uint8_t *stage_js, size_t sn, const uint8_t *canvas_js, size_t cn, float *about, size_t about_n) { @autoreleasepool {
  NSString *folder = text(dir, dn), *(^read)(NSString *) = ^(NSString *p) { return [NSString stringWithContentsOfFile:p encoding:NSUTF8StringEncoding error:nil]; };
  NSData *raw = [NSData dataWithContentsOfFile:[folder stringByAppendingPathComponent:@"stage.json"]]; if (!raw) return wrong(@"no stage.json in this folder");
  NSDictionary *s = [NSJSONSerialization JSONObjectWithData:raw options:0 error:nil]; NSArray *rate = [s[@"rate"] componentsSeparatedByString:@"/"];
  double fps = [rate[0] doubleValue] / [rate[1] doubleValue], frames = [s[@"frames"] doubleValue];
  NSDictionary *clip = @{@"words": s[@"words"], @"width": s[@"width"], @"height": s[@"height"], @"footage": @{@"width": s[@"footage"][0], @"height": s[@"footage"][1]}, @"fps": @(fps), @"frames": s[@"frames"], @"duration": @(frames / fps), @"layers": @[], @"look": NSNull.null, @"tracks": @{}, @"sound": NSNull.null};
  about[0] = [s[@"width"] floatValue]; about[1] = [s[@"height"] floatValue]; about[2] = fps; about[3] = frames;
  page = [JSContext new]; page.exceptionHandler = ^(JSContext *c, JSValue *e) { fault = [NSString stringWithFormat:@"%@ (%@)", e, e[@"stack"]]; };
  JSValue *native = [JSValue valueWithNewObjectInContext:page]; page[@"native"] = native;
  native[@"face"] = ^(NSString *family, int weight, int italic) { return face(family, weight, italic); };
  native[@"shape"] = ^(int f, double size, NSString *t, double gap) { return shape(f, size, t, gap); };
  [page evaluateScript:text(canvas_js, cn)];
  NSString *json = [[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:clip options:0 error:nil] encoding:NSUTF8StringEncoding];
  // The footage is left out: a page that asks for it is refused.
  [page evaluateScript:[text(stage_js, sn) stringByReplacingOccurrencesOfString:@"__CLIP__" withString:json]];
  JSValue *code = [page[@"__page"] callWithArguments:@[read([folder stringByAppendingPathComponent:@"index.html"]) ?: @""]];
  if (!fault) [page evaluateScript:code.toString];
  if (fault) return wrong(fault);
  seek = [page evaluateScript:@"((t) => { globalThis.__fault = null; __seek(t).then(() => {}, (e) => { __fault = `${e.message}\\n${e.stack}`; }); })"]; picture = page[@"__picture"]; take = page[@"__frame"];
  return 0;
} }
// Moves the page to a time and copies out what it drew. Gives how many numbers that is, which may be more than there is room for.
static JSValueRef list; static float *list_at; static size_t list_n;
int64_t mac_draw(double time, uint32_t *canvas) { @autoreleasepool {
  [seek callWithArguments:@[@(time)]];
  JSValue *bad = page[@"__fault"]; if (bad.isString) fault = bad.toString;
  NSString *said = [page evaluateScript:@"__console()"].toString; if (said.length) fprintf(stderr, "%s\n", said.UTF8String);
  // What lies outside the proven ranges (src/proven.json): a video stops here, a folder of pictures tells and goes on.
  NSString *no = [page evaluateScript:@"__refused()"].toString; for (NSString *l in no.length ? [no componentsSeparatedByString:@"\n"] : @[]) fprintf(stderr, "refused %05.0f %s\n", round(time * fps_), l.UTF8String);
  if (no.length && !stills) return -1;
  if (fault) { wrong([NSString stringWithFormat:@"at %.3f s: %@", time, fault]); if (!stills) return -1; fault = nil; }   // a folder of pictures shows how far each got
  *canvas = [picture callWithArguments:@[]].toUInt32;
  JSValue *l = [take callWithArguments:@[]]; if (fault) return wrong(fault);
  JSContextRef c = page.JSGlobalContextRef; JSObjectRef o = (JSObjectRef)l.JSValueRef;
  list_at = (float *)((char *)JSObjectGetTypedArrayBytesPtr(c, o, NULL) + JSObjectGetTypedArrayByteOffset(c, o, NULL)); list_n = JSObjectGetTypedArrayLength(c, o, NULL);
  return list_n;
} }
void mac_take(float *out, size_t n) { memcpy(out, list_at, MIN(n, list_n) * sizeof(float)); }

// ---- The graphics chip ----
#define ALIVE 8
enum { SHEET_W = 4096, SHEET_H = 16384, LETTERS = 4096 };
typedef struct { uint32_t canvas, width, height, clear, first, count; int32_t source; uint32_t sampled; } Pass;
static id<MTLCommandQueue> queue; static id<MTLRenderPipelineState> edge_way, shape_way, four_way, split_way, mean_way; static id<MTLComputePipelineState> plane_way;
static id<MTLTexture> sheet, letters; static NSMutableDictionary<NSNumber *, id<MTLTexture>> *canvases;
static id<MTLBuffer> kept[ALIVE][2]; static int turn; static dispatch_semaphore_t room; static double gpu_time;

int mac_gpu(const uint8_t *source, size_t n) { @autoreleasepool {
  gpu = MTLCreateSystemDefaultDevice(); queue = [gpu newCommandQueue]; canvases = [NSMutableDictionary new]; room = dispatch_semaphore_create(ALIVE - 1);
  NSError *e; id<MTLLibrary> lib = [gpu newLibraryWithSource:text(source, n) options:nil error:&e]; if (!lib) return wrong(e.localizedDescription);
  MTLRenderPipelineDescriptor *d = [MTLRenderPipelineDescriptor new];
  d.vertexFunction = [lib newFunctionWithName:@"edge_vertex"]; d.fragmentFunction = [lib newFunctionWithName:@"edge_fragment"];
  d.colorAttachments[0].pixelFormat = MTLPixelFormatRGBA16Float; d.colorAttachments[0].blendingEnabled = YES;
  d.colorAttachments[0].sourceRGBBlendFactor = d.colorAttachments[0].destinationRGBBlendFactor = MTLBlendFactorOne;
  d.colorAttachments[0].sourceAlphaBlendFactor = d.colorAttachments[0].destinationAlphaBlendFactor = MTLBlendFactorOne;
  edge_way = [gpu newRenderPipelineStateWithDescriptor:d error:&e]; if (!edge_way) return wrong(e.localizedDescription);
  d = [MTLRenderPipelineDescriptor new]; d.vertexFunction = [lib newFunctionWithName:@"shape_vertex"]; d.fragmentFunction = [lib newFunctionWithName:@"shape_fragment"];
  d.colorAttachments[0].pixelFormat = MTLPixelFormatBGRA8Unorm;
  shape_way = [gpu newRenderPipelineStateWithDescriptor:d error:&e]; if (!shape_way) return wrong(e.localizedDescription);
  for (int k = 0; k < 5; k++) d.colorAttachments[k].pixelFormat = MTLPixelFormatBGRA8Unorm;
  id<MTLRenderPipelineState> __strong *ways[] = {&four_way, &split_way, &mean_way}; NSString *names[] = {@"shape_fragment_four", @"split_fragment", @"mean_fragment"};
  for (int i = 0; i < 3; i++) {
    if (i) d.vertexFunction = [lib newFunctionWithName:@"all_vertex"]; d.fragmentFunction = [lib newFunctionWithName:names[i]];
    for (int k = 0; k < 5; k++) d.colorAttachments[k].writeMask = (k == 4) == (i == 2) ? MTLColorWriteMaskAll : MTLColorWriteMaskNone;
    *ways[i] = [gpu newRenderPipelineStateWithDescriptor:d error:&e]; if (!*ways[i]) return wrong(e.localizedDescription);
  }
  plane_way = [gpu newComputePipelineStateWithFunction:[lib newFunctionWithName:@"planes"] error:&e]; if (!plane_way) return wrong(e.localizedDescription);
  MTLTextureDescriptor *t = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatRGBA16Float width:SHEET_W height:SHEET_H mipmapped:NO];
  t.usage = MTLTextureUsageRenderTarget | MTLTextureUsageShaderRead; t.storageMode = MTLStorageModePrivate; sheet = [gpu newTextureWithDescriptor:t];
  t = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatR8Unorm width:LETTERS height:LETTERS mipmapped:NO]; t.storageMode = MTLStorageModeShared; letters = [gpu newTextureWithDescriptor:t];
  return 0;
} }

// Skia thins or thickens letters by how light their colour is, 0 to 7, as if they were mixed in linear light
// (SkTMaskGamma_build_correcting_lut in SkMaskGamma.cpp, BSD, see NOTICES).
static double to_linear(double v) { return v <= .04045 ? v / 12.92 : pow((v + .055) / 1.055, 2.4); }
static double from_linear(double v) { return v <= .0031308 ? v * 12.92 : 1.055 * pow(v, 1 / 2.4) - .055; }
static const uint8_t *thickness(uint32_t light) {
  static uint8_t tables[8][256]; static int made; if (made) return tables[light];
  for (int l = 0; l < 8; l++) { double ink = (l << 5 | l << 2 | l >> 1) / 255., ground = 1 - ink;
    for (int i = 0; i < 256; i++) { double a = i / 255.; tables[l][i] = lround(255 * (from_linear(to_linear(ink) * a + (1 - a) * to_linear(ground)) - ground) / (ink - ground)); } }
  made = 1; return tables[light];
}

// One letter as Skia has macOS draw it: black on white, smoothed, at a quarter of a pixel, its gamma of 2 undone (ported from
// SkScalerContext_mac_ct.cpp, BSD, see NOTICES). m: its transform, y down. where: left, top, width, height.
static uint8_t ink[258 * 258];
// Puts w x h bytes in the letter sheet and gives their place there.
static int x, y, row;
int mac_keep(const uint8_t *bytes, int w, int h, int32_t *place, size_t n) {
  if (x + w > LETTERS) { x = 0; y += row; row = 0; } if (y + h > LETTERS) return 2;
  [letters replaceRegion:MTLRegionMake2D(x, y, w, h) mipmapLevel:0 withBytes:bytes bytesPerRow:w];
  place[0] = x; place[1] = y; x += w; row = MAX(row, h); return 0;
}
// Empties the letter sheet, once no frame that is still being drawn reads it.
void mac_new_letters(void) { for (int i = 1; i < ALIVE; i++) dispatch_semaphore_wait(room, DISPATCH_TIME_FOREVER); for (int i = 1; i < ALIVE; i++) dispatch_semaphore_signal(room); x = y = row = 0; }
static int ink_of(int f, double size, float a, float b, float c, float d, uint32_t glyph, float sub_x, float sub_y, int32_t *where) {
  static uint32_t *ground; static CGContextRef draw; enum { N = 320 };
  if (!draw) { ground = calloc(N * N, 4); CGColorSpaceRef rgb = CGColorSpaceCreateDeviceRGB(); draw = CGBitmapContextCreate(ground, N, N, 8, N * 4, rgb, kCGBitmapByteOrder32Host | (CGBitmapInfo)kCGImageAlphaNoneSkipFirst); CGColorSpaceRelease(rgb);
    CGContextSetAllowsFontSubpixelQuantization(draw, false); CGContextSetShouldSubpixelQuantizeFonts(draw, false); CGContextSetAllowsFontSubpixelPositioning(draw, true); CGContextSetShouldSubpixelPositionFonts(draw, true);
    CGContextSetShouldAntialias(draw, true); CGContextSetShouldSmoothFonts(draw, true); CGContextSetGrayFillColor(draw, 0, 1); }
  static CTFontRef font; static int font_f = -1; static double font_size; static struct { float a, b, c, d; } font_m;
  static CGAffineTransform m;
  if (font_f != f || font_size != size || font_m.a != a || font_m.b != b || font_m.c != c || font_m.d != d) { if (font) CFRelease(font); font = CTFontCreateCopyWithAttributes(faces[f], size, NULL, NULL); font_f = f; font_size = size; font_m.a = a; font_m.b = b; font_m.c = c; font_m.d = d; m = CGAffineTransformMake(a, -b, -c, d, 0, 0); }
  CGGlyph g = glyph; CGRect box; CTFontGetBoundingRectsForGlyphs(font, kCTFontOrientationHorizontal, &g, &box, 1); box = CGRectApplyAffineTransform(box, m);
  if (CGRectIsEmpty(box)) { memset(where, 0, 16); return 0; }
  int left = floor(box.origin.x) - 1, top = floor(-CGRectGetMaxY(box)) - 1, right = ceil(CGRectGetMaxX(box) + sub_x) + 1, foot = ceil(-box.origin.y + sub_y) + 1, w = right - left, h = foot - top;
  if (w > 258 || h > 258) return 1;                                  // too large for a letter: draw its outline
  memset(ground, 255, N * N * 4); CGContextSetTextMatrix(draw, m);
  CGPoint p = CGPointApplyAffineTransform(CGPointMake(-left + sub_x, foot - sub_y), CGAffineTransformInvert(m));
  CTFontDrawGlyphs(font, &g, &p, 1, draw);
  for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) { int v = (ground[(N - h + j) * N + i] >> 8) & 255; ink[j * w + i] = 255 - (v * v + 127) / 255; }
  where[0] = left; where[1] = top; where[2] = w; where[3] = h; return 0;
}
// A letter in the letter sheet, as thick as its colour's lightness asks. where: x y in the sheet, left, top, width, height.
int mac_letter(int f, double size, float a, float b, float c, float d, uint32_t glyph, uint32_t light, float sub_x, float sub_y, int32_t *where, size_t wn) {
  int no = ink_of(f, size, a, b, c, d, glyph, sub_x, sub_y, where + 2), n = where[4] * where[5]; if (no || !n) return no;
  const uint8_t *thick = thickness(light); for (int i = 0; i < n; i++) ink[i] = thick[ink[i]];
  return mac_keep(ink, where[4], where[5], where, wn);
}
// An upright letter's ink itself. where: left, top, width, height. Gives 1 if it is too large.
int mac_ink(int f, double size, uint32_t glyph, uint8_t *out, size_t room, int32_t *where, size_t wn) {
  int no = ink_of(f, size, 1, 0, 0, 1, glyph, 0, 0, where); if (!no) memcpy(out, ink, MIN(room, (size_t)where[2] * where[3])); return no;
}

// ---- The video ----
static AVAssetWriter *writer; static AVAssetWriterInput *track; static AVAssetWriterInputPixelBufferAdaptor *into; static CVMetalTextureCacheRef cache;
static dispatch_queue_t order; static double wait_time, write_time; static _Atomic int failed;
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
static id<MTLTexture> canvas(uint32_t number, uint32_t w, uint32_t h) {
  id<MTLTexture> t = canvases[@(number)]; if (t && (!w || (t.width == w && t.height == h))) return t;
  MTLTextureDescriptor *d = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatBGRA8Unorm width:w height:h mipmapped:NO]; d.usage = MTLTextureUsageRenderTarget | MTLTextureUsageShaderRead; d.storageMode = stills ? MTLStorageModeShared : MTLStorageModePrivate;
  return canvases[@(number)] = [gpu newTextureWithDescriptor:d];
}
// Four colours a pixel, which are never written to memory.
static NSArray<id<MTLTexture>> *four(NSUInteger w, NSUInteger h) {
  static NSMutableDictionary<NSNumber *, NSArray *> *made; if (!made) made = [NSMutableDictionary new];
  NSNumber *key = @(w << 32 | h); if (made[key]) return made[key];
  MTLTextureDescriptor *d = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatBGRA8Unorm width:w height:h mipmapped:NO]; d.usage = MTLTextureUsageRenderTarget; d.storageMode = MTLStorageModeMemoryless;
  return made[key] = @[[gpu newTextureWithDescriptor:d], [gpu newTextureWithDescriptor:d], [gpu newTextureWithDescriptor:d], [gpu newTextureWithDescriptor:d]];
}
static id<MTLBuffer> fill(int slot, const void *p, size_t n) {
  if (kept[turn][slot].length < n) kept[turn][slot] = [gpu newBufferWithLength:n * 2 + 4096 options:MTLResourceStorageModeShared];
  memcpy(kept[turn][slot].contents, p, n); return kept[turn][slot];
}
// One whole frame: the edges, the shapes, the video's planes. edges: 12 numbers each. shapes: 52 each.
int mac_frame(int64_t frame, const float *edges, size_t en, const float *shapes, size_t sn, const uint32_t *passes, size_t pn, uint32_t used, uint32_t shown) { @autoreleasepool {
  double t = mac_now(); dispatch_semaphore_wait(room, DISPATCH_TIME_FOREVER); wait_time += mac_now() - t; if (failed) return wrong(@"a frame failed");
  turn = (turn + 1) % ALIVE; id<MTLBuffer> eb = fill(0, edges, en * 4), sb = fill(1, shapes, sn * 4); id<MTLCommandBuffer> work = [queue commandBuffer];
  if (used) {
    MTLRenderPassDescriptor *d = [MTLRenderPassDescriptor new]; d.colorAttachments[0].texture = sheet; d.colorAttachments[0].loadAction = MTLLoadActionClear; d.colorAttachments[0].clearColor = MTLClearColorMake(0, 0, 0, 0); d.colorAttachments[0].storeAction = MTLStoreActionStore; d.renderTargetWidth = SHEET_W; d.renderTargetHeight = used;
    id<MTLRenderCommandEncoder> r = [work renderCommandEncoderWithDescriptor:d]; float size[2] = {SHEET_W, used}; [r setRenderPipelineState:edge_way]; [r setVertexBuffer:eb offset:0 atIndex:0]; [r setVertexBytes:size length:8 atIndex:1];
    if (en) [r drawPrimitives:MTLPrimitiveTypeTriangleStrip vertexStart:0 vertexCount:4 instanceCount:en / 12]; [r endEncoding];
  }
  const Pass *p = (const Pass *)passes; size_t n = pn * 4 / sizeof(Pass);
  for (size_t i = 0; i < n;) {
    if (!p[i].clear && !p[i].count) { i++; continue; }
    size_t end = i, k; int sampled = 0; do sampled |= p[end++].sampled; while (end < n && p[end].canvas == p[i].canvas && !p[end].clear);
    id<MTLTexture> to = canvas(p[i].canvas, p[i].width, p[i].height); MTLRenderPassDescriptor *d = [MTLRenderPassDescriptor new];
    MTLRenderPassColorAttachmentDescriptor *c = d.colorAttachments[sampled ? 4 : 0]; c.texture = to; c.storeAction = MTLStoreActionStore; c.loadAction = p[i].clear ? MTLLoadActionClear : MTLLoadActionLoad; c.clearColor = MTLClearColorMake(0, 0, 0, 0);
    if (sampled) for (k = 0; k < 4; k++) { c = d.colorAttachments[k]; c.texture = four(to.width, to.height)[k]; c.storeAction = MTLStoreActionDontCare; c.loadAction = p[i].clear ? MTLLoadActionClear : MTLLoadActionDontCare; c.clearColor = MTLClearColorMake(0, 0, 0, 0); }
    id<MTLRenderCommandEncoder> r = [work renderCommandEncoderWithDescriptor:d]; float size[2] = {to.width, to.height};
    if (sampled && !p[i].clear) { [r setRenderPipelineState:split_way]; [r drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:3]; }
    [r setRenderPipelineState:sampled ? four_way : shape_way]; [r setVertexBuffer:sb offset:0 atIndex:0]; [r setVertexBytes:size length:8 atIndex:1]; [r setFragmentBuffer:sb offset:0 atIndex:0]; [r setFragmentTexture:sheet atIndex:0]; [r setFragmentTexture:letters atIndex:1];
    for (k = i; k < end; k++) { if (p[k].source >= 0) [r setFragmentTexture:canvases[@(p[k].source)] atIndex:2]; if (p[k].count) [r drawPrimitives:MTLPrimitiveTypeTriangleStrip vertexStart:0 vertexCount:4 instanceCount:p[k].count baseInstance:p[k].first]; }
    if (sampled) { [r setRenderPipelineState:mean_way]; [r drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:3]; }
    [r endEncoding]; i = end;
  }
  id<MTLTexture> made = canvases[@(shown)]; CVPixelBufferRef image = NULL; CVMetalTextureRef light = NULL, tint = NULL;
  if (!stills) {
    if (CVPixelBufferPoolCreatePixelBuffer(NULL, into.pixelBufferPool, &image)) return wrong(@"no room for a frame of video"); size_t w = CVPixelBufferGetWidth(image), h = CVPixelBufferGetHeight(image);
    CVMetalTextureCacheCreateTextureFromImage(NULL, cache, image, NULL, MTLPixelFormatR8Unorm, w, h, 0, &light); CVMetalTextureCacheCreateTextureFromImage(NULL, cache, image, NULL, MTLPixelFormatRG8Unorm, w / 2, h / 2, 1, &tint);
    id<MTLComputeCommandEncoder> c = [work computeCommandEncoder]; [c setComputePipelineState:plane_way]; [c setTexture:made atIndex:0]; [c setTexture:CVMetalTextureGetTexture(light) atIndex:1]; [c setTexture:CVMetalTextureGetTexture(tint) atIndex:2]; [c dispatchThreads:MTLSizeMake(w / 2, h / 2, 1) threadsPerThreadgroup:MTLSizeMake(32, 8, 1)]; [c endEncoding];
  }
  [work commit];
  if (stills) { [work waitUntilCompleted]; if (work.error) wrong(work.error.description); gpu_time += work.GPUEndTime - work.GPUStartTime; save(made, [stills stringByAppendingPathComponent:[NSString stringWithFormat:@"%05lld.png", frame]]); dispatch_semaphore_signal(room); return 0; }
  dispatch_async(order, ^{ @autoreleasepool {
    [work waitUntilCompleted]; if (work.error) { wrong(work.error.description); failed = 1; } gpu_time += work.GPUEndTime - work.GPUStartTime; dispatch_semaphore_signal(room);
    double t = mac_now(); while (!track.readyForMoreMediaData) usleep(200);
    if (![into appendPixelBuffer:image withPresentationTime:CMTimeMakeWithSeconds(frame / fps_, 90000)]) { wrong(writer.error.description); failed = 1; }
    write_time += mac_now() - t; CFRelease(light); CFRelease(tint); CVPixelBufferRelease(image);
  } });
  return 0;
} }
// times: waiting for a free slot, the chip's drawing, the writer's queue, the last frames of video.
int mac_finish(double *times, size_t n) {
  double t = mac_now(); dispatch_sync(order, ^{}); if (saving) dispatch_group_wait(saving, DISPATCH_TIME_FOREVER);
  if (writer) { [track markAsFinished]; dispatch_semaphore_t done = dispatch_semaphore_create(0); [writer finishWritingWithCompletionHandler:^{ dispatch_semaphore_signal(done); }]; dispatch_semaphore_wait(done, DISPATCH_TIME_FOREVER); if (writer.status != AVAssetWriterStatusCompleted) return wrong(writer.error.description); }
  times[0] = wait_time; times[1] = gpu_time; times[2] = write_time; times[3] = mac_now() - t; return failed ? -1 : 0;
}
