// What moves outside the window, drawn on the graphics chip over the painted view: snow at night, kites
// and birds in the golden hour, rain in the monsoon. `uKind` is the mood's place in KINDS.
export const KINDS = ['night', 'gold', 'rain'];

const GLSL = `
  float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 outdoors(vec3 view, vec2 at) {
    if (uKind < 0.5) {
      float snow = 0.0;
      for (int i = 0; i < 4; i++) {
        float n = float(i);
        float size = 5.0 + n * 4.0;
        vec2 q = at * vec2(size, size * 1.12);
        q.y += uTime * (0.95 - n * 0.13);
        q.x += sin(uTime * 0.5 + q.y * 0.6 + n * 2.0) * 0.28;
        vec2 cell = floor(q);
        float r = dice(cell + n * 17.0);
        vec2 off = (vec2(dice(cell + 3.1), dice(cell + 7.7)) - 0.5) * 0.6;
        snow += smoothstep(0.17 * (0.5 + r * 0.5), 0.03, length(fract(q) - 0.5 - off)) * step(0.3, r) * (1.0 - n * 0.17);
      }
      // A little settles along the bottom of the pane.
      float heap = smoothstep(0.035 + 0.012 * sin(at.x * 19.0) + 0.008 * sin(at.x * 41.0), 0.0, at.y);
      return mix(view, vec3(0.86, 0.9, 1.0), min(1.0, snow * 0.9 + heap));
    }
    if (uKind < 1.5) {
      float haze = sin(at.x * 7.0 + uTime * 0.12) + sin(at.x * 13.0 - uTime * 0.09 + 2.0);
      view += vec3(1.0, 0.8, 0.55) * 0.09 * smoothstep(0.2, 2.0, haze) * smoothstep(0.55, 0.75, at.y) * smoothstep(1.0, 0.85, at.y);
      for (int i = 0; i < 5; i++) {
        float n = float(i);
        vec2 p = at - vec2(fract(uTime * 0.028 + 0.15) * 1.5 - 0.25 - abs(n - 2.0) * 0.045, 0.7 + (n - 2.0) * 0.035 + 0.02 * sin(uTime * 0.4 + n));
        p *= 26.0;
        float wing = abs(p.y - abs(p.x) * mix(0.15, 0.85, 0.5 + 0.5 * sin(uTime * 6.0 + n * 1.3)));
        view = mix(view, vec3(0.22, 0.09, 0.12), step(abs(p.x), 0.55) * smoothstep(0.17, 0.05, wing));
      }
      for (int i = 0; i < 3; i++) {
        float n = float(i);
        vec2 c = vec2(0.24 + n * 0.27, 0.5 + 0.13 * mod(n, 2.0)) + 0.045 * vec2(sin(uTime * 0.55 + n * 2.1), sin(uTime * 0.8 + n));
        vec2 p = at - c;
        float thread = smoothstep(0.004, 0.0015, abs(p.x + p.y * (0.3 - n * 0.35) + 0.02 * sin(p.y * 7.0 + uTime))) * step(p.y, 0.0);
        view = mix(view, vec3(0.35, 0.16, 0.14), thread * 0.45);
        vec3 paper = i == 0 ? vec3(0.85, 0.08, 0.1) : i == 1 ? vec3(0.05, 0.42, 0.3) : vec3(0.35, 0.1, 0.55);
        view = mix(view, paper, smoothstep(0.036, 0.031, abs(p.x) + abs(p.y) * 0.85));
      }
      return view;
    }
    float rain = 0.0;
    for (int i = 0; i < 2; i++) {
      float n = float(i);
      vec2 q = vec2(at.x * (22.0 + n * 16.0) + at.y * 1.5, at.y * (2.4 + n));
      float lane = dice(vec2(floor(q.x), n));
      q.y += uTime * (3.2 + lane * 1.6);
      rain += smoothstep(0.11, 0.0, abs(fract(q.x) - 0.5)) * step(0.45, dice(floor(q) + n)) * fract(-q.y) * (0.3 - n * 0.1);
    }
    // Drops running down the glass.
    vec2 g = vec2(at.x * 7.0, at.y * 1.6 + uTime * 0.22 + dice(vec2(floor(at.x * 7.0), 9.0)) * 3.0);
    vec2 d = fract(g) - vec2(0.5 + 0.2 * sin(at.y * 22.0), 0.5);
    rain += smoothstep(0.07, 0.03, length(d * vec2(1.0, 4.4))) * 0.45;
    return view + vec3(0.72, 0.9, 0.95) * rain;
  }`;

/** Makes the view's material alive. clock: { value: seconds }, kind: { value: index in KINDS }. */
export const enliven = (material, clock, kind) => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = clock;
    shader.uniforms.uKind = kind;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform float uTime;\nuniform float uKind;\n${GLSL}`,
      )
      .replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb = outdoors(diffuseColor.rgb, vMapUv);',
      );
  };
  material.customProgramCacheKey = () => 'outdoors';
  return material;
};
