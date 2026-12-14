import { passages } from "./passages.js";
import * as T from "./vendor/three.module.min.js";
import { group, studio } from "./studio.js";
import { system } from "./systems.js";
import { rocket } from "./vehicle.js";

import { projectModels } from "./projects.js";
import { blackHole, background } from "./shaders.js";
function sky(scene) {
  const root = group(scene, 0, 0, -3000);
  let seed = 50;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const stars = new T.BufferGeometry();
  const data = Array.from({ length: 1350 }, () => [
    rand() - 0.5,
    rand() - 0.5,
    rand(),
  ]).flat();
  stars.setAttribute("position", new T.Float32BufferAttribute(data, 3));
  const uniforms = {
    clock: { value: 0 },
    depth: { value: 0 },
    speed: { value: 0 },
    ratio: { value: 1 },
    mouse: { value: new T.Vector2() },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float clock,depth,speed,ratio;uniform vec2 mouse;varying float f;varying float z;varying float streak;
 void main(){
  z=fract(position.z+.012*clock+.26*depth);
  vec2 p=position.xy*(1.6+z*.74)+mouse*z*.033;
  p.y=mod(p.y+1.2+depth*.15+clock*.004,2.4)-1.2;
  gl_Position=vec4(p,.51,1.);
  streak=1.+10.*z*z*speed;
  gl_PointSize=ratio*(1.+2.*z*z)*streak;
  f=(.32+.16*sin(clock*1.35+position.x*1500.))*smoothstep(0.,.28,z)*(1.-smoothstep(.80,1.,z));}`,
    fragmentShader: `varying float f;varying float z;varying float streak;
 void main(){vec2 q=gl_PointCoord-.5;float r=length(q*vec2(streak,1.));gl_FragColor=vec4(mix(vec3(.32,.54,1.),vec3(1.),z),f*(1.-smoothstep(.12,.5,r)));}`,
  });
  const points = new T.Points(stars, mat);
  points.frustumCulled = false;
  root.add(points);
  return ({ time, travel, speed, px, py }, ratio) => {
    uniforms.clock.value = time;
    uniforms.depth.value = travel;
    uniforms.speed.value = speed;
    uniforms.ratio.value = ratio;
    uniforms.mouse.value.set(px, py);
  };
}
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));
export function createUniverse(canvas, refresh) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "default",
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera();
  camera.position.z = 6000;
  camera.near = 1;
  camera.far = 12000;
  studio(scene);
  const stars = sky(scene),
    dust = background(scene, renderer);
  const systems = [
    blackHole(scene),
    ...[1, 2, 3, 4].map((i) => system(scene, i)),
    projectModels(scene, refresh),
  ];
  const transition = passages(scene);
  const shuttle = group(scene);
  const vehicle = rocket(shuttle);
  // Compile only the flight path, a scene at a time, after the first paint.
  // Keep the reader's project models out of the scroll path.
  let queue;
  canvas.addEventListener("webglcontextrestored", () => {
    queue = undefined;
    ratio = undefined;
  });
  function prepare() {
    const next = queue?.shift();
    if (!next || renderer.getContext().isContextLost()) return;
    renderer.compileAsync(next.root, camera, scene).then(schedule);
  }
  function schedule() {
    if (!queue?.length) return;
    if (window.requestIdleCallback)
      requestIdleCallback(prepare, { timeout: 180 });
    else setTimeout(prepare, 32);
  }
  let ratio;
  // A prefix of the random buffer remains evenly distributed. Reduce work
  // on shrinking systems without reallocating buffers or reshuffling points.
  const clouds = systems.map(({ root }) => {
    const list = [];
    root.traverse((o) => {
      if (o.isPoints)
        list.push({ geometry: o.geometry, count: o.geometry.drawRange.count });
    });
    return list;
  });
  function resize(scale) {
    const first = ratio === undefined;
    ratio = scale;
    renderer.setSize(
      Math.round(innerWidth * scale),
      Math.round(innerHeight * scale),
      false,
    );
    camera.left = -innerWidth / 2;
    camera.right = innerWidth / 2;
    camera.top = innerHeight / 2;
    camera.bottom = -innerHeight / 2;
    camera.updateProjectionMatrix();
    dust.resize(first);
  }
  function render(p) {
    const { body, time: t, px, py, speed, expanded } = p,
      w = innerWidth,
      h = innerHeight;
    stars(p, ratio);
    dust.move(p);
    const id = p.projectModel ? 5 : body;
    const model = systems[id];
    const load = smooth(Math.min(p.u, 1 - p.u) * 2.6);
    const fraction = 1 - 0.9 * load;
    for (const { geometry, count } of clouds[id])
      geometry.setDrawRange(0, Math.round(fraction * count));
    systems.forEach((m) => (m.root.visible = m === model && p.opacity > 0.025));
    const scale = p.radius * smooth(Math.min(1, p.opacity * 1.4));
    model.root.position.set(p.x - w * 0.5, h * 0.5 - p.y, 0);
    model.root.scale.setScalar(scale);
    model.root.rotation.set(
      p.tilt - py * 0.16,
      p.angle + px * 0.2,
      0.015 * Math.cos(0.45 * t),
      "YXZ",
    );
    const size =
      scale /
      (body === 0 ? 151 : p.projectModel ? 172 : body === 4 ? 238 : 261);
    p.ratio = ratio * Math.min(2.8, Math.max(0.34, Math.pow(size, 0.8)));
    p.strength =
      (Math.min(1.37, Math.pow(size, 0.43)) * smooth(p.opacity)) /
      Math.pow(fraction, 0.82);
    if (body === 4 && !p.detail) model.root.rotation.set(0, 0, 0);
    model.update(t, p);
    const { x, y, length, angle } = p.ship;
    shuttle.visible = !expanded && !p.detail && length > 1;
    shuttle.position.set(x - w * 0.5, h * 0.5 - y, 2100);
    shuttle.scale.setScalar(length / 2.7);
    shuttle.rotation.z = -angle;
    if (shuttle.visible) vehicle(t, p, ratio);
    transition.update(p, ratio, load);
    renderer.render(scene, camera);
    if (!queue) {
      queue = [
        transition,
        ...systems.slice(0, 5).filter((system) => system !== model),
      ];
      schedule();
    }
  }
  return { resize, render };
}
