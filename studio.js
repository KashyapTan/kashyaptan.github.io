import * as T from "./vendor/three.module.min.js";

export const tau = 2 * Math.PI;
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, material);
  parent.add(m);
  m.position.set(x, y, z);
  return m;
}
export function enamel(color, shine = 48, specular = 0x566789) {
  return new T.MeshPhongMaterial({ color, shininess: shine, specular });
}
export const white = enamel(0xeef3ff),
  blue = enamel(0x1651fd, 55, 0x719aff),
  metal = enamel(0x667ba0, 74, 0xcedaff),
  ink = enamel(0x111931),
  glass = enamel(0x051442, 80, 0xaccaff);
export function solid(color, opacity = 1) {
  return new T.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
  });
}
export const neon = solid(0x508aff),
  ice = solid(0xcbeaff);
const globe = new T.SphereGeometry(1, 48, 32);
export function ball(parent, r, material, x, y, z) {
  const m = mesh(parent, globe, material, x, y, z);
  m.scale.setScalar(r);
  return m;
}
export function torus(parent, r, w, mat, x, y, z) {
  return mesh(parent, new T.TorusGeometry(r, w, 10, 96), mat, x, y, z);
}
export function cylinder(parent, top, bottom, h, mat, x, y, z) {
  return mesh(parent, new T.CylinderGeometry(top, bottom, h, 48), mat, x, y, z);
}
export function path(parent, curve, r, mat, n = 64) {
  return mesh(parent, new T.TubeGeometry(curve, n, r, 6), mat);
}
function texture(paint) {
  const surface = document.createElement("canvas");
  surface.width = surface.height = 128;
  paint(surface.getContext("2d"));
  return new T.CanvasTexture(surface);
}
const glowMap = texture((ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  [
    [0, 1],
    [0.13, 0.72],
    [0.38, 0.24],
    [0.65, 0.065],
    [1, 0],
  ].forEach(([p, a]) => g.addColorStop(p, "rgba(255,255,255," + a + ")"));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
});
export function glow(parent, size, color, intensity, x = 0, y = 0, z = 0) {
  const m = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      color,
      transparent: true,
      opacity: intensity,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  m.position.set(x, y, z);
  m.scale.set(size, size, 1);
  parent.add(m);
  return m;
}
export function studio(scene) {
  scene.add(new T.HemisphereLight(0xfafafa, 0x535971, 0.86));
  function lamp(color, intensity, x, y, z) {
    const l = new T.DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    scene.add(l);
  }
  lamp(0xfffcf8, 2.35, -4, 6, 3);
  lamp(0x849cc7, 2.7, 4, -2, -3);
  lamp(0xffedd3, 2.36, -2, 3, -4);
}
// Rounded housings share a beveled cross-section and keep a real side profile
// when a user turns them edge on.
export function slab(parent, w, h, d, r, mat, x = 0, y = 0, z = 0) {
  const b = Math.min(0.048, d * 0.42, r * 0.72);
  const a = w / 2 - b,
    c = h / 2 - b,
    k = Math.max(r - b, 0.0001);
  const outline = new T.Shape();
  outline.moveTo(-a + k, -c);
  outline.lineTo(a - k, -c);
  outline.quadraticCurveTo(a, -c, a, -c + k);
  outline.lineTo(a, c - k);
  outline.quadraticCurveTo(a, c, a - k, c);
  outline.lineTo(-a + k, c);
  outline.quadraticCurveTo(-a, c, -a, c - k);
  outline.lineTo(-a, -c + k);
  outline.quadraticCurveTo(-a, -c, -a + k, -c);
  const geometry = new T.ExtrudeGeometry(outline, {
    depth: d - 2 * b,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geometry.center();
  return mesh(parent, geometry, mat, x, y, z);
}
export function segment(parent, a, b, r, mat) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b);
  const center = start.clone().lerp(end, 0.5);
  const m = cylinder(
    parent,
    r,
    r,
    start.distanceTo(end),
    mat,
    center.x,
    center.y,
    center.z,
  );
  m.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    end.sub(start).normalize(),
  );
  return m;
}
