// What macOS only offers through Objective-C or blocks, behind plain C calls for Rust:
// JavaScriptCore, Core Text, Metal and VideoToolbox. No drawing decisions are made here.
#import "mac.h"
#import <VideoToolbox/VideoToolbox.h>
#import <AVFoundation/AVFoundation.h>
#import <CoreText/CoreText.h>
#import <ImageIO/ImageIO.h>
#import <VideoToolbox/VideoToolbox.h>
#include <mach/mach_time.h>
#include <sys/sysctl.h>
#include <CommonCrypto/CommonDigest.h>

size_t mac_system(const uint8_t **out) { @autoreleasepool { static NSData *all; char chip[256] = ""; size_t n = sizeof chip; sysctlbyname("machdep.cpu.brand_string", chip, &n, NULL, 0); all = [[NSString stringWithFormat:@"%@ %s", NSProcessInfo.processInfo.operatingSystemVersionString, chip] dataUsingEncoding:NSUTF8StringEncoding]; *out = all.bytes; return all.length; } }
static NSString *text(const uint8_t *p, size_t n) { return [[NSString alloc] initWithBytes:p length:n encoding:NSUTF8StringEncoding]; }
int wrong(NSString *what) { fprintf(stderr, "%s\n", what.UTF8String); return -1; }
double mac_now(void) { static mach_timebase_info_data_t b; if (!b.denom) mach_timebase_info(&b); return mach_absolute_time() * 1e-9 * b.numer / b.denom; }

// ---- Fonts ----
#define FACES 65536
static CTFontRef faces[FACES];           // each at 1000 units to the em
static uint8_t feigned[FACES];           // what a font lacks and is drawn as: 1 bold, 2 slanted, 3 both; 4 more: without the strength that macOS adds to letters; 8 more: never for the three lights of a pixel
static int plain_face[FACES]; static NSDictionary *settings[FACES];   // of a face with axes set: the one it was made of, and tag -> value
static NSMutableArray<NSString *> *face_names; static NSData *face_file[FACES];   // of a font that a page brings: what its file holds, as SHA-256

// A font's weight as Blink reads it (font_matcher_mac.mm): what its OS/2 table says, or Core Text's trait if it has axes or no such table.
static int css_weight(CTFontRef font, NSDictionary *traits) {
  NSData *axes = CFBridgingRelease(CTFontCopyTable(font, kCTFontTableFvar, kCTFontTableOptionNoOptions)), *t = CFBridgingRelease(CTFontCopyTable(font, kCTFontTableOS2, kCTFontTableOptionNoOptions));
  if (!axes && t.length >= 6) { const uint8_t *p = t.bytes; int w = p[4] << 8 | p[5]; if (w) return w >= 10 && w <= 1000 ? w : w * 100; }
  static const float most[] = {-.7, -.45, -.1, .1, .27, .35, .5, .6}; float w = [traits[(id)kCTFontWeightTrait] floatValue]; int i = 0; while (i < 8 && w > most[i]) i++; return (i + 1) * 100;
}
// Whether b is nearer to the weight than a: beyond 500 the heavier side counts first, below 400 the lighter.
static BOOL nearer(int want, int a, int b) {
  if (want > 500) { if ((a >= want) != (b >= want)) return b >= want; } else if (want < 400) { if ((a <= want) != (b <= want)) return b <= want; }
  else { int x = a >= want && a <= 500 ? 0 : a < want ? 1 : 2, y = b >= want && b <= 500 ? 0 : b < want ? 1 : 2; if (x != y) return y < x; }
  return abs(b - want) < abs(a - want);
}
// Whether a font has a feature in Apple's own table of them.
static BOOL can(CTFontRef font, int type, int choice) {
  for (NSDictionary *f in (NSArray *)CFBridgingRelease(CTFontCopyFeatures(font))) if ([f[(id)kCTFontFeatureTypeIdentifierKey] intValue] == type)
    for (NSDictionary *s in f[(id)kCTFontFeatureTypeSelectorsKey]) if ([s[(id)kCTFontFeatureSelectorIdentifierKey] intValue] == choice) return YES;
  return NO;
}
static NSDictionary *feature(int type, int choice) { return @{(id)kCTFontFeatureTypeIdentifierKey: @(type), (id)kCTFontFeatureSelectorIdentifierKey: @(choice)}; }
// The same font made bold or slanted by the drawing alone.
static int feign(int f, int how) {
  if (!(how & ~feigned[f])) return f; how |= feigned[f]; NSString *key = [NSString stringWithFormat:@"%d as %d", f, how]; NSUInteger known = [face_names indexOfObject:key]; if (known != NSNotFound) return (int)known; if (face_names.count >= FACES) return f;
  int n = (int)face_names.count; faces[n] = CFRetain(faces[f]); settings[n] = settings[f]; plain_face[n] = settings[f] ? plain_face[f] : 0; feigned[n] = how; face_file[n] = face_file[f]; [face_names addObject:key]; return n;
}
// What is lacking in a font (font_cache_mac.mm).
static int lacking(CTFontRef font, BOOL bold, BOOL slanted) { uint32_t t = CTFontGetSymbolicTraits(font); return (bold && !(t & kCTFontTraitBold) ? 1 : 0) | (slanted && !(t & kCTFontTraitItalic) ? 2 : 0); }
// The member of a family that Blink takes: the width first, then the slant, then the weight. width: less than 100 is condensed, more is expanded.
// caps: 1 small capitals, 2 and for the large ones too. -1: no such family; -2: it has no small capitals.
static int face(NSString *family, int weight, int italic, int caps, int width) {
  uint32_t want = (italic ? kCTFontTraitItalic : 0) | (width < 100 ? kCTFontTraitCondensed : width > 100 ? kCTFontTraitExpanded : 0);
  NSString *key = [NSString stringWithFormat:@"%@/%d/%u/%d", family, weight, want, caps];
  static NSMutableDictionary *chosen; if (!chosen) chosen = [NSMutableDictionary new]; if (chosen[key]) return [chosen[key] intValue]; if (!face_names) face_names = [NSMutableArray new];
  CTFontCollectionRef store = CTFontCollectionCreateFromAvailableFonts(NULL);
  __attribute__((objc_precise_lifetime)) NSArray *all = CFBridgingRelease(CTFontCollectionCreateMatchingFontDescriptorsForFamily(store, (CFStringRef)family, NULL)); CFRelease(store);
  CTFontDescriptorRef best = NULL; uint32_t has = 0; int heavy = 0;
  for (id one in all) {
    NSDictionary *t = CFBridgingRelease(CTFontDescriptorCopyAttribute((__bridge CTFontDescriptorRef)one, kCTFontTraitsAttribute)); uint32_t signs = [t[(id)kCTFontSymbolicTrait] unsignedIntValue];
    CTFontRef font = CTFontCreateWithFontDescriptor((__bridge CTFontDescriptorRef)one, 1000, NULL); int w = css_weight(font, t); CFRelease(font);
    BOOL better = !best, even = YES; static const uint32_t signs_[] = {kCTFontTraitCondensed, kCTFontTraitExpanded, kCTFontTraitItalic};
    for (int i = 0; best && even && i < 3; i++) { BOOL a = !((want ^ has) & signs_[i]), b = !((want ^ signs) & signs_[i]); if (a != b) { better = b; even = NO; } }
    if (best && even) better = nearer(weight, heavy, w);
    if (better) { best = (__bridge CTFontDescriptorRef)one; has = signs; heavy = w; }
  }
  CTFontRef made = best ? CTFontCreateWithFontDescriptor(best, 1000, NULL) : CTFontCreateWithNameAndOptions((CFStringRef)family, 1000, NULL, kCTFontOptionsPreventAutoDownload); NSString *own_name = CFBridgingRelease(CTFontCopyPostScriptName(made));
  // One font by its own name, or by the family that its name table has for old programs ("Avenir Next Heavy"). Never by its full name.
  // A font asked for by its own name that is not as bold or as slanted as asked gives way to its family.
  uint32_t must = (italic ? kCTFontTraitItalic : 0) | (weight >= 600 ? kCTFontTraitBold : 0);
  if (!best && ![own_name caseInsensitiveCompare:family] && (CTFontGetSymbolicTraits(made) & must) != must) {
    NSString *all_of_them = CFBridgingRelease(CTFontCopyFamilyName(made));
    if ([all_of_them caseInsensitiveCompare:family]) { CFRelease(made); int f = face(all_of_them, weight, italic, caps, width); chosen[key] = @(f); return f; }
  }
  if (!best) for (NSString *name in @[own_name, CFBridgingRelease(CTFontCopyName(made, kCTFontFamilyNameKey)) ?: @""]) if (![name caseInsensitiveCompare:family]) goto found;
  if (!best) { CFRelease(made); chosen[key] = @(-1); return -1; }
found:
  if (caps) {
    // By the features the font has: OpenType's, or Apple's own, which make only small letters small capitals.
    __attribute__((objc_precise_lifetime)) NSData *table = CFBridgingRelease(CTFontCopyTable(made, kCTFontTableGSUB, kCTFontTableOptionNoOptions));
    __attribute__((objc_precise_lifetime)) NSData *own = CFBridgingRelease(CTFontCopyTable(made, kCTFontTableMorx, kCTFontTableOptionNoOptions));
    NSMutableArray *on = [NSMutableArray new];
    if (own && !table) {
      BOOL low = can(made, kLowerCaseType, kLowerCaseSmallCapsSelector), old = can(made, kLetterCaseType, kSmallCapsSelector);
      if (caps == 2 ? !low || !can(made, kUpperCaseType, kUpperCaseSmallCapsSelector) : !low && !old) { CFRelease(made); return -2; }
      [on addObject:low ? feature(kLowerCaseType, kLowerCaseSmallCapsSelector) : feature(kLetterCaseType, kSmallCapsSelector)]; if (caps == 2) [on addObject:feature(kUpperCaseType, kUpperCaseSmallCapsSelector)];
    }
    else for (NSString *tag in caps == 2 ? @[@"smcp", @"c2sc"] : @[@"smcp"]) {
      if (!table || [table rangeOfData:[tag dataUsingEncoding:NSASCIIStringEncoding] options:0 range:NSMakeRange(0, table.length)].location == NSNotFound) { CFRelease(made); return -2; }
      [on addObject:@{(id)kCTFontOpenTypeFeatureTag: tag, (id)kCTFontOpenTypeFeatureValue: @1}];
    }
    CTFontDescriptorRef more = CTFontDescriptorCreateWithAttributes((CFDictionaryRef)@{(id)kCTFontFeatureSettingsAttribute: on}); CTFontRef small = CTFontCreateCopyWithAttributes(made, 1000, NULL, more); CFRelease(more); CFRelease(made); made = small;
  }
  int lacks = lacking(made, weight > 500, italic); NSString *one = [NSString stringWithFormat:@"%@/%d", own_name, caps]; NSUInteger known = [face_names indexOfObject:one]; if (known != NSNotFound) { CFRelease(made); int n = feign((int)known, lacks); chosen[key] = @(n); return n; }
  if (face_names.count >= FACES) { CFRelease(made); return -1; }
  faces[face_names.count] = made; [face_names addObject:one]; int n = feign((int)face_names.count - 1, lacks); chosen[key] = @(n); return n;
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
// The number of a font that macOS chose for a letter the asked one lacks.
static int stand_in(CTFontRef used) {
  NSString *key = [@"=" stringByAppendingString:CFBridgingRelease(CTFontCopyPostScriptName(used))]; NSUInteger known = [face_names indexOfObject:key]; if (known != NSNotFound) return (int)known;
  if (face_names.count >= FACES) return -1;
  CTFontDescriptorRef across = CTFontDescriptorCreateWithAttributes((CFDictionaryRef)@{(id)kCTFontOrientationAttribute: @(kCTFontOrientationHorizontal)}); faces[face_names.count] = CTFontCreateCopyWithAttributes(used, 1000, NULL, across); CFRelease(across); [face_names addObject:key]; return (int)face_names.count - 1;
}
// Width, ascent, descent, ink to the left, right, up and down, the em's top, then a piece for each font: its number, size, and each letter with its place, right and down.
// Like Blink, word by word: nothing is kerned with a space. The ink is that of the outlines (skia_text_metrics.cc).
// list: the fonts to look for each letter in; what is in none macOS finds. word: what every space gets besides; how: 1 without kerning, 2 not word by word, and 16 more, only if it kerns by a GPOS table, 4 without joined letters, 8 from right to left, 32 upright, one under the other: the width is how far down they reach.
static BOOL has(CTFontRef font, CTFontTableTag table) { return (__bridge_transfer NSData *)CTFontCopyTable(font, table, kCTFontTableOptionNoOptions) != nil; }
// A font with axes and a table of how much closer its letters stand at a size (trak): HarfBuzz rounds each letter's width to whole units and adds the table's value
// as it is, Core Text cuts the value off and leaves the width. How many units the table adds; NAN: the font is none of these.
// lone: the table has one line only, whatever it is for (PingFang); Core Text then adds nothing at all, not even what lies after the point.
static double tracked(CTFontRef font, double size, BOOL *lone) {
  NSData *t = CFBridgingRelease(CTFontCopyTable(font, kCTFontTableTrak, kCTFontTableOptionNoOptions)); if (t.length < 12 || !has(font, kCTFontTableFvar) || !has(font, kCTFontTableHVAR)) return NAN; const uint8_t *p = t.bytes;
  uint32_t (^two)(uint32_t) = ^uint32_t(uint32_t i) { return i + 2 <= t.length ? p[i] << 8 | p[i + 1] : 0; }; double (^four)(uint32_t) = ^double(uint32_t i) { return (int32_t)(two(i) << 16 | two(i + 2)) / 65536.; };
  uint32_t at = two(6); if (!at) return NAN; uint32_t tracks = two(at), sizes = two(at + 2), list = two(at + 4) << 16 | two(at + 6), row = 0; for (uint32_t i = 0; i < tracks; i++) if (tracks == 1 || !four(at + 8 + i * 8)) row = two(at + 8 + i * 8 + 6);
  if (!row || !sizes) return NAN; double (^value)(uint32_t) = ^double(uint32_t i) { return (int16_t)two(row + i * 2); }; uint32_t i = 0; while (i < sizes && four(list + i * 4) < size) i++; double v;
  if (!i) v = value(0); else if (i == sizes) v = value(sizes - 1); else { double a = four(list + i * 4 - 4), b = four(list + i * 4); v = value(i - 1) + (value(i) - value(i - 1)) * (size - a) / (b - a); }
  *lone = tracks == 1 && four(at + 8) != 0; return v;
}
// Whether a font has a feature of a table: two letters' worth of bytes at a time, as OpenType has them.
static BOOL offers(CTFontRef font, CTFontTableTag table, uint32_t feature) {
  static NSMutableDictionary *known; if (!known) known = [NSMutableDictionary new]; NSString *key = [NSString stringWithFormat:@"%@/%u/%u", CFBridgingRelease(CTFontCopyPostScriptName(font)), table, feature]; NSNumber *was = known[key]; if (was) return was.boolValue;
  NSData *t = CFBridgingRelease(CTFontCopyTable(font, table, kCTFontTableOptionNoOptions)); const uint8_t *p = t.bytes; NSUInteger n = t.length; BOOL yes = NO;
  if (n > 10) { NSUInteger at = p[6] << 8 | p[7]; if (at + 2 <= n) for (NSUInteger i = 0, all = p[at] << 8 | p[at + 1]; i < all && at + 8 + i * 6 <= n; i++) { const uint8_t *q = p + at + 2 + i * 6; if (((uint32_t)q[0] << 24 | q[1] << 16 | q[2] << 8 | q[3]) == feature) yes = YES; } }
  known[key] = @(yes); return yes;
}
// Chinese and Japanese marks that stand side by side share the room between them (han_kerning.cc). 1: opens, 2: closes, 3: stands in the middle, 4: a wide space.
static int mark_kind(UniChar c) {
  if (c == 0x3000) return 4; if (c < 0x3001 || (c > 0x30fb && c < 0xff08) || c > 0xff60) return 0; if (c == 0x30fb || c == 0xff1a || c == 0xff1b) return 3;
  if (c == 0x3001 || c == 0x3002 || c == 0xff0c || c == 0xff0e) return 2; if ((c >= 0x3008 && c <= 0x3011) || (c >= 0x3014 && c <= 0x301b)) return c % 2 ? 2 : 1;
  switch (c) { case 0xff08: case 0xff3b: case 0xff5b: case 0xff5f: return 1; case 0xff09: case 0xff3d: case 0xff5d: case 0xff60: return 2; } return 0;
}
// 1: the letter gives up its left half, 2: its right half.
static int gives_way(NSString *s, NSUInteger i, BOOL left_half) {
  int k = mark_kind([s characterAtIndex:i]); if (left_half && [s characterAtIndex:i] == 0xff1b) k = 2; if (k == 1 && i) return mark_kind([s characterAtIndex:i - 1]) ? 1 : 0; if (k == 2 && i + 1 < s.length) { int z = mark_kind([s characterAtIndex:i + 1]); return z == 2 || z == 3 ? 2 : 0; } return 0;
}
static double rounded_up(CTFontRef font, double *down) { double up = round(CTFontGetAscent(font)); *down = round(CTFontGetDescent(font)); if ([@[@"Times", @"Helvetica", @"Courier"] containsObject:(__bridge_transfer NSString *)CTFontCopyFamilyName(font)]) up += floor((up + *down) * .15 + .5); return up; }
// How far the line that a font's letters stand on lies under the middle of them.
static double sunk(double up, double down) { return up - (up + down - floor((up + down) / 2)); }
// The depth of an upright letter and where its foot lies under its top (open_type_vertical_data.cc).
static CGSize standing(CTFontRef font, CGGlyph g, double size) {
  static NSMutableDictionary *known; if (!known) known = [NSMutableDictionary new]; NSString *name = CFBridgingRelease(CTFontCopyPostScriptName(font)); NSArray *t = known[name];
  if (!t) { NSMutableArray *all = [NSMutableArray new]; for (NSNumber *k in @[@(kCTFontTableVhea), @(kCTFontTableVmtx), @(kCTFontTableVORG)]) [all addObject:CFBridgingRelease(CTFontCopyTable(font, k.unsignedIntValue, kCTFontTableOptionNoOptions)) ?: NSData.data]; known[name] = t = all; }
  NSData *head = t[0], *rows = t[1], *own = t[2]; double unit = size / CTFontGetUnitsPerEm(font), down, up = rounded_up(font, &down);
  int (^two)(NSData *, NSUInteger) = ^int(NSData *d, NSUInteger i) { const uint8_t *p = d.bytes; return i + 2 <= d.length ? p[i] << 8 | p[i + 1] : 0; }; if (head.length < 36 || rows.length < 4) return CGSizeMake(up + down, up);
  NSUInteger n = two(head, 34); double deep = two(rows, MIN((NSUInteger)g, n - 1) * 4) * unit; if (own.length >= 8) { int at = (int16_t)two(own, 4); for (int i = 0, all = two(own, 6); i < all; i++) if (two(own, 8 + i * 4) == g) at = (int16_t)two(own, 10 + i * 4); return CGSizeMake(deep, at * unit); }
  double top = (int16_t)two(rows, g < n ? g * 4 + 2 : n * 4 + (g - n) * 2) * unit; CGRect b = CTFontGetBoundingRectsForGlyphs(font, kCTFontOrientationHorizontal, &g, NULL, 1); return CGSizeMake(deep, CGRectGetMaxY(b) + top);
}
// It keeps a box as its near corner, width and height, so the far edge comes out a little beside what was measured. That a size is one step larger where the sum misses the edge
// is read off Chrome's own numbers: 13 letters in six sizes and fonts agree to the last digit.
static float far_edge(float from, float to) { float w = to - from; if ((float)(from + w) != to) w = nextafterf(w, INFINITY); return from + w; }
// The room a letter takes that is made bold, by a line of a 32nd of its size around it, or slanted.
static CGRect spread(CGPathRef path, double size, int how) {
  CGAffineTransform lean = CGAffineTransformMake(1, 0, how & 2 ? .25 : 0, 1, 0, 0); CGPathRef edge = how & 1 ? CGPathCreateCopyByStrokingPath(path, NULL, size / 32, kCGLineCapButt, kCGLineJoinMiter, 4) : CGPathRetain(path), leant = CGPathCreateCopyByTransformingPath(edge, &lean);
  CGRect b = CGPathGetPathBoundingBox(leant); CGPathRelease(edge); CGPathRelease(leant); return b;
}
void kinora_ink(int face, float size, uint16_t glyph, float *out); void kinora_outline(int face, float size, uint16_t glyph, float *out);   // main.rs: the box Skia knows of, and that of the outline it hands out, which Blink measures
void kinora_widths(int face, float size, const uint16_t *glyphs, float *out, size_t n);   // main.rs: how wide Skia has them, whose word Blink takes
// A space of a set width that a font lacks, and how wide it is then: HarfBuzz takes the font's own space instead of looking in other fonts (hb-ot-shape-normalize.cc, hb-ot-shape-fallback.cc). NAN: as wide as the space itself; -1: no such space.
static double odd_space(CTFontRef font, double size, UniChar c) {
  CGFloat (^first)(const UniChar *, CFIndex) = ^CGFloat(const UniChar *of, CFIndex n) { for (CFIndex i = 0; i < n; i++) { CGGlyph g; CGSize a; if (CTFontGetGlyphsForCharacters(font, of + i, &g, 1)) { CTFontGetAdvancesForGlyphs(font, kCTFontOrientationHorizontal, &g, &a, 1); return a.width; } } return NAN; };
  switch (c) {
    case 0xA0: return NAN; case 0x2000: case 0x2002: return size / 2; case 0x2001: case 0x2003: case 0x3000: return size; case 0x2004: return size / 3; case 0x2005: return size / 4; case 0x2006: return size / 6;
    case 0x2007: { const UniChar of[] = {'0', '1', '2', '3', '4', '5', '6', '7', '8', '9'}; return first(of, 10); } case 0x2008: { const UniChar of[] = {'.', ','}; return first(of, 2); }
    case 0x2009: return size / 5; case 0x200A: return size / 16; case 0x202F: { const UniChar of[] = {' '}; return first(of, 1) / 2; } case 0x205F: return size * 4 / 18; default: return -1;
  }
}
static NSArray *shape(NSArray *list, double size, NSString *s, double gap, double word, int how) {
  int f = [list[0] intValue];
  BOOL loose = how & 1, whole = how & 2, apart = how & 4 || gap, left = how & 8, tall = how & 32;
  // What is written from right to left is laid out as a line, not word by word.
  static NSCharacterSet *leftward; if (!leftward) { NSMutableCharacterSet *all = [NSMutableCharacterSet characterSetWithRange:NSMakeRange(0x590, 0x370)]; [all addCharactersInRange:NSMakeRange(0xfb1d, 0x1e3)]; [all addCharactersInRange:NSMakeRange(0xfe70, 0x8f)]; leftward = all; }
  if (left || [s rangeOfCharacterFromSet:leftward].location != NSNotFound) whole = YES;
  // Letters set apart are not joined, nor do they mind their neighbours.
  static CTFontDescriptorRef calm; if (!calm) calm = CTFontDescriptorCreateWithAttributes((CFDictionaryRef)@{(id)kCTFontFeatureSettingsAttribute: @[@{(id)kCTFontOpenTypeFeatureTag: @"calt", (id)kCTFontOpenTypeFeatureValue: @0}, feature(kContextualAlternatesType, kContextualAlternatesOffSelector)]});
  CTFontRef font = CTFontCreateCopyWithAttributes(faces[f], size, NULL, apart ? calm : NULL); NSString *asked = CFBridgingRelease(CTFontCopyPostScriptName(font)), *family = CFBridgingRelease(CTFontCopyFamilyName(font));
  // Only OpenType's kerning may reach over a space.
  if (whole && how & 16 && !left && !has(font, kCTFontTableGPOS) && [s rangeOfCharacterFromSet:leftward].location == NSNotFound) whole = NO;
  double up = round(CTFontGetAscent(font)), down = round(CTFontGetDescent(font)), wide = 0, pull = 0; float whole_width = 0;   // the sum of the words' in single precision, as Blink has it
  if ([@[@"Times", @"Helvetica", @"Courier"] containsObject:family]) up += floor((up + down) * .15 + .5);   // as Blink does, to match other systems' fonts
  NSMutableArray *out = [NSMutableArray arrayWithObjects:@0, @(up), @(down), @0, @0, @0, @0, @(em_ascent(font, size)), nil]; CGRect ink = CGRectNull; NSMutableArray *piece = nil;
  // What the letters of other fonts are to look like too, and the fonts of the list that lack it.
  BOOL heavy = CTFontGetSymbolicTraits(font) & kCTFontTraitBold || feigned[f] & 1, aslant = CTFontGetSymbolicTraits(font) & kCTFontTraitItalic || feigned[f] & 2; NSMutableDictionary *listed = [NSMutableDictionary new];
  // A font macOS found for one missing sign is tried on the others too, as Blink does (harfbuzz_shaper.cc).
  NSMutableArray<NSNumber *> *found = [NSMutableArray array];
  NSMutableDictionary *way = [@{(id)kCTFontAttributeName: (__bridge id)font, (id)kCTLigatureAttributeName: @(!apart)} mutableCopy]; if (loose) way[(id)kCTKernAttributeName] = @0;
  if (whole) { CTWritingDirection to = left ? kCTWritingDirectionRightToLeft : kCTWritingDirectionLeftToRight; CTParagraphStyleSetting set = {kCTParagraphStyleSpecifierBaseWritingDirection, sizeof to, &to}; way[(id)kCTParagraphStyleAttributeName] = CFBridgingRelease(CTParagraphStyleCreate(&set, 1)); }
  for (NSUInteger from = 0, to; from < s.length; from = to) {
    double begun = wide; to = whole ? s.length : from + 1; if (!whole && [s characterAtIndex:from] != ' ') while (to < s.length && [s characterAtIndex:to] != ' ') to++;
    NSMutableAttributedString *a = [[NSMutableAttributedString alloc] initWithString:[s substringWithRange:NSMakeRange(from, to - from)] attributes:way];
    for (NSUInteger i = from, n; i < to; i += n) {
      NSRange one = [s rangeOfComposedCharacterSequenceAtIndex:i]; n = one.length; UniChar c[2] = {[s characterAtIndex:i], n > 1 ? [s characterAtIndex:i + 1] : 0}; CGGlyph g[2]; CFIndex wide = CFStringIsSurrogateHighCharacter(c[0]) ? 2 : 1; if (CTFontGetGlyphsForCharacters(font, c, g, wide)) continue;
      if (n == 1 && !tall && odd_space(font, size, c[0]) != -1) { const UniChar plain = ' '; if (CTFontGetGlyphsForCharacters(font, &plain, g, 1)) { [a replaceCharactersInRange:NSMakeRange(i - from, 1) withString:@" "]; continue; } }
      // Emoji and their variation selector are looked for anew each time, never in a font found for another sign.
      uint32_t first = wide == 2 ? 0x10000 + ((uint32_t)c[0] - 0xD800) * 0x400 + ((uint32_t)c[1] - 0xDC00) : c[0]; BOOL pictures = (first >= 0x1F000 && first <= 0x1FAFF); for (NSUInteger k = i; !pictures && k < i + n; k++) if ([s characterAtIndex:k] == 0xFE0F) pictures = YES;
      CTFontRef other = NULL; for (NSUInteger k = 1; !other && k < list.count; k++) if (CTFontGetGlyphsForCharacters(faces[[list[k] intValue]], c, g, wide)) { other = CTFontCreateCopyWithAttributes(faces[[list[k] intValue]], size, NULL, NULL); listed[(__bridge_transfer NSString *)CTFontCopyPostScriptName(other)] = list[k]; }
      if (!other) {
        // What macOS finds is a regular one: beside bold letters its family's bold is taken, if that has the letter.
        CTFontRef system = CTFontCreateForString(font, (CFStringRef)s, CFRangeMake(i, n)); if (heavy && !(CTFontGetSymbolicTraits(system) & kCTFontTraitBold)) { CTFontRef bold = CTFontCreateCopyWithSymbolicTraits(system, size, NULL, kCTFontTraitBold, kCTFontTraitBold); if (bold && CTFontGetGlyphsForCharacters(bold, c, g, wide)) { CFRelease(system); system = bold; } else if (bold) CFRelease(bold); }
        BOOL colour = (CTFontGetSymbolicTraits(system) & kCTFontTraitColorGlyphs) != 0;
        // An emoji, drawn by a font of pictures, starts the next stretch of text with no fonts found for the last.
        if (pictures || colour) [found removeAllObjects];
        if (!pictures && !colour) for (NSUInteger k = 0; !other && k < found.count; k++) if (CTFontGetGlyphsForCharacters(faces[found[k].intValue], c, g, wide)) other = CTFontCreateCopyWithAttributes(faces[found[k].intValue], size, NULL, NULL);
        if (!other) { other = system; system = NULL; if (!pictures && !colour) { int fi = stand_in(other); if (fi >= 0 && ![found containsObject:@(fi)]) [found addObject:@(fi)]; } }
        if (system) CFRelease(system);
      }
      [a addAttribute:(id)kCTFontAttributeName value:(__bridge id)other range:NSMakeRange(i - from, n)]; CFRelease(other);
    }
    // Upright letters take the forms made for lines from top to bottom, but for Latin's, which would be those that lie on their side.
    if (tall) for (NSUInteger i = from; i < to; i++) if ([s characterAtIndex:i] >= 0x2000) [a addAttribute:(id)kCTVerticalFormsAttributeName value:@YES range:NSMakeRange(i - from, 1)];
    CTLineRef line = CTLineCreateWithAttributedString((CFAttributedStringRef)a); double x = wide, begin = 0, before = 0, own = 0, more = 0, shift = 0; BOOL last = NO;   // more: what comes after the letter before
    for (id r in (__bridge NSArray *)CTLineGetGlyphRuns(line)) {
      CTRunRef run = (__bridge CTRunRef)r; CFIndex n = CTRunGetGlyphCount(run); CGGlyph g[n]; CGPoint p[n];
      // Without joined letters Core Text hands back a font of its own, so fonts are told apart by name. Another one has the letters this one lacks.
      CTFontRef used = CFDictionaryGetValue(CTRunGetAttributes(run), kCTFontAttributeName); int by = f; if (![(__bridge_transfer NSString *)CTFontCopyPostScriptName(used) isEqual:asked]) { NSNumber *own_one = listed[(__bridge_transfer NSString *)CTFontCopyPostScriptName(used)]; by = stand_in(used); if (by >= 0) by = feign(by, own_one ? feigned[own_one.intValue] : lacking(used, heavy, aslant) | (feigned[f] & 12)); } if (by < 0) { CFRelease(line); CFRelease(font); return @[@(by)]; }
      if (!piece || [piece[0] intValue] != by) [out addObject:piece = [NSMutableArray arrayWithObjects:@(by), @(size), nil]];
      // HarfBuzz leaves a gap in the row where Apple's tables joined letters, and what comes after the joined ones is not kerned with them.
      BOOL apple = !left && has(used, kCTFontTableMorx) && !has(used, kCTFontTableGPOS), tied = NO; BOOL lone = NO; double closer = tracked(used, size, &lone), unit = size / CTFontGetUnitsPerEm(used); NSString *a_text = a.string; BOOL half = !left && offers(used, kCTFontTableGPOS, 'halt');
      CGSize step[n]; CFIndex of[n]; CTRunGetStringIndices(run, CFRangeMake(0, 0), of); CTRunGetGlyphs(run, CFRangeMake(0, 0), g); CTRunGetPositions(run, CFRangeMake(0, 0), p);
      if (tall) {
        CTFontGetAdvancesForGlyphs(used, kCTFontOrientationHorizontal, g, step, n); BOOL half = offers(used, kCTFontTableGPOS, 'vhal'); CTFontRef sure = CTFontCreateCopyWithAttributes(faces[by], size, NULL, NULL); double low, high = rounded_up(sure, &low), aside = sunk(up, down) - (high - low) / 2;
        for (CFIndex i = 0; i < n; i++) {
          CGSize deep = standing(sure, g[i], size); int gives = half ? gives_way(s, from + of[i], NO) : 0; if (gives == 1) wide -= size / 2; double left = -step[i].width / 2 - aside, foot = wide + deep.height; [piece addObject:@(g[i])]; [piece addObject:@(left)]; [piece addObject:@(foot)]; CGPathRef path = CTFontCreatePathForGlyph(used, g[i], NULL); if (path) { CGRect b = CGPathGetBoundingBox(path); CGPathRelease(path); if (!CGRectIsEmpty(b)) ink = CGRectUnion(ink, CGRectOffset(b, left, -foot)); }
          wide += deep.width - (gives == 2 ? size / 2 : 0) + gap + ([s characterAtIndex:from + of[i]] == ' ' ? word : 0);
        }
        CFRelease(sure); continue;
      }
      CTFontGetAdvancesForGlyphs(used, kCTFontOrientationHorizontal, g, step, n); float real[n]; if (isnan(closer)) kinora_widths(by, size, g, real, n); if (isnan(closer) && has(used, kCTFontTableFvar) && !has(used, kCTFontTableHVAR)) for (CFIndex i = 0; i < n; i++) real[i] = floor(real[i] / unit + .5) * unit;   // HarfBuzz reads those of a font with axes itself, in whole units
      // Chrome shapes with HarfBuzz, which does not use Apple's mark positioning: combining marks stand at the pen after their base, not lifted by it.
      if (!(CTFontGetSymbolicTraits(used) & kCTFontTraitColorGlyphs) && has(used, kCTFontTableMorx) && !offers(used, kCTFontTableGPOS, 'mark')) {
        static NSCharacterSet *combining; if (!combining) combining = [NSCharacterSet nonBaseCharacterSet];
        #define COMBINING(k) ((k) < n && from + of[k] < s.length && [combining characterIsMember:[s characterAtIndex:from + of[k]]])
        for (CFIndex i = 0; i < n; i++) if (COMBINING(i)) { CFIndex j = i + 1; while (j < n && COMBINING(j)) j++; if (j < n) p[i].x = p[j].x; else { double pen = 0; for (CFIndex k = i - 1; k >= 0; k--) if (!COMBINING(k)) { pen = p[k].x + step[k].width; break; } p[i].x = pen; } p[i].y = 0; }
        #undef COMBINING
      }
      for (CFIndex i = 0; i < n; i++) {
        if (!last) { begin = left ? MIN(0, p[i].x) : 0; if (left) x += MAX(0, p[i].x); }   // spaces at the end of a line that runs to the left hang out of it; the dot of a last letter comes before it and stands further right
        if (i || last) x += onward(own + shift, (tied ? own : p[i].x - before) + shift) + more;
        more = gap + (from + of[i] && [s characterAtIndex:from + of[i]] == ' ' ? word : 0); before = p[i].x; own = step[i].width; shift = isnan(closer) ? real[i] - own : (floor(own / unit - (lone ? 0 : floor(closer)) + .501) + closer) * unit - own; last = YES; if ([a_text characterAtIndex:of[i]] == ' ') { double odd = odd_space(used, size, [s characterAtIndex:from + of[i]]); if (odd >= 0) shift = odd - own; } if (apple) { NSUInteger a = of[i], z = i + 1 < n ? of[i + 1] : a + 1; tied = z > a + 1 && NSMaxRange([a_text rangeOfComposedCharacterSequenceAtIndex:a]) < z; }
        int gives = half ? gives_way(s, from + of[i], whole && !(how & 16) && [(__bridge_transfer NSString *)CTFontCopyPostScriptName(used) hasPrefix:@"PingFang"]) : 0; if (gives == 1) pull -= size / 2; double at = x + pull; if (gives == 2) pull -= size / 2; [piece addObject:@(g[i])]; [piece addObject:@(at)]; [piece addObject:@(-p[i].y)];
        if (CTFontGetSymbolicTraits(used) & kCTFontTraitColorGlyphs) { float q[4]; kinora_ink(by, size, g[i], q); ink = CGRectUnion(ink, CGRectMake(at + q[0], p[i].y - q[3], q[2] - q[0], q[3] - q[1])); continue; }
        if (!(feigned[by] & 3)) { float q[4]; kinora_outline(by, size, g[i], q); if (q[2] > q[0] || q[3] > q[1]) ink = CGRectUnion(ink, CGRectMake(at + q[0], p[i].y - q[3], (double)q[2] - q[0], (double)q[3] - q[1])); continue; }
        CGPathRef path = CTFontCreatePathForGlyph(used, g[i], NULL); if (!path) continue;
        CGRect b = spread(path, size, feigned[by]); CGPathRelease(path); if (!CGRectIsEmpty(b)) ink = CGRectUnion(ink, CGRectOffset(b, at, p[i].y));
      }
    }
    if (tall) { CFRelease(line); continue; }
    wide = x + onward(own + shift, CTLineGetTypographicBounds(line, NULL, NULL, NULL) + begin - before + shift) + more; whole_width += (float)(wide - begun); CFRelease(line);
  }
  out[0] = @(tall ? wide + pull : (float)(whole_width + pull));
  if (!CGRectIsNull(ink)) { float l = CGRectGetMinX(ink), up = -CGRectGetMaxY(ink); out[3] = @(l); out[4] = @(far_edge(l, CGRectGetMaxX(ink))); out[5] = @(-up); out[6] = @(far_edge(up, -CGRectGetMinY(ink))); }
  CFRelease(font); return out;
}
static NSData *digest(NSData *d) { NSMutableData *out = [NSMutableData dataWithLength:CC_SHA256_DIGEST_LENGTH]; CC_SHA256(d.bytes, (CC_LONG)d.length, out.mutableBytes); return out; }
// A font from a file, at its plain setting; -1: it is none.
static int font_from(NSData *d) {
  CTFontDescriptorRef about = CTFontManagerCreateFontDescriptorFromData((CFDataRef)d); if (!about) return -1; if (!face_names) face_names = [NSMutableArray new]; if (face_names.count >= FACES) return -1;
  faces[face_names.count] = CTFontCreateWithFontDescriptor(about, 1000, NULL); face_file[face_names.count] = digest(d); CFRelease(about); [face_names addObject:[NSString stringWithFormat:@"a file/%lu", face_names.count]]; return (int)face_names.count - 1;
}
static NSString *tag_name(uint32_t t) { char c[5] = {t >> 24, t >> 16, t >> 8, t, 0}; return @(c); }
static uint32_t tag_of(NSString *s) { const char *c = s.UTF8String; return strlen(c) == 4 ? (uint32_t)c[0] << 24 | c[1] << 16 | c[2] << 8 | c[3] : 0; }
// What a font can be set to: name -> [least, plain, most].
static NSDictionary *axes(int f) {
  NSMutableDictionary *out = [NSMutableDictionary new]; for (NSDictionary *a in (NSArray *)CFBridgingRelease(CTFontCopyVariationAxes(faces[f]))) out[tag_name([a[(id)kCTFontVariationAxisIdentifierKey] unsignedIntValue])] = @[a[(id)kCTFontVariationAxisMinimumValueKey], a[(id)kCTFontVariationAxisDefaultValueKey], a[(id)kCTFontVariationAxisMaximumValueKey]]; return out;
}
// The same face with axes and features set: "wght:560 tnum=1"; "opsz~14": for such a size, if it is drawn otherwise for small print.
static int vary(int f, NSString *how) {
  NSRange size = [how rangeOfString:@"opsz~\\S+" options:NSRegularExpressionSearch];
  if (size.length) { NSArray *room = [how containsString:@"opsz:"] ? nil : axes(f)[@"opsz"]; double v = [[how substringWithRange:size] substringFromIndex:5].doubleValue; how = [[how stringByReplacingCharactersInRange:size withString:room ? [NSString stringWithFormat:@"opsz:%g", MAX([room[0] doubleValue], MIN([room[2] doubleValue], v))] : @""] stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet]; }
  if (!how.length) return f; NSString *key = [NSString stringWithFormat:@"%d+%@", f, how]; NSUInteger known = [face_names indexOfObject:key]; if (known != NSNotFound) return feign((int)known, feigned[f]); if (face_names.count >= FACES) return f;
  NSMutableDictionary *set = [NSMutableDictionary new]; NSMutableArray *features = [NSMutableArray new];
  for (NSString *one in [how componentsSeparatedByString:@" "]) { NSArray *axis = [one componentsSeparatedByString:@":"], *feature = [one componentsSeparatedByString:@"="]; if (axis.count == 2) set[@(tag_of(axis[0]))] = @([axis[1] doubleValue]); else if (feature.count == 2) [features addObject:@{(id)kCTFontOpenTypeFeatureTag: feature[0], (id)kCTFontOpenTypeFeatureValue: @([feature[1] intValue])}]; }
  // Every axis is said: with some left out Core Text takes one setting for another.
  if (set.count) { NSMutableDictionary *all = [NSMutableDictionary new]; for (NSDictionary *a in (NSArray *)CFBridgingRelease(CTFontCopyVariationAxes(faces[f]))) all[a[(id)kCTFontVariationAxisIdentifierKey]] = a[(id)kCTFontVariationAxisDefaultValueKey]; [all addEntriesFromDictionary:CFBridgingRelease(CTFontCopyVariation(faces[f]))]; [all addEntriesFromDictionary:set]; set = all; }
  NSMutableDictionary *more = [NSMutableDictionary new]; if (set.count) more[(id)kCTFontVariationAttribute] = set; if (features.count) more[(id)kCTFontFeatureSettingsAttribute] = features;
  if (set.count) { settings[face_names.count] = set; plain_face[face_names.count] = f; }
  CTFontDescriptorRef d = CTFontDescriptorCreateWithAttributes((CFDictionaryRef)more); faces[face_names.count] = CTFontCreateCopyWithAttributes(faces[f], 1000, NULL, d); face_file[face_names.count] = face_file[f]; CFRelease(d); [face_names addObject:key]; return feign((int)face_names.count - 1, feigned[f]);
}
// What of a font counts for lines: ascent, descent and gap in whole pixels, height of an x and of a capital, width of a 0, and the font's own underline, down from the letters, and how thick.
static NSArray *metrics(int f, double size) {
  CTFontRef font = CTFontCreateCopyWithAttributes(faces[f], size, NULL, NULL); double up = round(CTFontGetAscent(font)), down = round(CTFontGetDescent(font)), gap = round(CTFontGetLeading(font));
  if ([@[@"Times", @"Helvetica", @"Courier"] containsObject:CFBridgingRelease(CTFontCopyFamilyName(font))]) up += floor((up + down) * .15 + .5);
  UniChar c = '0'; CGGlyph g; CGSize wide = {size / 2, 0}; if (CTFontGetGlyphsForCharacters(font, &c, &g, 1)) CTFontGetAdvancesForGlyphs(font, kCTFontOrientationHorizontal, &g, &wide, 1);
  NSArray *out = @[@(up), @(down), @(gap), @(CTFontGetXHeight(font)), @(CTFontGetCapHeight(font)), @(wide.width), @(-CTFontGetUnderlinePosition(font)), @(CTFontGetUnderlineThickness(font))]; CFRelease(font); return out;
}
// A face as Core Text has it: Skia makes its typeface of it.
const void *mac_face(int f) { return faces[f]; }
int mac_feigned(int f) { return feigned[f]; }
// All that tells one face from another. Fonts that come with macOS go by its version, others by their file.
size_t mac_about(int f, const uint8_t **out) { @autoreleasepool {
  static NSData *all; static NSMutableDictionary *files; if (!files) files = [NSMutableDictionary new]; NSMutableString *s = [NSMutableString stringWithFormat:@"%@ %d", CFBridgingRelease(CTFontCopyPostScriptName(faces[f])), feigned[f]];
  NSDictionary *set = CFBridgingRelease(CTFontCopyVariation(faces[f])); for (NSNumber *k in [set.allKeys sortedArrayUsingSelector:@selector(compare:)]) [s appendFormat:@" %@:%@", k, set[k]];
  for (NSDictionary *one in CFBridgingRelease(CTFontCopyFeatureSettings(faces[f]))) for (id k in [one.allKeys sortedArrayUsingComparator:^(id a, id b) { return [[a description] compare:[b description]]; }]) [s appendFormat:@" %@=%@", k, one[k]];
  NSURL *url = CFBridgingRelease(CTFontCopyAttribute(faces[f], kCTFontURLAttribute)); NSData *file = face_file[f];
  if (!file && url && ![url.path hasPrefix:@"/System/"]) { file = files[url.path]; if (!file) { NSData *d = [NSData dataWithContentsOfURL:url options:NSDataReadingMappedIfSafe error:nil]; file = files[url.path] = d ? digest(d) : NSData.data; } }
  if (file) [s appendFormat:@" %@", [file base64EncodedStringWithOptions:0]]; else if (url) [s appendFormat:@" %@", url.path]; all = [s dataUsingEncoding:NSUTF8StringEncoding]; *out = all.bytes; return all.length;
} }
// Its axes, at most n: Skia takes two settings of one font for the same, so it is given the plain one and these. from: the face it was made of.
int mac_axes(int f, int *from, uint32_t *tags, float *values, int n) {
  *from = plain_face[f]; int i = 0; for (NSNumber *tag in settings[f]) if (i < n) { tags[i] = tag.unsignedIntValue; values[i++] = [settings[f][tag] floatValue]; } return i;
}

// ---- The page ----
static NSString *stills; static double fps_;
int kinora_flush(void);   // main.rs: Skia hands its drawing to the queue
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
  int plain = JSValueToBoolean(c, v[6]); size_t all = (size_t)a[3] * a[4] * 4;
  if (room >= all) { made_read(a[0], a[1], a[2], a[3], a[4], plain); if (!kept_answer(out, all, 0)) { mac_read(a[0], a[1], a[2], a[3], a[4], out, plain); kept_new(out, all); } } return JSValueMakeUndefined(c);
}
static JSValueRef write_part(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) {
  int a[9]; for (int i = 0; i < 9; i++) if (i != 5) a[i] = JSValueToNumber(c, v[i], NULL); size_t room; uint8_t *from = bytes_of(c, v[5], &room);
  if (room >= (size_t)a[6] + (size_t)a[7] * (a[4] - 1) + a[3] * 4) { made_write(a[0], a[1], a[2], a[3], a[4], from + a[6], a[7], a[8]); if (made_looks()) kinora_flush(); else mac_write(a[0], a[1], a[2], a[3], a[4], from + a[6], a[7], a[8]); } return JSValueMakeUndefined(c);
}
// Bytes for a script, which keeps them.
static void let_go(void *bytes, void *more) { free(bytes); }
int64_t once_get(const uint8_t *name, size_t n, const uint8_t **out); void once_give(const uint8_t *name, size_t n, const uint8_t *from, size_t many);
static JSValueRef bytes_for(JSContextRef c, NSData *d) { void *own = malloc(d.length ?: 1); memcpy(own, d.bytes, d.length); return JSObjectMakeTypedArrayWithBytesNoCopy(c, kJSTypedArrayTypeUint8Array, own, d.length, let_go, NULL, NULL); }
static NSString *stage;   // the folder
static NSString *word(JSContextRef c, JSValueRef v) { return [JSValue valueWithJSValueRef:v inContext:page].toString; }
// The place of a file in the stage's folder; nil for one outside of it.
static NSString *in_stage(NSString *name) { NSString *p = [stage stringByAppendingPathComponent:name].stringByStandardizingPath; return [p hasPrefix:[stage.stringByStandardizingPath stringByAppendingString:@"/"]] ? p : nil; }
static JSValueRef file_(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { NSString *p = in_stage(word(c, v[0])); NSData *d = p ? [NSData dataWithContentsOfFile:p] : nil; return d ? bytes_for(c, d) : JSValueMakeNull(c); }
static JSValueRef encode(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { return bytes_for(c, [word(c, v[0]) dataUsingEncoding:NSUTF8StringEncoding allowLossyConversion:YES]); }
static JSValueRef decode(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) {
  size_t many; uint8_t *b = bytes_of(c, v[0], &many); NSString *t = text(b, many) ?: [[NSString alloc] initWithBytes:b length:many encoding:NSISOLatin1StringEncoding]; return [JSValue valueWithObject:t inContext:page].JSValueRef;
}
// Where ICU would let a line end, by the language of the text (lines.js). The Mac brings ICU as a library, but not its headers.
void *ubrk_open(int type, const char *locale, const uint16_t *text, int32_t length, int *status); int32_t ubrk_first(void *b); int32_t ubrk_next(void *b); void ubrk_close(void *b);
static NSArray *line_ends(NSString *t, NSString *language) {
  NSUInteger n = t.length; NSMutableArray *all = [NSMutableArray array]; NSMutableData *d = [NSMutableData dataWithLength:n * 2 + 2]; [t getCharacters:d.mutableBytes range:NSMakeRange(0, n)];
  int status = 0; void *b = ubrk_open(2, language.UTF8String ?: "en", d.bytes, (int32_t)n, &status); if (!b || status > 0) return all;
  for (int32_t i = ubrk_first(b); i != -1; i = ubrk_next(b)) [all addObject:@(i)];
  ubrk_close(b); return all;
}
static JSValueRef list_for(JSContextRef c, size_t n, const double *all) { JSValueRef v[n]; for (size_t i = 0; i < n; i++) v[i] = JSValueMakeNumber(c, all[i]); return JSObjectMakeArray(c, n, v, NULL); }
int kinora_picture(uint32_t id, const uint8_t *from, size_t n, int file, int32_t *size); int kinora_pixels(uint32_t id, uint8_t *out, size_t n, int plain);
size_t kinora_crossings(const float *list, size_t n, float *out, size_t most); size_t kinora_measure(const float *list, size_t n, float *out, size_t most);
// picture(number, a file's name or bytes) -> [width, height, whether it has no holes], or null
static JSValueRef picture_(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) {
  int32_t size[3]; int ok; if (JSValueIsString(c, v[1])) { NSData *p = [in_stage(word(c, v[1])) dataUsingEncoding:NSUTF8StringEncoding]; ok = p && kinora_picture(JSValueToNumber(c, v[0], NULL), p.bytes, p.length, 1, size); } else { size_t many; uint8_t *b = bytes_of(c, v[1], &many); ok = kinora_picture(JSValueToNumber(c, v[0], NULL), b, many, 0, size); }
  return ok ? list_for(c, 3, (double[]){size[0], size[1], size[2]}) : JSValueMakeNull(c);
}
size_t kinora_encoded(const uint8_t *rgba, int w, int h, int quality, const uint8_t **out);
static JSValueRef encoded(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { size_t many; uint8_t *b = bytes_of(c, v[0], &many); int w = JSValueToNumber(c, v[1], NULL), h = JSValueToNumber(c, v[2], NULL); const uint8_t *out; if (many < (size_t)w * h * 4) return JSValueMakeUndefined(c); size_t size = kinora_encoded(b, w, h, JSValueToNumber(c, v[3], NULL), &out); return bytes_for(c, [NSData dataWithBytes:out length:size]); }
static JSValueRef pixels(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { size_t many; uint8_t *out = bytes_of(c, v[1], &many); return JSValueMakeBoolean(c, kinora_pixels(JSValueToNumber(c, v[0], NULL), out, many, JSValueToNumber(c, v[2], NULL))); }
static JSValueRef numbers_from(size_t (*ask)(const float *, size_t, float *, size_t), JSContextRef c, const JSValueRef *v) { size_t many; uint8_t *list = bytes_of(c, v[0], &many); float out[512]; size_t k = ask((float *)list, many / 4, out, 512); double all[k]; for (size_t i = 0; i < k; i++) all[i] = out[i]; return list_for(c, k, all); }
static JSValueRef crossings(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { return numbers_from(kinora_crossings, c, v); }
static JSValueRef measure(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { return numbers_from(kinora_measure, c, v); }
int kinora_sound(const double *list, size_t n, const float *const *samples, const size_t *lengths, size_t k, float *out, size_t m);   // out NULL: it is made while we go on
void kinora_clip(const uint8_t *clip, size_t n, double from, double length, int soon); size_t kinora_voice(const uint8_t **out); size_t kinora_unpack(const uint8_t *file, size_t n, const uint8_t **out);
static int may_wait;   // frames can be drawn while the score's sound is made
// sound(list, [the sides of its buffers], whether nobody but stage.js waits for it) gives all of it, side after side, or null: __sounded gets it later. voice() is the clip's own sound as a WAV file.
static JSValueRef sound(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) {
  size_t many; const double *list = (double *)bytes_of(c, v[0], &many); size_t k = [JSValue valueWithJSValueRef:v[1] inContext:page][@"length"].toUInt32, long_[k + 1], m = list[0] * list[1]; const float *at[k + 1];
  for (size_t i = 0; i < k; i++) { size_t b; at[i] = (float *)bytes_of(c, JSObjectGetPropertyAtIndex(c, (JSObjectRef)v[1], (unsigned)i, NULL), &b); long_[i] = b / 4; }
  if (may_wait && JSValueToBoolean(c, v[2])) { kinora_sound(list, many / 8, at, long_, k, NULL, 0); return JSValueMakeNull(c); }
  float *out = malloc(m * 4); kinora_sound(list, many / 8, at, long_, k, out, m); return JSObjectMakeTypedArrayWithBytesNoCopy(c, kJSTypedArrayTypeFloat32Array, out, m * 4, let_go, NULL, NULL);
}
static JSValueRef unpack(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { size_t many; uint8_t *file = bytes_of(c, v[0], &many); const uint8_t *out; size_t m = kinora_unpack(file, many, &out); return m ? bytes_for(c, [NSData dataWithBytes:out length:m]) : JSValueMakeNull(c); }
// stage.once: null where nobody shares, -2: make it, -3: wait, or the bytes.
static JSValueRef once_(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { NSData *d = [word(c, v[0]) dataUsingEncoding:NSUTF8StringEncoding]; const uint8_t *out; int64_t m = once_get(d.bytes, d.length, &out); return m == -1 ? JSValueMakeNull(c) : m < 0 ? JSValueMakeNumber(c, m) : bytes_for(c, [NSData dataWithBytesNoCopy:(void *)out length:m freeWhenDone:NO]); }
static JSValueRef give(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { NSData *d = [word(c, v[0]) dataUsingEncoding:NSUTF8StringEncoding]; size_t many; uint8_t *b = bytes_of(c, v[1], &many); once_give(d.bytes, d.length, b, many); return JSValueMakeUndefined(c); }
static JSValueRef voice(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { const uint8_t *out; size_t m = kinora_voice(&out); return bytes_for(c, [NSData dataWithBytesNoCopy:(void *)out length:m freeWhenDone:NO]); }
static JSValueRef font_(JSContextRef c, JSObjectRef f, JSObjectRef this, size_t n, const JSValueRef *v, JSValueRef *e) { size_t many; uint8_t *b = bytes_of(c, v[0], &many); return JSValueMakeNumber(c, font_from([NSData dataWithBytes:b length:many])); }
int kinora_chip(void);
int mac_page(const uint8_t *dir, size_t dn, const uint8_t *stage_js, size_t sn, const uint8_t *canvas_js, size_t cn, double *about, size_t about_n) { @autoreleasepool {
  NSString *folder = stage = text(dir, dn), *(^read)(NSString *) = ^(NSString *p) { return [NSString stringWithContentsOfFile:p encoding:NSUTF8StringEncoding error:nil]; };
  NSData *raw = [NSData dataWithContentsOfFile:[folder stringByAppendingPathComponent:@"stage.json"]]; if (!raw) return wrong(@"no stage.json in this folder");
  NSDictionary *s = [NSJSONSerialization JSONObjectWithData:raw options:0 error:nil]; NSArray *rate = [s[@"rate"] componentsSeparatedByString:@"/"];
  double fps = [rate[0] doubleValue] / (rate.count > 1 ? [rate[1] doubleValue] : 1), frames = [s[@"frames"] doubleValue];
  id (^data)(NSString *, id) = ^(NSString *name, id none) { NSData *d = [NSData dataWithContentsOfFile:[folder stringByAppendingPathComponent:name]]; return (d ? [NSJSONSerialization JSONObjectWithData:d options:NSJSONReadingFragmentsAllowed error:nil] : nil) ?: none; };
  // The layers with a picture for every frame.
  NSMutableArray *layers = [NSMutableArray new]; if (s[@"source"] && s[@"source"] != NSNull.null) [layers addObject:@"plate"];
  for (NSString *l in [NSFileManager.defaultManager contentsOfDirectoryAtPath:[folder stringByAppendingPathComponent:@"layers"] error:nil]) if ([NSFileManager.defaultManager fileExistsAtPath:[NSString stringWithFormat:@"%@/layers/%@/00000.png", folder, l]]) [layers addObject:l];
  [layers sortUsingSelector:@selector(compare:)];
  NSDictionary *clip = @{@"words": s[@"words"], @"width": s[@"width"], @"height": s[@"height"], @"footage": @{@"width": s[@"footage"][0], @"height": s[@"footage"][1]}, @"fps": @(fps), @"frames": s[@"frames"], @"duration": @(frames / fps), @"layers": layers, @"look": data(@"look.json", NSNull.null), @"tracks": data(@"track.json", @{}), @"sound": data(@"sound.json", NSNull.null)};
  about[0] = [s[@"width"] doubleValue]; about[1] = [s[@"height"] doubleValue]; about[2] = fps; about[3] = frames; fps_ = fps;
  page = [JSContext new]; page.exceptionHandler = ^(JSContext *c, JSValue *e) { fault = [NSString stringWithFormat:@"%@ (line %@:%@, %@)", e, e[@"line"], e[@"column"], e[@"stack"]]; };
  JSValue *native = [JSValue valueWithNewObjectInContext:page]; page[@"native"] = native;
  // A font whose file says that it is bold or slanted is not made so again, whatever the page calls it (font_custom_platform_data.cc).
  native[@"feign"] = ^(int f, int how) { return feign(f, how & (lacking(faces[f], YES, YES) | ~3)); };
  native[@"face"] = ^(NSString *family, int weight, int italic, int caps, int width) { return face(family, weight, italic, caps, width); };
  native[@"shape"] = ^(NSArray *f, double size, NSString *t, double gap, double word, int how) { return shape(f, size, t, gap, word, how); };
  NSString *source = s[@"source"], *why = nil; NSData *clip_ = [([source isKindOfClass:NSString.class] ? source : @"") dataUsingEncoding:NSUTF8StringEncoding]; kinora_clip(clip_.bytes ?: (const void *)"", clip_.length, [s[@"from"] doubleValue], frames / fps, [read([folder stringByAppendingPathComponent:@"index.html"]) containsString:@"score("]); if (clip_.length) footage_open(source, [s[@"from"] doubleValue], fps, [s[@"footage"][1] intValue], &why);
  native[@"line_ends"] = ^(NSString *t, NSString *language) { return line_ends(t, language); };
  native[@"power"] = ^(double x, double n) { return pow(x, n); };
  native[@"plate"] = ^(int frame) { uint32_t n = footage_frame(frame); if (!n && !fault) fault = [@"not in this renderer yet: " stringByAppendingString:why ?: @"this frame of the footage"]; return n; };
  native[@"axes"] = ^(int f) { return axes(f); }; native[@"vary"] = ^(int f, NSString *how) { return vary(f, how); };
  native[@"metrics"] = ^(int f, double size) { return metrics(f, size); }; gl_page(native);
  struct { const char *name; JSObjectCallAsFunctionCallback fn; } all[] = {{"submit", submit}, {"hit", hit}, {"measure", measure}, {"read", read_part}, {"write", write_part}, {"file", file_}, {"encode", encode}, {"decode", decode}, {"picture", picture_}, {"pixels", pixels}, {"crossings", crossings}, {"font", font_}, {"sound", sound}, {"voice", voice}, {"unpack", unpack}, {"encoded", encoded}, {"once", once_}, {"give", give}};
  for (int i = 0; i < sizeof all / sizeof *all; i++) native[@(all[i].name)] = [JSValue valueWithJSValueRef:JSObjectMakeFunctionWithCallback(page.JSGlobalContextRef, NULL, all[i].fn) inContext:page];
  [page evaluateScript:text(canvas_js, cn)]; if (kinora_chip()) return -1; if (fault) return wrong(fault);
  NSString *json = [[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:clip options:0 error:nil] encoding:NSUTF8StringEncoding];
  [page[@"__size"] callWithArguments:@[s[@"width"], s[@"height"]]];
  [page evaluateScript:[text(stage_js, sn) stringByReplacingOccurrencesOfString:@"__CLIP__" withString:json] withSourceURL:[NSURL URLWithString:@"stage.js"]];
  if (!fault) [page[@"__open"] callWithArguments:@[read([folder stringByAppendingPathComponent:@"index.html"]) ?: @""]];
  // Script after script, as they stand in the page. One that fails does not stop the others in a browser; here it stops all.
  while (!fault) { JSValue *next = [page[@"__next"] callWithArguments:@[]]; if (fault || !next.isObject) break; [page evaluateScript:next[0].toString withSourceURL:[NSURL URLWithString:[next[1].toString stringByAddingPercentEncodingWithAllowedCharacters:NSCharacterSet.URLPathAllowedCharacterSet]]]; }
  if (!fault) [page[@"__ready"] callWithArguments:@[]];
  while (!fault && [page[@"__tick"] callWithArguments:@[@0]].toBool) {}
  if (fault) return wrong(fault);
  seek = [page evaluateScript:@"((t) => { globalThis.__fault = \"waits\"; __seek(t).then(() => { __fault = null; }, (e) => { __fault = `${e.message}\\n${e.stack}`; }); })"]; picture = page[@"__picture"];
  return 0;
} }
// What the page's score sounds like, as a WAV file that stays until the next call; nothing if it has none. later: gives 1 if the sound is still being made; then mac_sounded takes it.
static int scored(const uint8_t **out, size_t *n) {
  static NSData *made; *n = 0; while (!fault && [page[@"__heard"].toString isEqual:@"waits"] && [page[@"__tick"] callWithArguments:@[]].toBool) {}
  JSValue *bad = page[@"__heard"], *m = page[@"__made"]; if (!fault && bad.isString) { if ([bad.toString isEqual:@"waits"]) { if (page[@"__sounded"].isObject) return 1; fault = @"it never finished"; } else fault = bad.toString; }
  if (fault) { wrong([@"the page's sound: " stringByAppendingString:fault]); fault = nil; return -1; }
  if (m.isObject) { size_t many; uint8_t *b = bytes_of(page.JSGlobalContextRef, m.JSValueRef, &many); made = [NSData dataWithBytes:b length:many]; *out = made.bytes; *n = many; } page[@"__made"] = nil; return 0;
}
int mac_score(int later, const uint8_t **out, size_t *n) { @autoreleasepool {
  may_wait = later; [page evaluateScript:@"globalThis.__heard = \"waits\"; __score().then((m) => { globalThis.__made = m && new Uint8Array(m.wav); __heard = null; }, (e) => { __heard = `${e.message}\\n${e.stack}`; });"]; return scored(out, n);
} }
int mac_sounded(float *all, size_t m, const uint8_t **out, size_t *n) { @autoreleasepool {
  JSContextRef c = page.JSGlobalContextRef; JSValue *ready = page[@"__sounded"]; page[@"__sounded"] = nil;
  [ready callWithArguments:@[[JSValue valueWithJSValueRef:JSObjectMakeTypedArrayWithBytesNoCopy(c, kJSTypedArrayTypeFloat32Array, all, m * 4, NULL, NULL, NULL) inContext:page]]]; return scored(out, n);
} }
// Moves the page to a time, which hands what it draws to the engine. canvas: the one that is the picture.
int mac_draw(double time, uint32_t *shown) { @autoreleasepool {
  footage_turn(); [seek callWithArguments:@[@(time)]];
  // Timers run only as long as the frame waits for them.
  while (!fault && [page[@"__fault"].toString isEqual:@"waits"] && [page[@"__tick"] callWithArguments:@[]].toBool) {}
  JSValue *bad = page[@"__fault"]; if (bad.isString) fault = [bad.toString isEqual:@"waits"] ? @"the page never finished this frame" : bad.toString;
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
static id<MTLCommandQueue> queue; static id<MTLComputePipelineState> plane_way, gather_way, share_way;
static NSMutableDictionary<NSNumber *, id<MTLTexture>> *canvases;
static dispatch_semaphore_t room; static double wait_time; static _Atomic int failed;
id<MTLSharedEvent> drawn; uint64_t sent;

// device, queue: what Skia is given, so that its work and ours stand in one line.
int mac_gpu(const uint8_t *source, size_t n, void **device, void **line) { @autoreleasepool {
  gpu = MTLCreateSystemDefaultDevice(); queue = [gpu newCommandQueue]; canvases = [NSMutableDictionary new]; drawn = [gpu newSharedEvent]; room = dispatch_semaphore_create(ALIVE - 1);
  NSError *e; id<MTLLibrary> lib = [gpu newLibraryWithSource:text(source, n) options:nil error:&e]; if (!lib) return wrong(e.localizedDescription);
  id<MTLComputePipelineState> (^way)(NSString *) = ^(NSString *name) { return [gpu newComputePipelineStateWithFunction:[lib newFunctionWithName:name] error:NULL]; };
  plane_way = way(@"planes"); gather_way = way(@"gather"); share_way = way(@"share"); if (!plane_way || !gather_way || !share_way) return wrong(@"planes.metal does not compile"); (void)e;
  *device = (__bridge void *)gpu; *line = (__bridge void *)queue; return 0;
} }

// ---- The video ----
static AVAssetWriter *writer; static AVAssetWriterInput *track; static AVAssetWriterInputPixelBufferAdaptor *into; static CVMetalTextureCacheRef cache;
static dispatch_queue_t order; static double write_time; static dispatch_semaphore_t films;   // macOS runs out of encoders when a film is drawn faster than its finished parts close, so one part at a time
int mac_video(const uint8_t *path, size_t n, uint32_t w, uint32_t h, double fps) { @autoreleasepool {
  NSString *out = text(path, n); fps_ = fps; if (!order) order = dispatch_queue_create("frames", DISPATCH_QUEUE_SERIAL);
  if (![out.pathExtension isEqual:@"mp4"]) { stills = out; [NSFileManager.defaultManager createDirectoryAtPath:out withIntermediateDirectories:YES attributes:nil error:nil]; return 0; }
  if (!films) films = dispatch_semaphore_create(1); dispatch_semaphore_wait(films, DISPATCH_TIME_FOREVER);
  NSURL *url = [NSURL fileURLWithPath:out]; [NSFileManager.defaultManager removeItemAtURL:url error:nil];
  NSError *e; writer = [AVAssetWriter assetWriterWithURL:url fileType:AVFileTypeMPEG4 error:&e]; if (!writer) return wrong(e.description);
  track = [AVAssetWriterInput assetWriterInputWithMediaType:AVMediaTypeVideo outputSettings:@{AVVideoCodecKey: AVVideoCodecTypeH264, AVVideoWidthKey: @(w), AVVideoHeightKey: @(h),
    AVVideoColorPropertiesKey: @{AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2},
    AVVideoCompressionPropertiesKey: @{AVVideoQualityKey: @.73, (id)kVTCompressionPropertyKey_SuggestedLookAheadFrameCount: @0 /* else the same pictures come out otherwise each time others encode too, and larger */, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoAllowFrameReorderingKey: @NO, AVVideoExpectedSourceFrameRateKey: @(fps), AVVideoMaxKeyFrameIntervalKey: @3600, AVVideoMaxKeyFrameIntervalDurationKey: @3600}}];
  track.expectsMediaDataInRealTime = NO; track.mediaTimeScale = 90000;
  into = [AVAssetWriterInputPixelBufferAdaptor assetWriterInputPixelBufferAdaptorWithAssetWriterInput:track sourcePixelBufferAttributes:@{(id)kCVPixelBufferPixelFormatTypeKey: @(kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange), (id)kCVPixelBufferWidthKey: @(w), (id)kCVPixelBufferHeightKey: @(h), (id)kCVPixelBufferIOSurfacePropertiesKey: @{}, (id)kCVPixelBufferMetalCompatibilityKey: @YES}];
  [writer addInput:track]; if (![writer startWriting]) return wrong(writer.error.description); [writer startSessionAtSourceTime:kCMTimeZero];
  if (!cache) CVMetalTextureCacheCreate(NULL, NULL, gpu, NULL, &cache);
  return 0;
} }
static dispatch_group_t saving; static dispatch_semaphore_t hands;   // pictures are packed by several hands at once
static void save(uint32_t number, NSString *path) {
  if (!saving) { saving = dispatch_group_create(); hands = dispatch_semaphore_create(8); } dispatch_semaphore_wait(hands, DISPATCH_TIME_FOREVER);
  size_t w = canvases[@(number)].width, h = canvases[@(number)].height; uint8_t *raw = malloc(w * h * 4); mac_read(number, 0, 0, (int)w, (int)h, raw, 0);
  dispatch_group_async(saving, dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{ @autoreleasepool {
  for (size_t i = 0; i < w * h * 4; i += 4) { int bare = 255 - raw[i + 3]; raw[i] += bare; raw[i + 1] += bare; raw[i + 2] += bare; }   // a page is white where nothing is drawn
  CGColorSpaceRef rgb = CGColorSpaceCreateWithName(kCGColorSpaceSRGB); CGContextRef c = CGBitmapContextCreate(raw, w, h, 8, w * 4, rgb, (CGBitmapInfo)kCGImageAlphaNoneSkipLast); CGImageRef i = CGBitmapContextCreateImage(c);
  CGImageDestinationRef d = CGImageDestinationCreateWithURL((CFURLRef)[NSURL fileURLWithPath:path], CFSTR("public.png"), 1, NULL); CGImageDestinationAddImage(d, i, NULL); if (!CGImageDestinationFinalize(d)) failed = 1;
  CFRelease(d); CGImageRelease(i); CGContextRelease(c); CGColorSpaceRelease(rgb); free(raw); dispatch_semaphore_signal(hands); } });
}
static id<MTLTexture> made(uint32_t number, uint32_t w, uint32_t h, MTLPixelFormat form) {
  id<MTLTexture> t = canvases[@(number)]; if (t && (!w || (t.width == w && t.height == h))) return t; if (!w) return nil;
  MTLTextureDescriptor *d = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:form width:w height:h mipmapped:NO]; d.usage = MTLTextureUsageRenderTarget | MTLTextureUsageShaderRead | (form == MTLPixelFormatRGBA8Unorm ? MTLTextureUsageShaderWrite : 0); d.storageMode = MTLStorageModePrivate;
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
static id<MTLCommandBuffer> opened(void) { if (kinora_flush()) failed = 1; mac_await(); return [queue commandBuffer]; }
static void close_(id<MTLCommandBuffer> b, BOOL frame) {
  [b encodeSignalEvent:drawn value:++sent];
  [b addCompletedHandler:^(id<MTLCommandBuffer> w) { if (w.error) { wrong(w.error.description); failed = 1; } if (frame) dispatch_semaphore_signal(room); }];
  [b commit];
}
void mac_commit(void) { if (made_looks()) kinora_flush(); else close_(opened(), NO); }
id<MTLCommandBuffer> mac_work(void) { return opened(); }
void mac_sent(id<MTLCommandBuffer> work) { close_(work, NO); }
int kinora_read(uint32_t id, int x, int y, int w, int h, uint8_t *out, int plain), kinora_write(uint32_t id, int x, int y, int w, int h, const uint8_t *from, size_t row, int plain);   // main.rs: canvases that lie in memory; 0: it is not one
static void copied(id<MTLCommandBuffer> (^begin)(void), uint32_t number, int x, int y, int w, int h, uint8_t *out, int plain);
void mac_read(uint32_t number, int x, int y, int w, int h, uint8_t *out, int plain) { if (!kinora_read(number, x, y, w, h, out, plain)) copied(^{ return opened(); }, number, x, y, w, h, out, plain); }
void mac_fetch(uint32_t number, int w, int h, uint8_t *out) { copied(^{ mac_await(); return [queue commandBuffer]; }, number, 0, 0, w, h, out, 0); }   // for skia.rs, which has handed over its drawing itself
// The colours without their alpha, on the chip as Chrome has it: its quotients are a hair off the true ones, and halves go up or down by that.
static NSString *const PLAIN = @"#include <metal_stdlib>\nusing namespace metal;\n"
  "kernel void plain(texture2d<float, access::read> from [[texture(0)]], device uchar4 *out [[buffer(0)]], constant int4 &room [[buffer(1)]], uint2 at [[thread_position_in_grid]]) {\n"
  "  float4 c = from.read(at + uint2(room.xy)); float3 rgb = saturate(c.rgb * (1 / max(c.a, .0001f))); float4 v = float4(rgb, c.a), low = floor(v * 255); out[at.y * room.z + at.x] = uchar4(low + step(.5, fma(v, 255, -low))); }\n";
static void copied(id<MTLCommandBuffer> (^begin)(void), uint32_t number, int x, int y, int w, int h, uint8_t *out, int plain) { @autoreleasepool {
  static id<MTLComputePipelineState> way; id<MTLTexture> t = canvases[@(number)]; memset(out, 0, (size_t)w * h * 4); int l = MAX(0, x), up = MAX(0, y), r = MIN(x + w, (int)t.width), d = MIN(y + h, (int)t.height), wide = r - l, high = d - up; if (!t || wide <= 0 || high <= 0) return;
  if (plain && !way) { NSError *e; id<MTLLibrary> lib = [gpu newLibraryWithSource:PLAIN options:nil error:&e]; way = lib ? [gpu newComputePipelineStateWithFunction:[lib newFunctionWithName:@"plain"] error:&e] : nil; if (!way) { wrong([NSString stringWithFormat:@"reading pixels: %@", e]); return; } }
  id<MTLBuffer> b = [gpu newBufferWithLength:(size_t)wide * high * 4 options:MTLResourceStorageModeShared]; id<MTLCommandBuffer> mine = begin(); int red = !plain && t.pixelFormat == MTLPixelFormatBGRA8Unorm ? 2 : 0;
  if (plain) { int room[4] = {l, up, wide, 0}; id<MTLComputeCommandEncoder> k = [mine computeCommandEncoder]; [k setComputePipelineState:way]; [k setTexture:t atIndex:0]; [k setBuffer:b offset:0 atIndex:0]; [k setBytes:room length:sizeof room atIndex:1]; [k dispatchThreads:MTLSizeMake(wide, high, 1) threadsPerThreadgroup:MTLSizeMake(way.threadExecutionWidth, 8, 1)]; [k endEncoding]; }
  else { id<MTLBlitCommandEncoder> k = [mine blitCommandEncoder]; [k copyFromTexture:t sourceSlice:0 sourceLevel:0 sourceOrigin:MTLOriginMake(l, up, 0) sourceSize:MTLSizeMake(wide, high, 1) toBuffer:b destinationOffset:0 destinationBytesPerRow:wide * 4 destinationBytesPerImage:(size_t)wide * high * 4]; [k endEncoding]; }
  close_(mine, NO); [mine waitUntilCompleted];
  for (int j = 0; j < high; j++) { const uint8_t *p = (const uint8_t *)b.contents + (size_t)j * wide * 4; uint8_t *q = out + ((size_t)(j + up - y) * w + l - x) * 4;
    if (red) for (int i = 0; i < wide; i++, p += 4, q += 4) { q[0] = p[2]; q[1] = p[1]; q[2] = p[0]; q[3] = p[3]; } else memcpy(q, p, (size_t)wide * 4); }
} }
void mac_write(uint32_t number, int x, int y, int w, int h, const uint8_t *from, int row, int plain) { @autoreleasepool {
  if (kinora_write(number, x, y, w, h, from, row, plain)) return;
  id<MTLTexture> t = canvases[@(number)]; if (!t || x < 0 || y < 0 || x + w > (int)t.width || y + h > (int)t.height) return; int red = t.pixelFormat == MTLPixelFormatBGRA8Unorm ? 2 : 0;
  id<MTLBuffer> b = [gpu newBufferWithLength:(size_t)w * h * 4 options:MTLResourceStorageModeShared]; uint8_t *q = b.contents;
  for (int j = 0; j < h; j++) { const uint8_t *p = from + (size_t)j * row; for (int i = 0; i < w; i++, p += 4, q += 4) { int a = p[3]; for (int n = 0; n < 3; n++) q[n == 1 ? 1 : n == 0 ? red : 2 - red] = plain && a < 255 ? (int)(p[n] * (a / 255.f) + .5f) : p[n]; q[3] = a; } }
  id<MTLCommandBuffer> mine = opened(); id<MTLBlitCommandEncoder> k = [mine blitCommandEncoder]; [k copyFromBuffer:b sourceOffset:0 sourceBytesPerRow:w * 4 sourceBytesPerImage:(size_t)w * h * 4 sourceSize:MTLSizeMake(w, h, 1) toTexture:t destinationSlice:0 destinationLevel:0 destinationOrigin:MTLOriginMake(x, y, 0)]; [k endEncoding]; close_(mine, NO);
} }
// A canvas becomes a frame of the video, or a picture in the folder.
// Motion blur: adds a canvas to those `before` it, and gives the mean of so many as a canvas of its own.
static const uint32_t SUM = (1 << 23) + 1, MEAN = (1 << 23) + 2;
static void pass(id<MTLComputePipelineState> way, id<MTLTexture> from, id<MTLTexture> to, uint32_t n) {
  id<MTLCommandBuffer> mine = opened(); id<MTLComputeCommandEncoder> c = [mine computeCommandEncoder]; [c setComputePipelineState:way]; [c setTexture:from atIndex:0]; [c setTexture:to atIndex:1]; [c setBytes:&n length:4 atIndex:0];
  [c dispatchThreads:MTLSizeMake(to.width, to.height, 1) threadsPerThreadgroup:MTLSizeMake(32, 8, 1)]; [c endEncoding]; close_(mine, NO);
}
static id<MTLTexture> sheet_of(uint32_t number, id<MTLTexture> like, MTLPixelFormat form) {
  if (canvases[@(number)]) return canvases[@(number)]; MTLTextureDescriptor *d = [MTLTextureDescriptor texture2DDescriptorWithPixelFormat:form width:like.width height:like.height mipmapped:NO];
  d.usage = MTLTextureUsageShaderRead | MTLTextureUsageShaderWrite; d.storageMode = MTLStorageModePrivate; return canvases[@(number)] = [gpu newTextureWithDescriptor:d];
}
void mac_gather(uint32_t shown, uint32_t before) { @autoreleasepool { id<MTLTexture> t = canvases[@(shown)]; pass(gather_way, t, sheet_of(SUM, t, MTLPixelFormatRGBA32Float), before); } }
uint32_t mac_share(uint32_t many) { @autoreleasepool { id<MTLTexture> t = canvases[@(SUM)]; pass(share_way, t, sheet_of(MEAN, t, MTLPixelFormatRGBA8Unorm), many); return MEAN; } }
int mac_show(int64_t frame, uint32_t shown) { @autoreleasepool {
  double t0 = mac_now(); dispatch_semaphore_wait(room, DISPATCH_TIME_FOREVER); wait_time += mac_now() - t0; id<MTLCommandBuffer> mine = opened(); id<MTLTexture> made = canvases[@(shown)];
  if (stills) { close_(mine, YES); [mine waitUntilCompleted]; save(shown, [stills stringByAppendingPathComponent:[NSString stringWithFormat:@"%05lld.png", frame]]); return 0; }
  CVPixelBufferRef image = NULL; CVMetalTextureRef light = NULL, tint = NULL;
  if (CVPixelBufferPoolCreatePixelBuffer(NULL, into.pixelBufferPool, &image)) return wrong(@"no room for a frame of video"); size_t w = CVPixelBufferGetWidth(image), h = CVPixelBufferGetHeight(image);
  CVMetalTextureCacheCreateTextureFromImage(NULL, cache, image, NULL, MTLPixelFormatR8Unorm, w, h, 0, &light); CVMetalTextureCacheCreateTextureFromImage(NULL, cache, image, NULL, MTLPixelFormatRG8Unorm, w / 2, h / 2, 1, &tint);
  id<MTLComputeCommandEncoder> c = [mine computeCommandEncoder]; [c setComputePipelineState:plane_way]; [c setTexture:made atIndex:0]; [c setTexture:CVMetalTextureGetTexture(light) atIndex:1]; [c setTexture:CVMetalTextureGetTexture(tint) atIndex:2]; [c dispatchThreads:MTLSizeMake(w / 2, h / 2, 1) threadsPerThreadgroup:MTLSizeMake(32, 8, 1)]; [c endEncoding];
  close_(mine, YES); AVAssetWriter *film = writer; AVAssetWriterInput *line = track; AVAssetWriterInputPixelBufferAdaptor *end = into;   // the next piece may begin before this frame is written
  dispatch_async(order, ^{ @autoreleasepool {
    [mine waitUntilCompleted]; double t = mac_now(); while (!line.readyForMoreMediaData && film.status == AVAssetWriterStatusWriting) usleep(200);
    if (![end appendPixelBuffer:image withPresentationTime:CMTimeMakeWithSeconds(frame / fps_, 90000)]) { wrong(film.error.description); failed = 1; }
    write_time += mac_now() - t; CFRelease(light); CFRelease(tint); CVPixelBufferRelease(image);
  } });
  return failed ? wrong(@"a frame failed") : 0;
} }
// The piece of video begun last is full; nobody waits for it but mac_finish.
static dispatch_group_t closing;
void mac_full(void) {
  if (!closing) closing = dispatch_group_create(); AVAssetWriter *film = writer; AVAssetWriterInput *line = track; writer = nil; dispatch_group_enter(closing);
  dispatch_async(order, ^{ [line markAsFinished]; [film finishWritingWithCompletionHandler:^{ if (film.status != AVAssetWriterStatusCompleted) { wrong(film.error.description); failed = 1; } dispatch_semaphore_signal(films); dispatch_group_leave(closing); }]; });
}
// times: waiting for a free slot, the writer's queue, the last frames of video.
int mac_finish(double *times, size_t n) {
  double t = mac_now(); if (order) dispatch_sync(order, ^{}); if (saving) dispatch_group_wait(saving, DISPATCH_TIME_FOREVER);
  if (closing) dispatch_group_wait(closing, DISPATCH_TIME_FOREVER);
  times[0] = wait_time; times[1] = write_time; times[2] = mac_now() - t; return failed ? -1 : 0;
}
