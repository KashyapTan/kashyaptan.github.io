import * as T from "./vendor/three.module.min.js";
import {
  group,
  mesh,
  ball,
  slab,
  torus,
  path,
  segment,
  glow,
  solid,
  enamel,
  blue,
  white,
  metal,
  neon,
  ice,
  ink,
  glass,
  tau,
  cylinder,
} from "./studio.js";

const cyan = solid(0x46deff),
  mint = solid(0x51ffbd),
  purple = solid(0xac8aff);
function check(g, m) {
  segment(g, [-0.16, 0, 0], [-0.035, -0.13, 0], 0.036, m);
  segment(g, [-0.066, -0.13, 0], [0.176, 0.126, 0], 0.036, m);
}
function search(g, m) {
  torus(g, 0.122, 0.029, m, -0.042, 0.038);
  segment(g, [0.044, -0.05, 0], [0.177, -0.19, 0], 0.033, m);
}
function code(g, m) {
  for (const d of [-1, 1]) {
    segment(g, [d * 0.104, 0.104, 0], [d * 0.204, -0.014, 0], 0.028, m);
    segment(g, [d * 0.104, -0.104, 0], [d * 0.204, 0.014, 0], 0.028, m);
  }
  segment(g, [-0.037, -0.154, 0], [0.037, 0.154, 0], 0.024, m);
}
function windowFrame(parent, w, h, mat) {
  const screen = group(parent);
  slab(screen, w, h, 0.131, 0.105, mat);
  slab(screen, w - 0.092, h - 0.201, 0.039, 0.055, ink, 0, -0.056, 0.069);
  for (let i = 0; i < 3; i++)
    ball(
      screen,
      0.022,
      signals[i],
      -w / 2 + 0.096 + i * 0.076,
      h / 2 - 0.082,
      0.066,
    );
  return screen;
}
const silver = enamel(0xb6c2d3, 47, 0xfafaff),
  carbon = enamel(0x242831),
  amber = solid(0xffc171);
const signals = [solid(0xff7775), solid(0xffca62), solid(0x6be390)];
function disc(root, r, h, m, x, y, z) {
  const disk = cylinder(root, r, r, h, m, x, y, z);
  disk.rotation.x = Math.PI / 2;
  return disk;
}
function assistant(root, refresh) {
  const desktop = windowFrame(root, 2.13, 1.32, carbon);
  desktop.position.set(0.03, 0.24, -0.345);
  const bars = [];
  for (let i = 0; i < 7; i++) {
    const w = [1.22, 0.57, 1.37, 0.81, 0.35, 1.36, 0.9][i];
    const row = group(desktop, -0.862, 0.33 - i * 0.127, 0.105);
    slab(row, w, 0.033, 0.02, 0.016, [ice, purple, cyan, neon][i % 4], w * 0.5);
    bars.push(row);
  }
  // The supplied mark sits on a moving voice controller above the desktop.
  const device = group(root, 0, -0.067, 0.305);
  disc(device, 0.565, 0.325, carbon, 0, 0, 0);
  torus(device, 0.531, 0.042, silver, 0, 0, 0.139);
  disc(device, 0.525, 0.088, ink, 0, 0, 0.157);
  torus(device, 0.499, 0.007, cyan, 0, 0, 0.208);
  const mark = new T.TextureLoader().load(
    "icons/xpdite-logo-transparent.svg",
    refresh,
  );
  const label = new T.MeshBasicMaterial({
    map: mark,
    transparent: true,
    depthWrite: false,
  });
  mesh(device, new T.PlaneGeometry(0.766, 0.53), label, 0, 0, 0.212);
  const rotors = [1, -1].map((d, i) => {
    const r = 0.61 + i * 0.062;
    const wheel = group(device);
    mesh(
      wheel,
      new T.TorusGeometry(r, 0.012, 8, 84, Math.PI * 1.55),
      i ? metal : neon,
    );
    ball(wheel, 0.03, i ? white : cyan, r);
    return wheel;
  });
  const prompt = group(root, -0.89, 0.764, 0.256);
  slab(prompt, 0.66, 0.324, 0.088, 0.103, metal);
  slab(prompt, 0.626, 0.29, 0.022, 0.093, ink, 0, 0, 0.05);
  const dots = [-1, 0, 1].map((i) =>
    ball(prompt, 0.032, ice, i * 0.136, 0, 0.075),
  );
  const task = group(root, 0.907, -0.385, 0.35);
  slab(task, 0.481, 0.455, 0.103, 0.076, carbon);
  check(group(task, 0, 0, 0.067), mint);
  const row = group(root, 0, -0.955, 0.13);
  slab(row, 1.75, 0.305, 0.144, 0.118, metal);
  slab(row, 1.716, 0.275, 0.023, 0.109, ink, 0, 0, 0.076);
  ball(row, 0.048, cyan, -0.726, 0, 0.09);
  const waveform = Array.from({ length: 27 }, (_, i) =>
    slab(
      row,
      0.023,
      0.142,
      0.022,
      0.011,
      i > 14 ? ice : neon,
      -0.546 + i * 0.05,
      0,
      0.093,
    ),
  );
  return (t) => {
    root.rotation.set(
      0.096 + 0.094 * Math.sin(0.8 * t),
      -0.31 + 0.26 * Math.sin(t * 0.61),
      0.083,
    );
    device.position.y = -0.067 + Math.sin(1.84 * t) * 0.045;
    device.rotation.y = 0.19 * Math.sin(t * 1.56);
    rotors.forEach((m, i) => (m.rotation.z = i ? 3 - t * 1.3 : t * 1.8));
    prompt.position.y = 0.76 + Math.sin(1.84 * t + 0.9) * 0.09;
    dots.forEach((d, i) => (d.position.y = Math.sin(5 * t - i) * 0.028));
    task.scale.setScalar(0.84 + 0.2 * Math.sin(2 * t));
    task.rotation.z = -0.13 + Math.sin(t) * 0.14;
    bars.forEach((b, i) => (b.scale.x = 0.72 + 0.26 * Math.sin(3 * t - i)));
    waveform.forEach(
      (a, i) =>
        (a.scale.y = 0.28 + 0.86 * Math.abs(Math.cos(5 * t - i * 0.88))),
    );
  };
}
function localSearch(root) {
  const pages = [0, 1, 2].map((i) => {
    const g = group(root, 0, 0, (i - 1) * 0.27);
    slab(g, 1.33, 1.64, 0.099, 0.085, [metal, silver, carbon][i]);
    for (let j = 0; j < 6; j++) {
      const w = [0.84, 0.5, 0.81, 0.62, 1.02, 0.72][j];
      slab(
        g,
        w,
        0.044,
        0.013,
        0.006,
        [purple, ice, cyan][j % 3],
        -0.472 + w * 0.5,
        0.212 - j * 0.14,
        0.054,
      );
      ball(g, 0.017, neon, -0.55, 0.212 - j * 0.14, 0.055);
    }
    const handle = group(g, -0.32, 0.514, 0.077);
    code(handle, mint);
    handle.scale.setScalar(0.85);
    return g;
  });
  const magnifier = group(root, 0.382, 0.06, 0.62);
  const lens = solid(0x79d6fc, 0.196);
  disc(magnifier, 0.425, 0.027, lens);
  torus(magnifier, 0.445, 0.054, silver);
  torus(magnifier, 0.485, 0.025, carbon, 0, 0, -0.038);
  torus(magnifier, 0.408, 0.009, cyan, 0, 0, 0.032);
  const grip = group(magnifier);
  grip.rotation.z = 0.89;
  cylinder(grip, 0.052, 0.054, 0.226, silver, 0, -0.552);
  cylinder(grip, 0.088, 0.103, 0.557, carbon, 0, -0.914);
  for (let j = 0; j < 9; j++)
    cylinder(
      grip,
      0.099,
      0.101,
      0.024,
      j === 8 ? silver : metal,
      0,
      -0.759 - j * 0.05,
    );
  const scan = slab(magnifier, 0.76, 0.018, 0.011, 0.005, cyan, 0, 0, 0.043);
  const shine = mesh(
    magnifier,
    new T.TorusGeometry(0.37, 0.01, 5, 25, 0.7),
    ice,
    0,
    0,
    0.052,
  );
  shine.rotation.z = 1.6;
  return (t) => {
    root.rotation.set(
      0.063 + 0.085 * Math.sin(t),
      -0.33 + 0.21 * Math.cos(t * 0.85),
      0.083,
    );
    pages.forEach((m, i) => {
      m.position.x = -0.066 - (2 - i) * (0.23 + 0.056 * Math.sin(t * 1.74));
      m.position.y = 0.039 * (i - 1) + 0.035 * Math.cos(t + i);
      m.rotation.z = (2 - i) * 0.14;
    });
    magnifier.position.x = 0.13 + 0.33 * Math.cos(t * 1.65);
    magnifier.position.y = 0.22 * Math.sin(t * 1.43);
    magnifier.rotation.y = 0.23 * Math.sin(t * 1.3);
    scan.position.y = 0.196 * Math.sin(t * 3.16);
  };
}
function scraper(root) {
  const browser = windowFrame(root, 1.654, 0.819, carbon);
  browser.position.y = 0.787;
  slab(browser, 1.24, 0.064, 0.022, 0.012, metal, 0.14, 0.324, 0.083);
  slab(browser, 0.485, 0.411, 0.02, 0.01, neon, -0.455, -0.046, 0.101);
  for (let j = 0; j < 4; j++)
    slab(
      browser,
      [0.79, 0.48, 0.67, 0.42][j],
      0.034,
      0.018,
      0.008,
      j ? ice : mint,
      0.285,
      -0.198 + j * 0.094,
      0.105,
    );
  const sweep = slab(
    browser,
    0.016,
    0.524,
    0.017,
    0.007,
    mint,
    0,
    -0.054,
    0.118,
  );
  glow(sweep, 0.47, 0x23ffc3, 0.45);
  const funnel = group(root, 0, 0.014);
  const shell = solid(0x66dfe7, 0.153);
  shell.side = T.DoubleSide;
  mesh(funnel, new T.CylinderGeometry(0.718, 0.234, 0.524, 48, 1, true), shell);
  const layers = [0, 1, 2, 3, 4].map((i) => {
    const r = 0.719 - i * 0.122;
    const loop = group(funnel, 0, 0.262 - 0.131 * i);
    torus(loop, r, i % 2 ? 0.012 : 0.019, i % 2 ? mint : silver).rotation.x =
      Math.PI / 2;
    ball(loop, 0.031, ice, r);
    return loop;
  });
  const data = Array.from({ length: 11 }, (_, i) =>
    slab(root, 0.082, 0.082, 0.081, 0.015, [mint, cyan, amber][i % 3]),
  );
  const storage = [0, 1, 2].map((i) => {
    const g = group(root, 0, -0.746 - 0.147 * i);
    slab(g, 1.45, 0.132, 0.726, 0.049, carbon);
    for (let j = 0; j < 3; j++)
      ball(g, 0.019, j === 2 ? mint : silver, -0.589 + j * 0.083, 0, 0.361);
    slab(g, 0.66, 0.027, 0.017, 0.006, i === 0 ? cyan : metal, 0.299, 0, 0.366);
    return g;
  });
  return (t) => {
    root.rotation.set(
      0.293 + 0.1 * Math.sin(t * 0.54),
      0.38 * Math.cos(t * 0.69),
      -0.057,
    );
    sweep.position.x = 0.686 * Math.sin(t * 2.12);
    browser.position.y = 0.826 + Math.sin(t * 1.83) * 0.048;
    layers.forEach((g, i) => (g.rotation.y = t * (1.649 + 0.21 * i) + i));
    data.forEach((m, i) => {
      const u = (i / 11 + t * 0.54) % 1,
        a = t * 1.81 + i;
      m.position.set(
        Math.sin(a) * (0.56 - 0.47 * u),
        0.474 - u * 1.115,
        Math.cos(a) * (0.46 - 0.39 * u),
      );
      m.rotation.set(a, t * 2, a);
    });
    storage.forEach(
      (g, i) => (g.position.x = 0.064 * Math.sin(t * 2.45 - i * 0.8)),
    );
  };
}
function basketball(root) {
  const sphere = group(root, -0.35, 0.36, 0.23);
  const hide = enamel(0xe36b22, 16, 0x583218);
  ball(sphere, 0.604, hide);
  for (const axis of ["x", "y"])
    torus(sphere, 0.605, 0.014, ink).rotation[axis] = 1.57;
  for (const s of [-1, 1]) {
    const pts = Array.from({ length: 81 }, (_, i) => {
      const a = (i * tau) / 80;
      const polar = s * (0.665 + 0.314 * Math.cos(a * 2));
      return new T.Vector3(
        Math.cos(polar) * Math.cos(a),
        Math.cos(polar) * Math.sin(a),
        Math.sin(polar),
      ).multiplyScalar(0.605);
    });
    path(sphere, new T.CatmullRomCurve3(pts), 0.014, ink, 96);
  }
  const court = group(root, 0, -0.916);
  slab(court, 2.304, 1.466, 0.102, 0.076, carbon).rotation.x = -Math.PI * 0.5;
  for (const side of [-1, 1]) {
    slab(court, 0.015, 0.011, 1.27, 0.004, ice, side * 1.033, 0.055);
    slab(court, 2.087, 0.011, 0.016, 0.004, ice, 0, 0.055, side * 0.63);
    const arc = mesh(
      court,
      new T.TorusGeometry(0.507, 0.009, 6, 52, Math.PI),
      ice,
      1.03 * side,
      0.06,
      0,
    );
    arc.rotation.set(1.57, 0, 1.57 * side);
  }
  torus(court, 0.186, 0.009, ice, 0, 0.063).rotation.x = 1.57;
  slab(court, 0.014, 0.01, 1.274, 0.004, ice, 0, 0.059);
  const bars = [0.29, 0.62, 0.47, 0.88, 1.27, 1.74].map((h, i) => {
    const x = -0.393 + i * 0.263;
    const m = slab(
      root,
      0.17,
      1,
      0.211,
      0.027,
      i === 5 ? enamel(0xff9b36) : blue,
      x,
      0,
      -0.325,
    );
    const dot = ball(root, 0.037, i === 5 ? amber : ice, x, 0, -0.158);
    return { h, m, dot };
  });
  const plot = new T.Line(
    new T.BufferGeometry().setFromPoints(bars.map((b) => b.dot.position)),
    new T.LineBasicMaterial({ color: 0xffc065 }),
  );
  root.add(plot);
  return (t) => {
    root.rotation.set(
      0.236 + 0.056 * Math.cos(t),
      -0.41 + 0.146 * Math.cos(t * 0.79),
      -0.04,
    );
    sphere.rotation.set(0.32 + t * 0.47, t * 0.79, -0.45);
    sphere.position.y =
      -0.211 + 0.89 * (1 - Math.pow(((t * 0.67) % 1) * 2 - 1, 2));
    bars.forEach(({ m, h, dot }, i) => {
      m.scale.y = h * (0.84 + 0.142 * Math.sin(2 * t - i));
      m.position.y = m.scale.y * 0.5 - 0.861;
      dot.position.y = m.scale.y - 0.766;
      const v = dot.position;
      plot.geometry.attributes.position.setXYZ(i, v.x, v.y, v.z);
    });
    plot.geometry.attributes.position.needsUpdate = true;
  };
}
function movies(root) {
  const slate = group(root, 0, -0.08, 0.065);
  slab(slate, 1.743, 1.127, 0.181, 0.079, carbon, 0, -0.133);
  slab(slate, 1.604, 0.716, 0.055, 0.042, ink, 0, -0.247, 0.09);
  const play = mesh(
    slate,
    new T.CylinderGeometry(0.24, 0.24, 0.067, 3),
    white,
    0,
    -0.23,
    0.13,
  );
  play.rotation.set(Math.PI * 0.5, Math.PI * 0.5, 0);
  const hinge = group(slate, -0.847, 0.458);
  for (const upper of [false, true]) {
    const bar = upper ? group(hinge, 0.837, 0.097) : group(slate, 0, 0.357);
    slab(bar, 1.742, 0.188, 0.237, 0.022, ink);
    for (let i = 0; i < 5; i++)
      slab(
        bar,
        0.155,
        0.201,
        0.013,
        0.004,
        white,
        -0.679 + i * 0.338,
        0,
        0.123,
      ).rotation.z = upper ? -0.46 : 0.46;
  }
  disc(slate, 0.089, 0.069, metal, -0.786, 0.456, 0.143);
  const outline = new T.Shape();
  for (let i = 0; i <= 10; i++) {
    const a = (tau * i) / 10,
      r = i % 2 ? 0.058 : 0.118;
    if (!i) outline.moveTo(0, r);
    else outline.lineTo(Math.sin(a) * r, Math.cos(a) * r);
  }
  const star = new T.ExtrudeGeometry(outline, {
    depth: 0.039,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 3,
  });
  const stars = Array.from({ length: 5 }, (_, i) =>
    mesh(root, star, enamel(0xffb622), -0.58 + 0.29 * i, -0.988, 0.245),
  );
  const reels = [-1, 1].map((s) => {
    const g = group(root, 0.886 * s, 0.19, -0.421);
    slab(
      g,
      0.67,
      1.3,
      0.082,
      0.045,
      s > 0 ? enamel(0xbf3d4a) : enamel(0x6341b5),
    );
    for (let i = 0; i < 7; i++)
      for (const d of [-1, 1])
        slab(
          g,
          0.068,
          0.078,
          0.02,
          0.01,
          silver,
          d * 0.264,
          -0.522 + i * 0.176,
          0.043,
        );
    slab(g, 0.393, 1.12, 0.024, 0.017, ink, 0, 0, 0.043);
    return g;
  });
  return (t) => {
    root.rotation.set(
      0.158 + 0.063 * Math.sin(t),
      -0.39 + 0.25 * Math.sin(0.66 * t),
      0.1,
    );
    hinge.rotation.z =
      0.026 + 0.384 * Math.pow(0.5 + 0.5 * Math.cos(t * 2.1), 1.65);
    stars.forEach((s, i) => {
      s.rotation.y = 0.64 * Math.sin(t * 2 + i * 0.86);
      s.position.y = -0.971 + 0.04 * Math.sin(2.52 * t - i * 0.91);
    });
    reels.forEach(
      (g, i) =>
        (g.rotation.z = (1 - 2 * i) * (0.294 + 0.118 * Math.sin(1.34 * t))),
    );
  };
}
function agents(root) {
  const hub = group(root, 0, 0.67);
  slab(hub, 0.757, 0.677, 0.53, 0.134, blue);
  slab(hub, 0.596, 0.507, 0.071, 0.09, ink, 0, 0, 0.285);
  // A split git branch marks the controller.
  const logo = group(hub, 0, 0, 0.343);
  segment(logo, [-0.104, -0.129, 0], [-0.104, 0.122, 0], 0.019, ice);
  path(
    logo,
    new T.QuadraticBezierCurve3(
      new T.Vector3(-0.104, -0.067, 0),
      new T.Vector3(0.113, -0.067, 0),
      new T.Vector3(0.113, 0.097, 0),
    ),
    0.019,
    ice,
    16,
  );
  for (const [x, y] of [
    [-0.104, 0.137],
    [-0.104, -0.146],
    [0.113, 0.124],
  ])
    torus(logo, 0.041, 0.015, ice, x, y);
  const ports = [amber, purple, mint];
  const branches = ports.map((mat, i) => {
    const x = (i - 1) * 0.94,
      z = i === 1 ? 0.31 : -0.1;
    const card = windowFrame(root, 0.78, 0.701, carbon);
    card.position.set(x, -0.565, z);
    const symbol = group(card, 0, -0.032, 0.128);
    symbol.scale.setScalar(0.83);
    [code, search, check][i](symbol, mat);
    const curve = new T.CubicBezierCurve3(
      new T.Vector3((i - 1) * 0.19, 0.415, 0),
      new T.Vector3((i - 1) * 0.18, -0.016, 0),
      new T.Vector3(x, 0.23, z),
      new T.Vector3(x, -0.288, z),
    );
    path(root, curve, 0.014, mat, 28);
    const chips = [];
    for (let j = 0; j < 8; j++)
      chips.push(
        slab(
          card,
          0.048,
          0.016,
          0.011,
          0.004,
          mat,
          -0.24 + 0.068 * j,
          -0.256,
          0.1,
        ),
      );
    const signal = ball(root, 0.071, ice);
    glow(signal, 0.44, mat.color, 0.85);
    const cache = slab(root, 0.698, 0.088, 0.32, 0.039, metal, x, -1.002, z);
    return { signal, curve, card, cache, chips };
  });
  const ring = torus(root, 0.57, 0.009, metal, 0, 0.66, -0.32);
  return (t) => {
    root.rotation.set(
      0.19 + 0.134 * Math.sin(t * 0.69),
      0.36 * Math.sin(t * 0.71) + 0.107,
      -0.072,
    );
    ring.rotation.set(
      0.34 + 0.18 * Math.sin(t),
      0.27,
      Math.sin(t * 0.72) * 0.3,
      "ZXY",
    );
    hub.rotation.y = 0.18 * Math.cos(1.31 * t);
    branches.forEach(({ signal, curve, card, cache, chips }, i) => {
      const f = (t * 0.59 + i * 0.289) % 1;
      signal.position.copy(curve.getPoint(f));
      chips.forEach((c, j) => (c.visible = j < 8 * f));
      card.position.y = -0.565 + 0.082 * Math.sin(f * tau);
      card.rotation.y = (1 - i) * 0.26 + 0.09 * Math.cos(t + i);
      cache.scale.x = 0.55 + 0.45 * Math.sin(f * Math.PI);
    });
  };
}
import { particles } from "./shaders.js";

// Geometry and moving parts stay specific to each project.
const spectra = [
  [0x33bdff, 0x7052ff],
  [0x916aff, 0xff799f],
  [0x19d6bc, 0x646aff],
  [0xff7186, 0x8b6bff],
  [0xff993b, 0xff5375],
  [0xffc364, 0xcc4dff],
];
function luminousSurface(model, uniforms) {
  const finishes = new Map();
  model.traverse((part) => {
    if (!part.isMesh || part.material.map) return;
    const original = part.material;
    if (!finishes.has(original)) {
      const tone = [carbon, ink, glass].includes(original)
        ? 0.06
        : [silver, metal, blue].includes(original)
          ? 0.26
          : [white, ice].includes(original)
            ? 1
            : 0.62;
      finishes.set(
        original,
        new T.ShaderMaterial({
          uniforms: { ...uniforms, tone: { value: tone } },
          vertexShader: `varying vec3 n,pos;
       void main(){
        n=normalMatrix*normal;
        pos=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
          fragmentShader: `uniform vec3 a,b;uniform float clock,tone;
       varying vec3 n,pos;
       float hash(vec2 p){
          vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
       }
       void main(){
         vec3 N=normalize(n);
         float edge=pow(1.-abs(N.z),2.);
         float fresnel=pow(.5+.5*dot(N,normalize(vec3(-.6,.7,.2))),5.);
         float s=sin(pos.x*2.2+pos.y*3.61+N.x*1.17+.62*clock);
         vec3 tint=mix(a,b,.5+.5*s);
         float sweep=.5+.5*cos(pos.y*5.-pos.x*2.5+clock*1.37);
         vec2 grid=pos.xy*93.+pos.z*14.;
         float fleck=pow(hash(floor(grid)),22.)*exp(-dot(fract(grid)-.5,fract(grid)-.5)*9.);
         vec3 color=vec3(.008,.018,.046)+tint*(tone*(.47+.31*sweep)+.094*sweep*sweep+.77*edge+.46*fresnel);
         color+=mix(tint,vec3(1.),.37)*fleck*(.19+.57*sweep);
         color+=pow(tone,4.)*.72+vec3(.58,.72,1.)*(fresnel*.52+.23*edge);
         gl_FragColor=vec4(color,1.);
       }`,
        }),
      );
    }
    part.material = finishes.get(original);
  });
}

export function projectModels(scene, refresh) {
  const root = group(scene);
  const uniforms = {
    a: { value: new T.Color() },
    b: { value: new T.Color() },
    clock: { value: 0 },
    ratio: { value: 1 },
  };
  const haze = glow(root, 4.45, 0xffffff, 0.48, 0, 0, -1.62);
  const models = [
    assistant,
    agents,
    localSearch,
    scraper,
    basketball,
    movies,
  ].map((build) => {
    const pivot = group(root),
      object = group(pivot);
    const animate = build(object, refresh);
    luminousSurface(object, uniforms);
    return { pivot, object, animate };
  });
  particles(
    root,
    69500,
    uniforms,
    `
 uniform vec3 a,b;uniform float clock,ratio;
 void main(){
    float phase=position.x*6.283+clock*(.28+.14*position.z);
    float track=floor(position.y*6.);
    float scatter=(fract(position.y*6.)-.5)*pow(position.z,2.);
    float r=1.29+.081*track+.4*scatter+.09*sin(phase*3.+.42*track);
    float twist=.29*sin(.32*clock+track*.41)+.26;
    vec3 q=r*vec3(cos(phase),sin(phase)*sin(twist),sin(phase)*cos(twist));
    q.y+=scatter*.53;
    q.xy=mat2(.97,.24,-.24,.97)*q.xy;

    float pulse=.5+.5*cos(phase*4.+track*.68-clock*3.2);
    light=mix(a,b,.5+.5*sin(phase+clock*.25+track*.49))*(.048+.29*pulse*pulse);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    gl_PointSize=(1.52+position.z*1.68)*ratio;
 }`,
  );
  return {
    root,
    update(t, p) {
      const id = p.project;
      uniforms.clock.value = t;
      uniforms.ratio.value = p.ratio;
      uniforms.strength.value = p.strength;

      uniforms.a.value.setHex(spectra[id][0]).convertLinearToSRGB();
      uniforms.b.value.setHex(spectra[id][1]).convertLinearToSRGB();
      haze.material.color.setHex(spectra[id][1]);
      models.forEach(({ pivot, object, animate }, i) => {
        pivot.visible = i === id;
        if (!pivot.visible) return;
        animate(t);
        object.position.y = 0.054 * Math.sin(t * 1.54);
        pivot.scale.setScalar(0.83);
      });
    },
  };
}
