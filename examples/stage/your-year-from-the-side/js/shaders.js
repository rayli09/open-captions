const TINT = `
    const vec3 DRY = vec3(.90, .90, .86), WET = vec3(.012, .070, .56), RED = vec3(.80, .035, .012);
    vec3 glaze(float wet, float red){ vec3 c = mix(DRY, WET, smoothstep(.0, 1., pow(wet, .75))); return mix(c, RED, red); }
    vec3 through(float wet, float red){ vec3 c = mix(vec3(.88, .95, .985), vec3(.06, .27, 1.), smoothstep(0., 1., pow(wet, .8))); return mix(c, vec3(1., .02, .012), red); }
    float redness(vec4 what, float now){ return smoothstep(0., .16, now - what.y); }`;
