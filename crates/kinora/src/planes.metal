// Taken whole from kinora's draw.metal: the finished picture becomes the two planes of a video frame.
#include <metal_stdlib>
using namespace metal;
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

// Motion blur: light adds up, not the values of a screen. The same sums as in crates/stage/src/page.rs.
kernel void gather(texture2d<float, access::read> picture [[texture(0)]], texture2d<float, access::read_write> sum [[texture(1)]],
                   constant uint &before [[buffer(0)]], uint2 at [[thread_position_in_grid]]) {
    float3 v = paper(picture.read(at)), light = select(pow((v + .055) / 1.055, 2.4), v / 12.92, v <= .04045);
    sum.write(float4(before ? sum.read(at).rgb + light : light, 1), at);
}
kernel void share(texture2d<float, access::read> sum [[texture(0)]], texture2d<float, access::write> picture [[texture(1)]],
                  constant uint &many [[buffer(0)]], uint2 at [[thread_position_in_grid]]) {
    float3 light = sum.read(at).rgb / many;
    picture.write(float4(select(1.055 * pow(light, 1 / 2.4) - .055, light * 12.92, light <= .0031308), 1), at);
}
