// The planet behind Jason: oceans, land, clouds, a glowing edge of air, and city lights where it is night.
// The map of the planet is a finished picture, and every frame only wraps it around a ball, which is quick.
import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';

/** Three gray maps below each other: the height of the ground, the clouds, and the city lights. */
export const PLANET_MAP = '/planet-map.webp';

/** The canvas is larger than the planet, so the air has room to glow. Same number as in HeroSection.css. */
const ROOM = 1.3;
/** Seconds for one turn. The clouds are a little faster than the ground. */
const TURN = 150;
const CLOUD_TURN = 112;
/** Which side of the ground and the clouds is in front when the page opens, in shares of a full turn. */
const FIRST_GROUND = 0.913;
const FIRST_CLOUDS = 0.177;

const VERTEX = `
attribute vec2 position; attribute vec2 uv;
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }`;

const PLANET = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tMap; uniform float uGround; uniform float uClouds; uniform float uEdge; uniform vec2 uLook;
const vec3 SUN = vec3(-0.62, 0.5, 0.6);
// Part 0 is the ground, 1 the clouds and 2 the lights.
float read(vec2 at, float part) { return texture2D(tMap, vec2(at.x, (2.0 - part + clamp(at.y, 0.002, 0.998)) / 3.0)).r; }
void main() {
  vec2 p = (vUv - 0.5) * 2.0 * ${ROOM.toFixed(2)};
  float far = length(p);
  vec3 sun = normalize(SUN);
  float side = dot(p / max(far, 0.001), normalize(sun.xy));
  // The air around the planet, brighter where the sun is.
  float air = exp(-max(far - 1.0, 0.0) * 15.0) * smoothstep(${ROOM.toFixed(2)}, 1.02, far) * mix(0.16, 0.95, smoothstep(-0.7, 0.9, side));
  vec3 light = vec3(0.3, 0.56, 1.0) * air;
  float cover = 0.0;
  if (far < 1.0 + uEdge) {
    float z = sqrt(max(0.0, 1.0 - far * far));
    vec3 n = vec3(p, z);
    // The axis is tilted, and leans a little towards the mouse.
    float tilt = 0.36 + uLook.x * 0.05; float nod = 0.16 + uLook.y * 0.06;
    vec3 q = vec3(n.x * cos(tilt) + n.y * sin(tilt), n.y * cos(tilt) - n.x * sin(tilt), n.z);
    q = vec3(q.x, q.y * cos(nod) + q.z * sin(nod), q.z * cos(nod) - q.y * sin(nod));
    vec2 map = vec2(atan(q.x, q.z) / 6.2831853 + 0.5, asin(clamp(q.y, -1.0, 1.0)) / 3.1415927 + 0.5);
    vec2 place = map + vec2(uGround, 0.0);
    vec2 sky = map + vec2(uClouds, 0.0);
    float cloud = read(sky, 1.0);
    float shadow = read(sky + vec2(0.006, -0.006), 1.0);
    float height = read(place, 0.0);
    float land = smoothstep(0.518, 0.53, height);
    vec3 sea = mix(vec3(0.01, 0.055, 0.25), vec3(0.03, 0.22, 0.68), smoothstep(0.36, 0.52, height));
    vec3 soil = mix(vec3(0.07, 0.36, 0.6), vec3(0.42, 0.64, 0.82), smoothstep(0.53, 0.7, height));
    float slope = read(place + vec2(-0.003, 0.004), 0.0) - height;
    vec3 color = mix(sea, soil * (1.0 - slope * 5.0 * smoothstep(0.1, 0.5, z)), land);
    float day = dot(n, sun);
    float lit = smoothstep(-0.16, 0.75, day);
    vec3 half1 = normalize(sun + vec3(0.0, 0.0, 1.0));
    color += (1.0 - land) * vec3(0.5, 0.72, 1.0) * pow(max(dot(n, half1), 0.0), 38.0) * 0.5;
    color *= 1.0 - shadow * 0.42;
    color = mix(color, vec3(0.86, 0.93, 1.0), cloud * 0.86);
    color *= lit * 1.12;
    float night = 1.0 - smoothstep(-0.12, 0.2, day);
    color += vec3(1.0, 0.7, 0.34) * read(place, 2.0) * night * (1.0 - cloud * 0.75) * smoothstep(0.08, 0.5, z) * 1.7;
    color += vec3(0.012, 0.03, 0.085) * (1.0 - lit);
    float rim = pow(1.0 - z, 3.2);
    color += vec3(0.28, 0.55, 1.0) * rim * mix(0.12, 1.15, smoothstep(-0.35, 0.65, day));
    cover = 1.0 - smoothstep(1.0 - uEdge, 1.0 + uEdge, far);
    light = mix(light, color, cover);
  }
  gl_FragColor = vec4(light, max(cover, max(light.r, max(light.g, light.b))));
}`;

/** Shows the planet in the canvas once its map has loaded. Without 3D graphics the simple planet from the CSS stays. */
export const createPlanet = (canvas: HTMLCanvasElement) => {
  let renderer: Renderer;
  try {
    renderer = new Renderer({ canvas, alpha: true, premultipliedAlpha: true, depth: false, dpr: Math.min(window.innerWidth < 1024 ? 1.6 : 2, window.devicePixelRatio || 1) });
  } catch {
    return undefined;
  }
  const { gl } = renderer;
  const map = new Texture(gl, { wrapS: gl.REPEAT, wrapT: gl.CLAMP_TO_EDGE, minFilter: gl.LINEAR, magFilter: gl.LINEAR, generateMipmaps: false });
  const uniforms = { tMap: { value: map }, uGround: { value: 0 }, uClouds: { value: 0 }, uEdge: { value: 0.01 }, uLook: { value: [0, 0] } };
  const planet = new Mesh(gl, { geometry: new Triangle(gl), program: new Program(gl, { vertex: VERTEX, fragment: PLANET, uniforms, depthTest: false }) });
  let isReady = false;

  const draw = (clock: number, x: number, y: number) => {
    uniforms.uGround.value = (FIRST_GROUND - clock / TURN) % 1;
    uniforms.uClouds.value = (FIRST_CLOUDS - clock / CLOUD_TURN) % 1;
    uniforms.uLook.value = [x, y];
    if (isReady) renderer.render({ scene: planet });
  };
  const resize = () => {
    const side = canvas.clientWidth;
    if (!side) return;
    renderer.setSize(side, side);
    canvas.style.removeProperty('width');
    canvas.style.removeProperty('height');
    uniforms.uEdge.value = (ROOM * 2) / (side * renderer.dpr);
  };

  const picture = new Image();
  picture.src = PLANET_MAP;
  picture.decode().then(() => {
    map.image = picture;
    isReady = true;
    draw(0, 0, 0);
    canvas.style.opacity = '1';
  }).catch(() => undefined);

  return { resize, draw };
};
