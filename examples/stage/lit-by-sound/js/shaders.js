const EYE = `
    uniform vec3 eye, ahead, aside, up; uniform vec4 glass;                 // half the width at one metre, shift x and y, how sharp far
    vec3 toward(vec2 uv) { vec2 s = (vec2(uv.x, 1. - uv.y) * 2. - 1.) * vec2(1, .5625) + glass.yz; return ahead + (aside * s.x + up * s.y) * glass.x; }`;
