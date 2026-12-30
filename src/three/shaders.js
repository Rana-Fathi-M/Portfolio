// One sky function shared by the dome, the water's horizon and nothing else,
// so the sea always dissolves into the exact colour behind it.
export const skyGLSL = /* glsl */ `
uniform vec3 uTop, uMid, uLow, uSun, uSunDir;
uniform float uStars, uDisc, uTime;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*vnoise(p); p = p*2.03 + 7.1; a *= .5; } return s; }
vec3 skyBase(vec3 d){
  float h = max(d.y, 0.);
  vec3 c = mix(uLow, uMid, smoothstep(0., .15, h));
  c = mix(c, uTop, smoothstep(.07, .36, h));
  float s = max(dot(d, uSunDir), 0.);
  c += uSun * (pow(s, 6.) * .16 + pow(s, 40.) * .28);
  return c;
}
vec3 sky(vec3 d){
  vec3 c = skyBase(d);
  float az = atan(d.x, d.z);
  float band = smoothstep(.02, .1, d.y) * smoothstep(.42, .16, d.y);
  vec2 q = normalize(d.xz + 1e-5) * 2.4; // a circle, so clouds wrap without a seam
  float cl = smoothstep(.5, .78, fbm(vec2(q.x + uTime * .004, q.y + d.y * 24.)));
  float s = max(dot(d, uSunDir), 0.);
  c = mix(c, mix(uMid * 1.12, uSun, .25 + .5 * pow(s, 5.)), cl * band * .5);
  c = mix(c, uSun * 1.25, smoothstep(.99915, .9993, dot(d, uSunDir)) * uDisc);
  if (uStars > .01) {
    vec2 g = vec2(az * 60., d.y * 75.); vec2 id = floor(g);
    float r = hash(id); vec2 o = fract(g) - .5 - (vec2(hash(id+3.), hash(id+9.)) - .5) * .7;
    float tw = .65 + .35 * sin(uTime * (1. + r * 2.) + r * 40.);
    c += vec3(1., .95, .86) * smoothstep(.09, .0, length(o)) * step(.86, r) * tw * uStars * smoothstep(.04, .3, d.y);
  }
  return c;
}`;

export const skyMat = {
  vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
  fragmentShader: /* glsl */ `varying vec3 vD; ${skyGLSL}
  void main(){ gl_FragColor = vec4(sky(normalize(vD)), 1.);
  #include <colorspace_fragment>
  }`,
};

export const seaShader = (uniforms) => ({
  name: 'Sea',
  uniforms: {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    tNormal: { value: null }, uDeep: { value: null }, uCalm: { value: 1 }, ...uniforms,
  },
  vertexShader: /* glsl */ `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
  void main(){ vUv = textureMatrix * vec4(position,1.); vW = (modelMatrix * vec4(position,1.)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: /* glsl */ `uniform sampler2D tDiffuse, tNormal; uniform vec3 uDeep; uniform float uCalm;
  varying vec4 vUv; varying vec3 vW; ${skyGLSL}
  vec2 wave(vec2 p){ float t = uTime;
    vec2 n = texture2D(tNormal, p / 61. + vec2(t*.010, t*.007)).xy + texture2D(tNormal, p / 43. - vec2(t*.009, -t*.012)).xy
           + texture2D(tNormal, p / 17. + vec2(-t*.022, t*.016)).xy * .7 + texture2D(tNormal, p / 7. + vec2(t*.04, t*.03)).xy * .45;
    return n - 1.575; }
  void main(){
    vec3 toEye = cameraPosition - vW; float dist = length(toEye); vec3 v = toEye / dist;
    vec2 w = wave(vW.xz) * uCalm;
    vec3 n = normalize(vec3(w.x * .34, 1., w.y * .34));
    vec4 uv = vUv; uv.xy += w * uv.w * vec2(.035, .075) * smoothstep(0., 30., dist);
    vec3 refl = texture2DProj(tDiffuse, uv).rgb;
    float f = .06 + .94 * pow(1. - max(dot(n, v), 0.), 3.2);
    vec3 c = mix(uDeep * (.85 + w.x * .5), refl, clamp(f, 0., .92));
    vec3 h = normalize(v + uSunDir);
    c += uSun * pow(max(dot(normalize(vec3(w.x*.5,1.,w.y*.5)), h), 0.), 340.) * 1.1 * uDisc;
    vec3 far = skyBase(normalize(vec3(-v.x, .004, -v.z)));
    c = mix(c, far, smoothstep(140., 520., dist));
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }`,
});
