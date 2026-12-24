// The clip under a page: decoded by the Mac's own chip and turned into colours as ffmpeg's swscale does it for `oc` (crates/stage/src/video.rs, decode).
#import "mac.h"
#import <AVFoundation/AVFoundation.h>
#import <CoreVideo/CoreVideo.h>

#define AHEAD 12      // frames that wait decoded
#define KEPT 48       // frames kept as pictures
#define NEAR 30       // a reader this many frames short of one still reads on to it
#define READERS 8

static AVURLAsset *clip; static AVAssetTrack *video; static double from, rate; static OSType form; static int matrix_709, whole_range; static NSString *no;
static id<MTLComputePipelineState> colours; static CVMetalTextureCacheRef planes;

// One pass through the clip, a few frames ahead of who asks.
@interface Reel : NSObject { @public AVAssetReader *reader; AVAssetReaderTrackOutput *output; NSMutableArray *waiting; NSCondition *turn; int first, next, over, stop; CVPixelBufferRef last; double start; } @end
@implementation Reel
- (void)dealloc { if (last) CVPixelBufferRelease(last); }
@end
static NSMutableArray<Reel *> *reels;
static NSMutableDictionary<NSNumber *, NSNumber *> *kept; static NSMutableArray<NSNumber *> *oldest; static NSMutableDictionary<NSNumber *, NSNumber *> *used; static uint32_t numbers = 1 << 22; static int now_;   // used: in which drawing of the page a frame was last asked for
int kinora_flush(void);
void footage_turn(void) { now_++; }

// path: the clip; it is read from `at` seconds on, at `fps`.
int footage_open(NSString *path, double at, double fps, int height, NSString **why) {
  clip = [AVURLAsset URLAssetWithURL:[NSURL fileURLWithPath:path] options:@{AVURLAssetOverrideMIMETypeKey: @"video/mp4", AVURLAssetPreferPreciseDurationAndTimingKey: @YES}]; from = at; rate = fps; no = nil;
  video = [clip tracksWithMediaType:AVMediaTypeVideo].firstObject; if (!video) return no = @"footage that macOS cannot read", *why = no, -1;
  CMFormatDescriptionRef d = (__bridge CMFormatDescriptionRef)video.formatDescriptions.firstObject; NSDictionary *about = (__bridge NSDictionary *)CMFormatDescriptionGetExtensions(d);
  NSString *m = about[(id)kCMFormatDescriptionExtension_YCbCrMatrix]; int deep = [about[(id)kCMFormatDescriptionExtension_BitsPerComponent] intValue] > 8; whole_range = [about[(id)kCMFormatDescriptionExtension_FullRangeVideo] boolValue];
  if ([m hasSuffix:@"#5"]) m = (id)kCMFormatDescriptionYCbCrMatrix_ITU_R_601_4;   // BT.470BG: the same numbers under a name macOS does not know
  if (m && ![m isEqual:(id)kCMFormatDescriptionYCbCrMatrix_ITU_R_709_2] && ![m isEqual:(id)kCMFormatDescriptionYCbCrMatrix_ITU_R_601_4]) return no = [NSString stringWithFormat:@"footage in wide colour, %@", m], *why = no, -1;
  matrix_709 = m ? [m isEqual:(id)kCMFormatDescriptionYCbCrMatrix_ITU_R_709_2] : height >= 720; if (!CGAffineTransformIsIdentity(video.preferredTransform)) return no = @"footage that lies on its side", *why = no, -1;
  form = deep ? whole_range ? kCVPixelFormatType_420YpCbCr10BiPlanarFullRange : kCVPixelFormatType_420YpCbCr10BiPlanarVideoRange : whole_range ? kCVPixelFormatType_420YpCbCr8BiPlanarFullRange : kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange;
  return 0;
}
static Reel *begin(int frame) {
  Reel *r = [Reel new]; int lead = MIN(frame, 2); r->start = from + (frame - lead) / rate; r->first = frame; r->next = -lead; r->turn = [NSCondition new]; r->waiting = [NSMutableArray new]; NSError *e;
  r->reader = [AVAssetReader assetReaderWithAsset:clip error:&e]; if (!r->reader) return nil;
  r->output = [AVAssetReaderTrackOutput assetReaderTrackOutputWithTrack:video outputSettings:@{(id)kCVPixelBufferPixelFormatTypeKey: @(form), (id)kCVPixelBufferMetalCompatibilityKey: @YES}]; r->output.alwaysCopiesSampleData = NO; [r->reader addOutput:r->output];
  // A picture that began earlier is said to begin where reading begins. So it begins a little before, and that picture is left out as in ffmpeg.
  r->reader.timeRange = CMTimeRangeMake(CMTimeMakeWithSeconds(MAX(0, r->start - .001), 1000000), kCMTimePositiveInfinity); if (![r->reader startReading]) return nil;
  // Every slot of the video gets the last picture that came by then; the slots before the first picture get the first.
  [NSThread detachNewThreadWithBlock:^{ @autoreleasepool {
    CVPixelBufferRef shown = NULL; int slot = -lead, more = 1;
    while (more) { @autoreleasepool {
      CMSampleBufferRef s = [r->output copyNextSampleBuffer]; int due = INT_MAX; CVPixelBufferRef p = NULL; if (s) { double at = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(s)) - r->start; p = (CVPixelBufferRef)CMSampleBufferGetImageBuffer(s); if (!p || at < -1e-6) { CFRelease(s); continue; } CVPixelBufferRetain(p); CFRelease(s); due = (int)floor(at * rate + .5 + 1e-5) - lead; } else more = 0;
      [r->turn lock]; if (!shown && p) shown = CVPixelBufferRetain(p); int end = due == INT_MAX ? slot + 1 : due;
      for (; slot < end && shown && !r->stop; slot++) { if (slot < 0) continue; while (r->waiting.count >= AHEAD && !r->stop) [r->turn wait]; if (!r->stop) [r->waiting addObject:@[@(frame + slot), (__bridge id)shown]]; [r->turn broadcast]; }
      if (r->stop) more = 0; if (!more) r->over = 1; [r->turn broadcast]; [r->turn unlock]; if (p) { if (shown) CVPixelBufferRelease(shown); shown = p; }
    } }
    if (shown) CVPixelBufferRelease(shown); [r->reader cancelReading];
  } }];
  r->next = frame; return r;
}
// The next picture of a reel; NULL at the clip's end.
static CVPixelBufferRef take(Reel *r) {
  [r->turn lock]; while (!r->waiting.count && !r->over) [r->turn wait]; NSArray *one = r->waiting.firstObject; CVPixelBufferRef p = one ? CVPixelBufferRetain((__bridge CVPixelBufferRef)one[1]) : NULL; if (one) { r->next = [one[0] intValue] + 1; [r->waiting removeObjectAtIndex:0]; } [r->turn broadcast]; [r->turn unlock]; return p;
}
// swscale's own whole numbers (scale=…:flags=accurate_rnd+full_chroma_int+lanczos,format=rgb24), so that every pixel is ffmpeg's.
static NSString *const CODE = @"#include <metal_stdlib>\nusing namespace metal;\n"
  "struct How { int y0, ky, rv, gu, gv, bu, left, deep; };\n"
  "kernel void colours(texture2d<uint> luma [[texture(0)]], texture2d<uint> chroma [[texture(1)]], texture2d<float, access::write> out [[texture(2)]], constant How &h [[buffer(0)]], uint2 at [[thread_position_in_grid]]) {\n"
  "  if (at.x >= out.get_width() || at.y >= out.get_height()) return;\n"
  // Lanczos with three lobes; a colour sample lies in the middle of its four pixels.
  "  const int X[6] = {121, -1114, 4440, 14627, -2183, 493}, Y[6] = {30, -278, 1110, 3657, -546, 123};\n"
  "  int2 top = int2(chroma.get_width(), chroma.get_height()) - 1, p = int2(at), odd = p & 1, c = (p >> 1) - 3 + odd, uv = (1 << 9) - (128 << 19);\n"
  "  for (int j = 0; j < 6; j++) { int2 row = 0; int y = clamp(c.y + j, 0, top.y); for (int i = 0; i < 6; i++) row += X[odd.x ? 5 - i : i] * int2(chroma.read(uint2(clamp(c.x + i, 0, top.x), y)).rg >> h.left); uv += Y[odd.y ? 5 - j : j] * min(row >> h.deep, 32767); }\n"
  "  uv >>= 10; int y = ((min(int(luma.read(at).r >> h.left) << (14 - h.deep), 32767) * 4096 + (1 << 9)) >> 10) - h.y0; y = y * h.ky + (1 << 21);\n"
  "  int3 rgb = clamp(int3(y + uv.y * h.rv, y + uv.y * h.gv + uv.x * h.gu, y + uv.x * h.bu), 0, (1 << 30) - 1) >> 22; out.write(float4(float3(rgb) / 255, 1), at); }\n";
static int ready(void) {
  if (colours) return 0; NSError *e; id<MTLLibrary> l = [gpu newLibraryWithSource:CODE options:nil error:&e]; colours = l ? [gpu newComputePipelineStateWithFunction:[l newFunctionWithName:@"colours"] error:&e] : nil;
  if (!colours) return wrong([NSString stringWithFormat:@"footage: %@", e]); CVMetalTextureCacheCreate(NULL, NULL, gpu, NULL, &planes); return 0;
}
// A frame of the clip as a canvas of its own, opaque, red first; its number. 0: it cannot be had.
uint32_t footage_frame(int frame) { @autoreleasepool {
  NSNumber *known = kept[@(frame)]; if (known) { used[@(frame)] = @(now_); [oldest removeObject:@(frame)]; [oldest addObject:@(frame)]; return known.unsignedIntValue; } if (!clip || no || !made_looks() && ready()) return 0; if (!kept) { kept = [NSMutableDictionary new]; oldest = [NSMutableArray new]; used = [NSMutableDictionary new]; reels = [NSMutableArray new]; }
  // Whoever only looks does not need the picture itself. A frame that the clip does not have is found out by whoever draws.
  if (made_looks()) { CGSize s = video.naturalSize; made_frame(numbers, frame, s.width, s.height); kinora_flush(); kept[@(frame)] = @(numbers); used[@(frame)] = @(now_); [oldest addObject:@(frame)]; return numbers++; }
  Reel *r = nil; for (Reel *one in reels) if (one->next <= frame && frame - one->next < NEAR) r = one;
  if (r) [reels removeObject:r]; else { if (reels.count >= READERS) { Reel *old = reels.firstObject; [old->turn lock]; old->stop = 1; [old->turn broadcast]; [old->turn unlock]; [reels removeObjectAtIndex:0]; } r = begin(frame); if (!r) return 0; }
  CVPixelBufferRef p = NULL; while (r->next <= frame) { if (p) CVPixelBufferRelease(p); if (!(p = take(r))) return 0; } [reels addObject:r];
  size_t w = CVPixelBufferGetWidth(p), h = CVPixelBufferGetHeight(p); int deep = CVPixelBufferGetPixelFormatType(p) == kCVPixelFormatType_420YpCbCr10BiPlanarFullRange || CVPixelBufferGetPixelFormatType(p) == kCVPixelFormatType_420YpCbCr10BiPlanarVideoRange; CVMetalTextureRef a = NULL, b = NULL;
  CVMetalTextureCacheCreateTextureFromImage(NULL, planes, p, NULL, deep ? MTLPixelFormatR16Uint : MTLPixelFormatR8Uint, w, h, 0, &a); CVMetalTextureCacheCreateTextureFromImage(NULL, planes, p, NULL, deep ? MTLPixelFormatRG16Uint : MTLPixelFormatRG8Uint, (w + 1) / 2, (h + 1) / 2, 1, &b); if (!a || !b) { CVPixelBufferRelease(p); return 0; }
  uint32_t number; if (oldest.count < KEPT || used[oldest[0]].intValue == now_) number = numbers++; else { number = [kept[oldest[0]] unsignedIntValue]; [kept removeObjectForKey:oldest[0]]; [used removeObjectForKey:oldest[0]]; [oldest removeObjectAtIndex:0]; } kept[@(frame)] = @(number); used[@(frame)] = @(now_); [oldest addObject:@(frame)]; made_frame(number, frame, (int)w, (int)h);
  // ff_yuv2rgb_coeffs and ff_yuv2rgb_c_init_tables.
  int64_t rv = matrix_709 ? 117489 : 104597, bu = matrix_709 ? 138438 : 132201, gu = matrix_709 ? 13975 : 25675, gv = matrix_709 ? 34925 : 53279, ky = 65536, y0 = 0; if (whole_range) rv = rv * 224 / 255, bu = bu * 224 / 255, gu = gu * 224 / 255, gv = gv * 224 / 255; else ky = ky * 255 / 219, y0 = 16 << 16;
  int (^cut)(int64_t) = ^int(int64_t v) { return (int)MAX(-32768, MIN(32767, (v + 32768) >> 16)); }; int how[8] = {cut(y0 << 9), cut(ky << 13), cut(rv << 13), cut(-gu * 8192), cut(-gv * 8192), cut(bu << 13), deep ? 6 : 0, deep ? 9 : 7};
  id<MTLCommandBuffer> work = mac_work(); id<MTLComputeCommandEncoder> c = [work computeCommandEncoder]; [c setComputePipelineState:colours]; [c setTexture:CVMetalTextureGetTexture(a) atIndex:0]; [c setTexture:CVMetalTextureGetTexture(b) atIndex:1]; [c setTexture:gl_canvas(number, (uint32_t)w, (uint32_t)h) atIndex:2]; [c setBytes:how length:sizeof how atIndex:0];
  NSUInteger t = colours.threadExecutionWidth; [c dispatchThreadgroups:MTLSizeMake((w + t - 1) / t, (h + 7) / 8, 1) threadsPerThreadgroup:MTLSizeMake(t, 8, 1)]; [c endEncoding];
  [work addCompletedHandler:^(id<MTLCommandBuffer> done) { CFRelease(a); CFRelease(b); CVPixelBufferRelease(p); }]; mac_sent(work); return number;
} }
