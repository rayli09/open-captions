const QUILT = `
    float inside(vec2 p) { return dot(p - vec2(9.6 - turn * 2.2, 10.9), vec2(.42, .907)); }        // how far in from its edge
    float puffed(vec2 p) {
      float in_ = inside(p), x = dot(p, vec2(.907, -.42)) + turn * 1.6; if (in_ < 0.) return -6.; float body = 5.4 * sqrt(clamp(in_ / 7., 0., 1.)) - 2.2 + (puff * .5 + turn * 1.) * smoothstep(0., 6., in_) + .5 * sin(x * .37 + 1.);
      float a = abs(sin(x * .62 + .25 * sin(in_ * .5))), b = abs(sin((in_ - 1.2) * .55)); return body + 1.7 * pow(a, .6) * pow(b, .5);
    }`;
