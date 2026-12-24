// Everything the canvas draws. Three steps a frame:
//   edges   every edge of every path counts for the four points of a pixel that lie behind it, on a sheet of masks
//   shapes  each thing drawn is one quad that reads its mask, its clips and what lies under it
//   planes  the finished picture becomes the two planes of a video frame
#include <metal_stdlib>
using namespace metal;

struct Edge { float2 a, b; float4 region; float2 shift; float exact, unused; };   // region: where the mask counts, in the canvas
struct Shape {
    float4 quad;          // pixels touched: x0 y0 x1 y1
    float4 colour;        // not multiplied by alpha
    float4 clip;          // the rectangle all is cut to
    float4 box;           // the shape itself for a rectangle, else where its mask counts
    float4 image0;        // canvas to picture: a b c d
    float4 image1;        // e f, then unused
    float4 source;        // the part of the picture that may be read
    float2 shift;         // canvas to mask sheet
    uint kind, op;        // kind: 0 rectangle, 1 path, 2 path even-odd, 3 letter, 13: a letter from its distance field, 14: an oval, 15: a frame, 16: a part of a circle
    float4 cuts[4];       // clips that are paths: shift x y, rule, unused
    uint cut_count, paint, pad0, pad1;    // paint: where its numbers begin, from 1; 0: one colour
};

struct EdgeOut { float4 at [[position]]; float2 a [[flat]]; float2 b [[flat]]; float2 shift [[flat]]; float exact [[flat]]; };

vertex EdgeOut edge_vertex(uint v [[vertex_id]], uint i [[instance_id]], constant Edge *edges [[buffer(0)]], constant float2 &sheet [[buffer(1)]]) {
    Edge e = edges[i];
    // From the edge to the right side of the region: all of that lies behind the edge.
    float2 lo = float2(clamp(floor(min(e.a.x, e.b.x)), e.region.x, e.region.z), clamp(floor(min(e.a.y, e.b.y)), e.region.y, e.region.w));
    float2 hi = float2(e.region.z, clamp(ceil(max(e.a.y, e.b.y)), e.region.y, e.region.w));
    float2 p = mix(lo, hi, float2(v & 1, v >> 1)) + e.shift;
    EdgeOut out;
    out.at = float4(p.x / sheet.x * 2 - 1, 1 - p.y / sheet.y * 2, 0, 1);
    out.a = e.a; out.b = e.b; out.shift = e.shift; out.exact = e.exact;
    return out;
}

// Where Metal takes its four samples in a pixel, and so where Chrome does.
constant float4 ACROSS(.375, .875, .125, .625), DOWN(.125, .375, .625, .875);
// Which of them lie to the right of the edge, signed by the edge's direction. With exact, the area itself.
fragment float4 edge_fragment(EdgeOut in [[stage_in]]) {
    float2 pixel = floor(in.at.xy) - in.shift, a = in.a - pixel, b = in.b - pixel;
    if (in.exact == 0) {
        if (a.y == b.y) discard_fragment();
        // Always from the upper end, so that two shapes that share an edge agree about it to the last bit.
        float2 up = a.y < b.y ? a : b, low = a.y < b.y ? b : a;
        bool4 beside = (DOWN >= up.y) & (DOWN < low.y), behind;
        if (all(max(abs(up), abs(low)) < 65536)) {
            // In whole numbers, 256ths of a pixel: a point that lies on the edge itself must not hang on how a slope is rounded.
            long2 u = long2(rint(up * 256)), l = long2(rint(low * 256)); long dx = l.x - u.x, dy = l.y - u.y;
            for (int k = 0; k < 4; k++) behind[k] = (long(DOWN[k] * 256) - u.y) * dx <= (long(ACROSS[k] * 256) - u.x) * dy;
        } else behind = up.x + (DOWN - up.y) * ((low.x - up.x) / (low.y - up.y)) <= ACROSS;
        return select(float4(0), float4(sign(b.y - a.y)), beside & behind);
    }
    float y0 = clamp(a.y, 0.f, 1.f), y1 = clamp(b.y, 0.f, 1.f), dy = y1 - y0;
    if (dy == 0) discard_fragment();
    float slope = (b.x - a.x) / (b.y - a.y);
    float u0 = 1 - (a.x + (y0 - a.y) * slope), u1 = 1 - (a.x + (y1 - a.y) * slope);
    float lo = min(u0, u1), hi = max(u0, u1), wide = hi - lo, mean;
    if (wide < 1e-4) mean = saturate((lo + hi) * .5);
    else { float from = saturate(lo), to = saturate(hi); mean = ((to - from) * (from + to) * .5 + max(0.f, hi - max(lo, 1.f))) / wide; }
    return dy * mean;
}

struct ShapeOut { float4 at [[position]]; uint i [[flat]]; };

vertex ShapeOut shape_vertex(uint v [[vertex_id]], uint i [[instance_id]], constant Shape *shapes [[buffer(0)]], constant float4 &size [[buffer(1)]]) {
    float2 p = mix(shapes[i].quad.xy, shapes[i].quad.zw, float2(v & 1, v >> 1)) - size.zw;
    return { float4(p.x / size.x * 2 - 1, 1 - p.y / size.y * 2, 0, 1), i };
}

// How much of a pixel a clip leaves: each edge by its distance from the centre, whatever the others do.
static float inside(float4 box, float2 at) {
    float4 near = saturate(float4(at - box.xy, box.zw - at) + .5);
    return near.x * near.y * near.z * near.w;
}
// Beyond a corner Skia's triangles take away this much of the way past the other edge too: tan 22.5 degrees.
constant float CORNER = .41421356;
// A rectangle, as Skia has it: by the edge nearest to the pixel's centre, fainter if it is less than a pixel wide.
static float rectangle(float4 box, float2 at) {
    float2 near = min(at - box.xy, box.zw - at), wide = box.zw - box.xy; float scale = min(1.f, min(wide.x, wide.y));
    return scale > 0 ? saturate(scale * (min(near.x, near.y) + CORNER * min(max(near.x, near.y), 0.f) + 1 - .5 * scale)) : 0;
}
// The same for a pixel's four points. Only where the centre is past two edges do they differ: each lies in the corner's triangles, in the
// strip along one side, or inside, and those run on to the centre each in its own way.
static float4 cornered(float4 box, float2 at) {
    float2 past = max(box.xy - at, at - box.zw), wide = box.zw - box.xy; float scale = min(1.f, min(wide.x, wide.y));
    if (scale <= 0 || any(past <= 0)) return rectangle(box, at);
    float4 out;
    for (int k = 0; k < 4; k++) {
        float2 p = floor(at) + float2(ACROSS[k], DOWN[k]), u = max(box.xy - p, p - box.zw);
        float away = all(u > 0) ? (u.x > u.y ? past.x + CORNER * past.y : past.y + CORNER * past.x) : any(u > 0) ? past.x + past.y : max(past.x, past.y);
        out[k] = saturate(scale * (1 - .5 * scale - away));
    }
    return out;
}
// How much of each of a pixel's four points is inside, given how often each is wound round: all or nothing, or the exact area's share.
static float4 rule(float4 wound, bool even_odd) {
    if (!even_odd) return min(1.f, abs(wound));
    float4 w = fmod(abs(wound), 2.f);
    return min(w, 2 - w);
}

// A letter from its distance field, as Skia has it (GrDistanceFieldGeoProc.cpp). q: the place in the letter sheet.
static float from_field(texture2d<float> letters, float2 q, float4 part, float thinner) {
    constexpr sampler linear(filter::linear, address::clamp_to_edge, coord::pixel);
    half distance = 7.96875h * (half(letters.sample(linear, q).r) - .50196078431h) - half(thinner);
    float2 along = float2(dfdx(distance), dfdy(distance)); float2x2 grain = float2x2(dfdx(q), dfdy(q));
    float n = dot(along, along);
    float soft = .65 * length(grain * (n < 1e-4 ? float2(.7071) : along * rsqrt(n)));
    return all(q >= part.xy) && all(q < part.zw) ? smoothstep(-soft, soft, float(distance)) : 0;
}

// An oval alone in its path, as Skia has it (analytic_rrect in sksl_graphite_frag.sksl and _vert.sksl): how far the pixel's centre
// lies from the curve. The chip draws it as the octagon round it, with a seam of one pixel outside. Points in that seam get the
// distance of the nearest place on the octagon, less how far outside the centre is. l: in the circle's own units, box: round it.
// Sums are made in Skia's order: with a radius of millions they round to whole pixels, and that shows.
static float away(float2 l, float2x2 back, float4 box, float2 r, float2 steep) {
    float2 from = l - box.xy, to = box.zw - l, edge = min(from, to), uv = r - edge, slope = uv / (r * r);
    float d = min(edge.x / steep.x, edge.y / steep.y), n = dot(uv, slope);
    return all(uv >= 0) && n > 0 ? min(d, .5 * (1 - n) / length(select(slope, -slope, from < to) * back)) : d;
}
static float cross2(float2 a, float2 b) { return a.x * b.y - a.y * b.x; }
static bool within(float2 p, float2 a, float2 b, float2 c) {
    float3 s = float3(cross2(b - a, p - a), cross2(c - b, p - b), cross2(a - c, p - c));
    return all(s >= 0) || all(s <= 0);
}
// Whether the stretch from a to b runs through a box.
static bool through(float2 a, float2 b, float4 box) {
    float2 d = select(b - a, float2(1e-9), b == a), u = (box.xy - a) / d, v = (box.zw - a) / d, lo = min(u, v), hi = max(u, v);
    return max(max(lo.x, lo.y), 0.f) < min(min(hi.x, hi.y), 1.f);
}
// Skia lays two triangles along each side of an outline outside it and two inside (AnalyticRRectRenderStep.cpp). Where a block of 2x2 pixels
// holds the two that share the outline and none else from outside, the chip takes them as one: all their samples in a pixel get the shade
// of the one the first of them lies in. It works through tiles of 32x16 pixels, and does not do this in one that three sides or more
// of the shape run through; that count is right nine times in ten. inner, outer: the samples of this pixel that get the one or the other.
static void merged(thread bool4 &inner, thread bool4 &outer, float2 at, float2x2 back, float2 shift, float2 middle, float2 core, float r, float s, bool filled, bool round, float2 m, float2 side) {
    float R = r + s, k = round ? .41421356 : 1, aa = max(length(back[0]), length(back[1])), det = back[0].x * back[1].y - back[1].x * back[0].y;
    bool solid = any(core + r <= s), line = !filled && (s == 0 || any(core + r == 0)), complex = line || (filled ? r <= 2 * aa : solid ? r == 0 && any(core + s <= aa) : r > 0 ? r <= s + 2 * aa : any(core <= s + aa));
    float q = solid || filled ? R - aa : r - s - aa;
    float2x2 on = float2x2(float2(back[1].y, -back[0].y), float2(-back[1].x, back[0].x)) * (1 / det);
    float2 tile = floor(at / float2(32, 16)) * float2(32, 16), last = on * (middle + (core + R * float2(1, -k)) - shift); int sides = 0;
    for (int i = 0; i < 4; i++) {
        float2 turn = i == 0 ? float2(1, 1) : i == 1 ? float2(-1, 1) : i == 2 ? float2(-1, -1) : float2(1, -1), u = R * float2(1, k), v = u.yx;
        float2 one = on * (middle + turn * (core + (i % 2 ? v : u)) - shift), two = on * (middle + turn * (core + (i % 2 ? u : v)) - shift);
        sides += through(last, one, float4(tile, tile + float2(32, 16))); if (round) sides += through(one, two, float4(tile, tile + float2(32, 16)));
        last = two;
    }
    if (sides > 2) return;
    float2 way = m * side, along = float2(-way.y, way.x), a, b, c;
    bool deep = !(round && q > 0) , cut = m.x != 0 && m.y != 0;
    if (cut) {
        a = middle + side * (core + R * float2(1, k)); b = middle + side * (core + R * float2(k, 1)); bool swap = dot(b - a, along) < 0;
        if (swap) { float2 t = a; a = b; b = t; }
        c = middle + side * (core + (deep ? float2(q) : swap ? float2(0, q) : float2(q, 0)));
    } else {
        float half_way = dot(abs(along), core); float2 out = middle + way * (dot(m, core) + R);
        a = out - along * (half_way + k * R); b = out + along * (half_way + k * R);
        c = middle + way * (dot(m, core) + q) - along * (half_way + (deep ? q : 0));
    }
    if (complex) c = middle;
    a = on * (a - shift); b = on * (b - shift); c = on * (c - shift);
    float2 up = normalize(way * back), third = (cut ? a : b) + up; a = floor(a * 256 + .5) / 256; b = floor(b * 256 + .5) / 256; c = floor(c * 256 + .5) / 256; third = floor(third * 256 + .5) / 256;
    float2 corner = 2 * floor(at / 2);
    int first = 0; bool4 both = false;
    for (int i = 0; i < 16; i++) {
        float2 pixel = corner + float2(i / 4 % 2, i / 8), p = pixel + float2(ACROSS[i % 4], DOWN[i % 4]);
        float out = dot(p - a, up); bool mine = all(pixel == floor(at));
        if (out >= 1) continue;
        bool over = out > 0 || out == 0 && (up.x > 0 || up.x == 0 && up.y > 0);
        if (over ? within(p, a, b, third) : within(p, a, b, c)) { if (mine) { both[i % 4] = true; if (!first) first = over ? 2 : 1; } }
        else if (over) return;
    }
    if (first == 1) { inner = inner || both; outer = outer && !both; }
    if (first == 2) { outer = outer || both; inner = inner && !both; }
}
static float4 oval(float2 at, float2x2 back, float2 shift, float4 box, bool four) {
    float2 l = back * at + shift, r = box.zw * .5 - box.xy * .5, middle = box.zw * .5 + box.xy * .5;
    float2 steep = float2(length(float2(back[0].x, back[1].x)), length(float2(back[0].y, back[1].y))), wide = 2 * r / steep;
    float scale = min(1.f, min(wide.x, wide.y)), bias = 1 - .5 * scale;
    float4 out = saturate(scale * (away(l, back, box, r, steep) + bias));
    float4 soft = 0; bool4 beyond = false; float2 first = 0, at_side = 0; float shade = 0;
    for (int k = 0; k < (four ? 4 : 1); k++) {
        float2 q = four ? back * (floor(at) + float2(ACROSS[k], DOWN[k])) + shift : l, a = abs(q - middle) / r, side = select(float2(-1), float2(1), q >= middle), edge = min(q - box.xy, box.zw - q);
        bool2 flat = bool2(a.y < .41421356 * a.x, a.x < .41421356 * a.y);
        if (flat.x ? edge.x >= 0 : flat.y ? edge.y >= 0 : a.x + a.y <= 1.41421356) continue;
        float2 m = side * (flat.x ? float2(1, 0) : flat.y ? float2(0, 1) : float2(.70710678)), up = (m / r) * back, step = back * (up / length(up));
        float outside = flat.x || flat.y ? -dot(min(l - box.xy, box.zw - l), abs(m)) / dot(steep, abs(m)) : (dot((l - middle) / r, m) - 1) / length(up);
        float2 on = l - step * outside, along = float2(-m.y, m.x); float t = dot((on - middle) / r, along);
        if (abs(t) > .41421356) on = middle + r * (m + along * sign(t) * .41421356);
        soft[k] = saturate(scale * (away(on, back, box, r, steep) - max(outside, 0.f) + bias));
        if (!any(beyond)) { first = m; at_side = side; shade = soft[k]; }
        beyond[k] = true;
    }
    if (!four) return beyond.x ? soft.xxxx : out.xxxx;
    if (!any(beyond)) return out;
    bool4 outer = beyond, inner = !beyond;
    merged(inner, outer, at, back, shift, middle, float2(0), r.x, 0, true, true, abs(first), at_side);
    return select(out, select(float4(shade), soft, beyond), outer);
}

// A rectangle, circle or line alone, or the line round it, under any matrix (analytic_rrect too). r: its corners' radius, s: half the
// line's width or 0, join: 1 sharp, 0 cut, -1 round. How far l lies from its edge, before the scale and what is added.
static float edge_of_frame(float2 l, float2x2 back, float4 box, float2 steep, float r, float s, float join, thread float &scale) {
    float2 from = l - box.xy, to = box.zw - l, near = min(from, to), size = box.zw - box.xy, outer = (s + near) / steep;
    float2 d = float2(min(outer.x, outer.y), -1);
    if (r == 0 && (s == 0 || join > 0)) d.x += CORNER * min(max(outer.x, outer.y), 0.f);
    if (s == 0 || any(size - 2 * s <= 0)) { float2 wide = (size + 2 * s) / steep; scale = min(1.f, min(wide.x, wide.y)); }
    else {
        float2 wide = 2 * s / steep, inner = wide - outer, most = select(float2(min(wide.x, wide.y)), wide, inner >= -.5);
        d.y = -max(inner.x, inner.y); scale = saturate(max(most.x, most.y));
    }
    float2 uv = r - near, way = select(float2(1), float2(-1), from < to);
    if (all(uv > 0)) {
        if (r > 0 || (s > 0 && join < 0)) {
            float share = 1 / (r * r + s * s); float2 slope = uv * share; float steepness = 1 / length((slope * way) * back);
            float f = .5 * steepness * (dot(uv, slope) - 1), w = r * s * share * steepness;
            d = min(d, float2(w - f, r - s <= 0 ? 1 : -(w + f)));
        } else if (join == 0) d.x = min(d.x, (s - uv.x - uv.y) / length(way * back));
    }
    return min(d.x, -d.y);
}
// Skia's lines have a seam where the outline is: beyond it a point gets the distance of the nearest place on the outline.
static float4 frame(float2 at, float2x2 back, float2 shift, float4 box, float r, float s, float join, bool seam, bool four) {
    float2 l = back * at + shift, steep = float2(length(float2(back[0].x, back[1].x)), length(float2(back[0].y, back[1].y))); float scale;
    float mine = edge_of_frame(l, back, box, steep, r, s, join, scale), bias = 1 - .5 * scale, R = r + s;
    float4 out = saturate(scale * (mine + bias));
    if (!seam || !four) return out;
    float2 middle = (box.xy + box.zw) * .5, core = (box.zw - box.xy) * .5 - r; bool round = R > 0 && (r > 0 || join < 0);
    float4 soft = 0; bool4 beyond = false, none = false; float2 edge = 0, at_side = 0; float shade = 0; float2 edges[4];
    for (int k = 0; k < 4; k++) {
        float2 q = back * (floor(at) + float2(ACROSS[k], DOWN[k])) + shift, side = select(float2(-1), float2(1), q >= middle), u = abs(q - middle) - core, m;
        float far = R;
        if (round) { u = max(u, 0.f); m = u.y < .41421356 * u.x ? float2(1, 0) : u.x < .41421356 * u.y ? float2(0, 1) : float2(.70710678); }
        else m = (u.x - R) / steep.x > (u.y - R) / steep.y ? float2(1, 0) : float2(0, 1);
        float2 way = m * side, up = way * back; float n = length(up), past = (dot(u, m) - far) / n;
        // An edge square to the pixels lies on a 256th of one, and a point right on it belongs to what lies right of it or below.
        if (up.x == 0 || up.y == 0) { bool right = up.x + up.y > 0; float p = up.y == 0 ? floor(at.x) + ACROSS[k] : floor(at.y) + DOWN[k], e = floor((right ? p - past : p + past) * 256 + .5) / 256; past = right ? p >= e : p < e; }
        if (past <= 0) continue;
        float outside = (dot(side * (l - middle) - core, m) - far) / n;
        float2 on = l - back * (up / n) * outside;
        if (round) { float2 along = float2(-m.y, m.x), v = side * (on - middle) - core; float t = dot(v, along), end = .41421356 * R; if (m.x == 1 ? t > end : m.y == 1 ? t < -end : abs(t) > end) on = middle + side * (core + m * R + along * sign(t) * end); }
        float2 past_both = (side * (l - middle) - core - R) / steep;
        // Off a square corner Skia lays two triangles of their own, which grow fainter from the corner itself.
        if (!round && r == 0 && all(u > R)) { float2 both = m.x == 1 ? float2(1, CORNER) : float2(CORNER, 1); on = middle + side * (core + R); outside = dot(past_both, both); none[k] = dot((u - R) / steep, both) >= 1; }
        soft[k] = saturate(scale * (edge_of_frame(on, back, box, steep, r, s, join, scale) - max(outside, 0.f) + bias));
        // The chip takes a corner's triangle and the one along the side next to it as one, too.
        for (int j = 0; j < k && !round; j++) if (beyond[j] && all(edges[j] == m * side)) { soft[k] = soft[j]; break; }
        edges[k] = m * side;
        if (!any(beyond)) { edge = m; at_side = side; shade = soft[k]; }
        beyond[k] = true;
    }
    if (!any(beyond)) return out;
    bool4 outer = beyond, inner = !beyond;
    merged(inner, outer, at, back, shift, middle, core, r, s, false, round, edge, at_side);
    return select(select(out, select(float4(shade), soft, beyond), outer), float4(0), none);
}
// Skia lays an eight-sided frame round it, and samples outside that get nothing.
static float4 framed(float2 at, float2 middle, float far) {
    float4 x = abs(floor(at.x) + ACROSS - middle.x), y = abs(floor(at.y) + DOWN - middle.y);
    return float4(max(max(x, y), (x + y) * .70710678) <= far);
}
// A part of a circle alone in its path (circular_arc in sksl_graphite_frag.sksl, planes as in GrOvalOpFactory.cpp). how: 0 filled from end
// to end, 1 a line, 2 a line with round ends.
static float turn(float2 at, float2 middle, float far, float near, float sweep, float how, float2 start, float2 stop) {
    float2 p = (at - middle) / far; float d = length(p), own = saturate(far * (1 - d)) * saturate(far * d - near), clip;
    if (how == 0) {
        float2 a = start * (far - .5), b = stop * (far - .5), n = normalize(float2(a.y - b.y, b.x - a.x)) * (sweep > 0 ? -1 : 1);
        return own * saturate(far * dot(p, n) - dot(n, a) + .5);
    }
    float2 n = float2(start.y, -start.x) * (sweep > 0 ? -1 : 1), o = float2(stop.y, -stop.x) * (sweep > 0 ? 1 : -1);
    float x = saturate(far * dot(p, n) + .5), y = saturate(far * dot(p, o) + .5);
    clip = abs(sweep) > M_PI_F ? saturate(x + y) : x * y;
    if (how == 2) {
        float mid = (far + near) * .5, r = (far - near) * .5; float2 v = at - middle;
        clip = saturate(clip + max(r - length(v - start * mid), 0.f) + max(r - length(v - stop * mid), 0.f));
    }
    return own * clip;
}

static float3 separable(uint op, float3 s, float3 d) {
    switch (op) {
        case 11: return s * d;
        case 12: return s + d - s * d;
        case 13: return select(1 - 2 * (1 - s) * (1 - d), 2 * s * d, d <= .5);
        case 14: return min(s, d);
        case 15: return max(s, d);
        case 16: return select(select(min(1.f, d / (1 - s)), float3(1), s >= 1), float3(0), d <= 0);
        case 17: return select(select(1 - min(1.f, (1 - d) / s), float3(0), s <= 0), float3(1), d >= 1);
        case 18: return select(1 - 2 * (1 - s) * (1 - d), 2 * s * d, s <= .5);
        case 19: { float3 g = select(sqrt(d), ((16 * d - 12) * d + 4) * d, d <= .25); return select(d + (2 * s - 1) * (g - d), d - (1 - 2 * s) * d * (1 - d), s <= .5); }
        case 20: return abs(s - d);
        default: return s + d - 2 * s * d;
    }
}
// Source and what is there, both multiplied by their alpha.
static float4 mixed(uint op, float4 s, float4 d) {
    switch (op) {
        case 0: return s + d * (1 - s.a);
        case 1: return d * (1 - s.a);
        case 2: return d * s.a;
        case 3: return s * d.a;
        case 4: return s * d.a + d * (1 - s.a);
        case 5: return d + s * (1 - d.a);
        case 6: return min(1.f, s + d);
        case 7: return s * (1 - d.a) + d * (1 - s.a);
        case 8: return s;
        case 9: return s * (1 - d.a);
        case 10: return d * s.a + s * (1 - d.a);
    }
    float3 cs = s.a > 0 ? s.rgb / s.a : 0, cd = d.a > 0 ? d.rgb / d.a : 0;
    return float4(s.rgb * (1 - d.a) + d.rgb * (1 - s.a) + s.a * d.a * separable(op, saturate(cs), saturate(cd)), s.a + d.a - s.a * d.a);
}

// ---- Paints: gradients and pictures, 20 numbers and then the stops: place, red, green, blue, alpha ----
// kind, canvas, how many stops, smoothing; canvas to paint: a b c d e f; then for a gradient what createLinearGradient and its like were
// given, for a picture the part that may be read, what is beside it across and down, how, its height.
static float4 stop(constant float *p, int i) { p += 20 + 5 * i; return float4(p[1], p[2], p[3], p[4]); }
static float4 ramp(constant float *p, float t) {
    int n = int(p[2]), i = 0; if (t <= p[20]) return stop(p, 0); if (t >= p[20 + 5 * (n - 1)]) return stop(p, n - 1);
    while (i + 1 < n && p[20 + 5 * (i + 1)] <= t) i++;
    float a = p[20 + 5 * i], b = p[25 + 5 * i]; return mix(stop(p, i), stop(p, i + 1), (t - a) / (b - a));
}
// Skia moves a gradient's colours by up to half a step, in blocks of 8x8 pixels, so that no bands show (MakeDitherLUT).
static float4 dithered(float4 c, float2 at) {
    uint x = uint(at.x), y = uint(at.y) ^ x, m = (y & 1) << 5 | (x & 1) << 4 | (y & 2) << 2 | (x & 2) << 1 | (y & 4) >> 1 | (x & 4) >> 2;
    float v = floor((m / 64.f - 63 / 128.f + .5f) * 255 + .5f) / 255 - .5f;
    return float4(clamp(c.rgb + v / 255, 0.f, c.a), c.a);
}
static float4 nearest_of(texture2d<float> t, float2 q, float4 part, float2 beside) {
    float2 size = part.zw - part.xy, k = select(q, part.xy + (q - part.xy) - floor((q - part.xy) / size) * size, beside == 1);
    if ((beside.x == 0 && (k.x < part.x || k.x >= part.z)) || (beside.y == 0 && (k.y < part.y || k.y >= part.w))) return 0;
    return t.read(uint2(clamp(floor(k), part.xy, part.zw - 1)));
}
static float4 read_at(texture2d<float> t, float2 q, float4 part, float2 beside, bool smooth, bool all_of_it) {
    constexpr sampler flat(filter::linear, address::clamp_to_edge, coord::pixel), tiled(filter::linear, address::repeat), near_tiled(filter::nearest, address::repeat);
    float2 size = part.zw - part.xy;
    if (beside.x == 1 && beside.y == 1 && all_of_it) return smooth ? t.sample(tiled, q / size) : t.sample(near_tiled, q / size);
    if (smooth && any(beside == 1)) {   // over the seam to the other side
        float2 at0 = floor(q - .5) + .5, f = q - at0; float4 c[4];
        for (int i = 0; i < 4; i++) c[i] = nearest_of(t, at0 + float2(i & 1, i >> 1), part, beside);
        return mix(mix(c[0], c[1], f.x), mix(c[2], c[3], f.x), f.y);
    }
    if (!smooth) return nearest_of(t, q, part, beside);
    float share = 1;
    if (beside.x == 0) share *= saturate(q.x - part.x + .5) * saturate(part.z - q.x + .5);
    if (beside.y == 0) share *= saturate(q.y - part.y + .5) * saturate(part.w - q.y + .5);
    return share * t.sample(flat, clamp(q, part.xy + .5, part.zw - .5));
}
static float4 cubic(float t) { float4 v(1, t, t * t, t * t * t); return float4(dot(v, float4(1, -9, 15, -7)), dot(v, float4(16, 0, -36, 21)), dot(v, float4(1, 9, 27, -21)), dot(v, float4(0, 0, -6, 7))) / 18; }   // Mitchell's
static float erf_of(float x) { float t = 1 / (1 + .3275911 * abs(x)); return copysign(1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * exp(-x * x), x); }
static float sum_at(float i, float wide) { return i < .5 ? 1 : i > wide - 1.5 ? 0 : floor(255 * .5 * (erf_of((3 - 6 * (i + .5) / wide) * M_SQRT1_2_F) + 1) + .5) / 255; }
static float summed(float t, float wide) { float u = clamp(t * wide - .5, 0.f, wide - 1), i = floor(u); return mix(sum_at(i, wide), sum_at(i + 1, wide), u - i); }
static float4 painted(constant float *p, float2 at, texture2d<float> picture) {
    float2 q = float2(p[4] * at.x + p[6] * at.y + p[8], p[5] * at.x + p[7] * at.y + p[9]); int kind = int(p[0]);
    if (kind == 4) {
        float4 part(p[10], p[11], p[12], p[13]), c; float2 beside(p[14], p[15]); uint how = uint(p[16]); float high = p[17];
        if (how & 1) { q.y = high - q.y; part = float4(part.x, high - part.w, part.z, high - part.y); }   // WebGL's rows run upwards
        if (p[3] == 3) {
            float2 at0 = floor(q - .5) + .5, f = q - at0; float4 x = cubic(f.x), y = cubic(f.y); c = 0;
            for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) c += x[i] * y[j] * read_at(picture, at0 + float2(i - 1, j - 1), part, beside, false, false);
            c.a = saturate(c.a); c.rgb = clamp(c.rgb, 0.f, c.a);
        } else c = read_at(picture, q, part, beside, p[3] > 0, part.x == 0 && part.y == 0 && part.z == picture.get_width() && part.w == picture.get_height());
        if (how & 2) c.a = 1;
        if (how & 4) c.rgb *= c.a;
        return c;
    }
    float t;
    if (kind == 1) { float2 a(p[10], p[11]), d = float2(p[12], p[13]) - a; t = dot(q - a, d) / dot(d, d); }
    else if (kind == 3) { float2 v = q - float2(p[11], p[12]); t = fract((atan2(v.y, v.x) - p[10]) / (2 * M_PI_F)); }
    else {
        // The greatest t whose circle, between and beyond the two given, goes through this point.
        float2 a(p[10], p[11]), d = float2(p[13], p[14]) - a, v = q - a; float r = p[12], e = p[15] - r, A = dot(d, d) - e * e, B = dot(v, d) + r * e, C = dot(v, v) - r * r;
        if (abs(A) < 1e-6 * dot(d, d) + 1e-12) { if (B == 0) return 0; t = C / (2 * B); if (r + t * e < 0) return 0; }
        else {
            float D = B * B - A * C; if (D < 0) return 0; D = sqrt(D);
            float one = (B + D) / A, two = (B - D) / A, hi = max(one, two), lo = min(one, two);
            if (r + hi * e >= 0) t = hi; else if (r + lo * e >= 0) t = lo; else return 0;
        }
    }
    float4 c = ramp(p, t); return float4(c.rgb * c.a, c.a);
}

// What a shape puts on a pixel: its colour, and how much of it lands on each of the pixel's four points.
struct Put { float4 source, points; };

static Put put(constant Shape &s, constant float *paints, float2 at, texture2d<float> masks, texture2d<float> letters, texture2d<float> picture, bool four) {
    float2 pixel = floor(at);
    float4 points = 1, own = 1;
    for (uint k = 0; k < s.cut_count; k++) points *= rule(masks.read(uint2(pixel + s.cuts[k].xy)), s.cuts[k].z > 0);
    float4 source = s.paint && paints[s.paint - 1] < 5 ? painted(paints + s.paint - 1, at, picture) * s.colour.a : float4(s.colour.rgb * s.colour.a, s.colour.a);
    if (s.paint && paints[s.paint - 1] < 4) source = dithered(source, pixel);
    if (s.paint && paints[s.paint - 1] == 4 && paints[s.paint + 17] > 0) source = float4(s.colour.rgb, 1) * source.a;
    bool counts = all(pixel >= s.box.xy) && all(pixel < s.box.zw);
    bool wide = s.op == 2 || s.op == 3 || s.op == 8 || s.op == 9 || s.op == 10;
    // Skia cuts a rectangle to a rectangular clip before it draws it, so an edge they share counts once; but not to less than a pixel.
    float4 both = float4(max(s.box.xy, s.clip.xy), min(s.box.zw, s.clip.zw)); bool cut = s.kind == 0 && !wide && all(both.zw - both.xy >= 1);
    if (cut || s.kind == 0) own = four ? cornered(cut ? both : s.box, at) : float4(rectangle(cut ? both : s.box, at));
    else if (s.kind == 13) own = from_field(letters, float2(s.image0.x * at.x + s.image0.z * at.y + s.image1.x, s.image0.y * at.x + s.image0.w * at.y + s.image1.y), s.source, 0);
    else if (s.kind == 14) own = oval(at, float2x2(s.image0.xy, s.image0.zw), s.image1.xy, s.source, four);
    else if (s.kind == 15) own = frame(at, float2x2(s.image0.xy, s.image0.zw), s.image1.xy, s.source, s.image1.z, s.image1.w, s.shift.x, s.shift.y > 0, four);
    else if (s.kind == 16 && s.image1.y == -2) {   // a blurred rectangle, by Skia's table of a bell's sum over six sigmas (GrBlurUtils.cpp)
        float six = 6 * s.image1.x, wide = max(32.f, exp2(ceil(log2(2 * ceil(six))))); float4 t = float4(at - s.image0.xy, s.image0.zw - at);
        if (all(s.image0.zw - s.image0.xy >= six)) { float2 u = max(-t.xy, -t.zw) + six / 2; own = summed(u.x / six, wide) * summed(u.y / six, wide); }
        else { t = (t + six / 2) / six; own = (1 - summed(t.x, wide) - summed(t.z, wide)) * (1 - summed(t.y, wide) - summed(t.w, wide)); }
    }
    else if (s.kind == 16 && s.image1.y < 0) {   // a blurred circle: 64 shades, from where it is full to where it is gone
        constant float *shades = paints + s.paint + 3; float u = clamp((length(at - s.image0.xy) + .5 - s.source.x) / s.source.y * 64 - .5, 0.f, 63.f); int i = min(int(u), 62);
        own = length(at - s.image0.xy) + .5 < s.source.x ? 1 : mix(shades[i], shades[i + 1], u - i);
    }
    else if (s.kind == 16) own = turn(at, s.image0.xy, s.image0.z, s.image0.w, s.image1.x, s.image1.y, s.source.xy, s.source.zw)* (four ? framed(at, s.image0.xy, s.image0.z) : float4(1));
    else if (!counts) own = 0;
    else if (s.kind == 3) own = letters.read(uint2(pixel + s.shift)).r;
    else own = rule(masks.read(uint2(pixel + s.shift)), s.kind == 2);
    // Mixing that changes the whole clip, not only what the shape covers, sees the shape as its source.
    if (!cut) points *= inside(s.clip, at);
    if (wide) source *= dot(own, .25); else points *= own;
    return { source, points };
}
static float4 over(uint op, float4 source, float share, float4 under) {
    if (op == 0) { source *= share; return source + under * (1 - source.a); }
    return mix(under, mixed(op, source, under), share);
}

#define SHEETS constant Shape *shapes [[buffer(0)]], constant float *paints [[buffer(1)]], constant float4 &size [[buffer(2)]], texture2d<float> masks [[texture(0)]], texture2d<float> letters [[texture(1)]], texture2d<float> picture [[texture(2)]]

// A pass in which nothing is sampled: one colour a pixel is enough.
fragment float4 shape_fragment(ShapeOut in [[stage_in]], float4 under [[color(0)]], SHEETS) {
    Put p = put(shapes[in.i], paints, in.at.xy + size.zw, masks, letters, picture, false);
    return over(shapes[in.i].op, p.source, p.points.x, under);
}

// Any other pass keeps a colour for each of the four points, as Chrome does, so that shapes that touch leave no seam. The four
// live only on the chip's tiles while the pass lasts: taken from the canvas at its start, their mean written to it at its end.
struct Four { float4 a [[color(0)]], b [[color(1)]], c [[color(2)]], d [[color(3)]]; };
struct Mean { float4 canvas [[color(4)]]; };
#define UNDER float4 a [[color(0)]], float4 b [[color(1)]], float4 c [[color(2)]], float4 d [[color(3)]]

fragment Four shape_fragment_four(ShapeOut in [[stage_in]], UNDER, SHEETS) {
    Put p = put(shapes[in.i], paints, in.at.xy + size.zw, masks, letters, picture, true); uint op = shapes[in.i].op;
    return { over(op, p.source, p.points.x, a), over(op, p.source, p.points.y, b), over(op, p.source, p.points.z, c), over(op, p.source, p.points.w, d) };
}
vertex float4 all_vertex(uint v [[vertex_id]]) { return float4(v & 1 ? 3 : -1, v >> 1 ? 3 : -1, 0, 1); }
fragment Four split_fragment(float4 canvas [[color(4)]]) { return { canvas, canvas, canvas, canvas }; }
fragment Mean mean_fragment(UNDER) { return { (a + b + c + d) * .25 }; }

// ---- Filters: from one layer to another ----
// kind, canvas, the first pixel of the one read, the first of the one written, then: 1 blur along x y, radius, weights; 2 at another size, how
// many of its pixels one of ours is, where our 0 lies in it; 3 blur both ways at once, radius, weights; 4 colours by one matrix after another, how many; each 0 and 20 numbers, or 1 and 256 values for each part.
fragment float4 filter_fragment(float4 at [[position]], constant float *p [[buffer(0)]], texture2d<float> from [[texture(0)]]) {
    constexpr sampler linear(filter::linear, address::clamp_to_zero, coord::pixel);
    float2 start(p[2], p[3]), here = at.xy + float2(p[4], p[5]); int kind = int(p[0]);
    #define READ(q) from.read(uint2(q))
    float2 q = here - start, size(from.get_width(), from.get_height()); float4 sum = 0;
    if (kind == 1) { int r = int(p[8]); for (int i = -r; i <= r; i++) { float2 o = q + i * float2(p[6], p[7]); if (all(o >= 0) && all(o < size)) sum += p[9 + abs(i)] * READ(o); } return sum; }
    if (kind == 2) return from.sample(linear, here * p[6] + float2(p[7], p[8]) - start);
    if (kind == 3) { int r = int(p[6]); for (int j = -r; j <= r; j++) for (int i = -r; i <= r; i++) { float2 o = q + float2(i, j); if (all(o >= 0) && all(o < size)) sum += p[7 + abs(i)] * p[7 + abs(j)] * READ(o); } return sum; }
    float4 c = all(q >= 0) && all(q < size) ? READ(q) : 0; if (c.a > 0) c.rgb /= c.a;
    constant float *m = p + 7;
    for (int k = 0; k < int(p[6]); k++) {
        if (*m++ > 0) { for (int r = 0; r < 4; r++) c[r] = m[256 * r + int(c[r] * 255 + .5)]; m += 1024; continue; }
        float4 v; for (int r = 0; r < 4; r++) v[r] = dot(c, float4(m[5 * r], m[5 * r + 1], m[5 * r + 2], m[5 * r + 3])) + m[5 * r + 4]; c = saturate(v); m += 20;
    }
    return float4(c.rgb * c.a, c.a);
}

// BT.709, video range. Colour is half as fine: the mean of four pixels, as ffmpeg makes it for `oc`.
static float3 paper(float4 c) { return c.rgb + 1 - c.a; }   // a page is white where nothing is drawn

kernel void planes(texture2d<float, access::read> picture [[texture(0)]], texture2d<float, access::write> light [[texture(1)]],
                   texture2d<float, access::write> tint [[texture(2)]], uint2 at [[thread_position_in_grid]]) {
    const float3 Y(.2126, .7152, .0722);
    uint2 p = at * 2, last = uint2(picture.get_width() - 1, picture.get_height() - 1);
    float3 sum = 0;
    for (uint y = 0; y < 2; y++) {
        float3 m = paper(picture.read(min(p + uint2(0, y), last))), r = paper(picture.read(min(p + uint2(1, y), last)));
        light.write(float4((16 + 219 * dot(m, Y)) / 255), p + uint2(0, y));
        light.write(float4((16 + 219 * dot(r, Y)) / 255), p + uint2(1, y));
        sum += (m + r) * .25;
    }
    float y = dot(sum, Y);
    tint.write(float4((128 + 224 * (sum.b - y) / 1.8556) / 255, (128 + 224 * (sum.r - y) / 1.5748) / 255, 0, 0), at);
}
