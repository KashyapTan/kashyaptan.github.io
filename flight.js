export const clamp = (x) => Math.max(0, Math.min(1, x));
export const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export const mix = (a, b, t) => a + (b - a) * t;
const circle = Math.PI * 2;
// The renderer, hit targets and flight path share local coordinates.
// Job sites are apices of field loops, project sites are knots on the butterfly wings,
// and the last five landmarks move with the outer folds of the remnant.
const sites = [
  [],
  [
    [0.56, 0.86, 0.11],
    [1.03, 0.12, 0.38],
    [0.52, -0.78, 0.14],
    [-0.72, -0.52, 0.29],
    [-0.92, 0.46, 0.14],
  ],
  [
    [-1.33, 0.39, 0.11],
    [-1.1, -0.65, -0.1],
    [-0.52, 0.19, 0.08],
    [0.52, -0.19, 0.11],
    [1.1, 0.65, -0.12],
    [1.33, -0.39, 0.06],
  ],
  [
    [0.67, 0.67, 0.35],
    [0.94, -0.18, 0.44],
    [0.13, -0.96, 0.21],
    [-0.78, -0.51, 0.14],
    [-0.69, 0.51, 0.32],
  ],
  [],
];
export function measureStage(i, w, h) {
  const compact = w <= 760 && h >= w;
  const cy = h * (i === 0 ? 0.565 : i === 4 ? 0.48 : 0.5);
  const short = h < 530 && w > h;
  const radius = Math.min(
    w * [0.154, 0.253, compact ? 0.28 : 0.246, 0.242, 0.294][i],
    h * [0.188, 0.319, compact ? 0.225 : short ? 0.315 : 0.362, 0.305, 0.34][i],
  );
  const rx = Math.min(w * 0.373, h * 0.6),
    ry = h * 0.209,
    tilt = 0.132;
  const anchors = sites[i].map(() => ({ x: 0, y: 0, z: 0 }));
  const points = sites[i].map(() => ({ x: 0, y: 0, z: 0 }));
  const orientation = { pitch: 0, yaw: 0, portrait: compact && i === 2 };
  function update(t, view, mouse) {
    const yaw = 0.33 * Math.sin(view.roll) + mouse.x * 0.18;
    const pitch = 0.24 * Math.sin(view.pitch) + mouse.y * 0.17;
    orientation.yaw = yaw;
    orientation.pitch = pitch;
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      a = Math.cos(pitch),
      b = Math.sin(pitch);
    sites[i].forEach(([x, y, z], j) => {
      const phi = t * 0.29 + j * 2.31;
      if (orientation.portrait) [x, y, z] = [-y, -x, -z];
      x += 0.06 * Math.cos(phi);
      y += 0.065 * Math.sin(phi * 1.4);
      z += 0.17 * Math.sin(phi * 0.83);
      const point = points[j],
        q = anchors[j];
      point.x = x * c + z * s;
      point.y = a * y - b * (z * c - x * s);
      point.z = b * y + a * (z * c - x * s);
      // Keep each label and its star together when the object turns on a phone.
      if (compact) {
        const clearance =
          i === 2 ? (j === 5 ? 102 : 83) : i === 3 ? (j === 4 ? 102 : 86) : 74;
        const limit = (w / 2 - clearance) / radius;
        point.x = Math.max(-limit, Math.min(limit, point.x));
      }
      q.x = w / 2 + radius * point.x;
      q.y = cy - radius * point.y;
      q.z = point.z;
    });
  }
  function sample(f, t) {
    if (i === 4) return { x: w / 2, y: cy, length: 0, angle: 0 };
    if (!i) {
      const turn = circle * (0.127 - f + 0.027 * Math.sin(t * 0.59));
      const x = rx * Math.cos(turn),
        y = ry * Math.sin(turn) - tilt * x;
      const dx = rx * Math.sin(turn),
        dy = -ry * Math.cos(turn) - tilt * dx;
      return {
        x: w / 2 + x,
        y: cy + y,
        angle: Math.atan2(dx, -dy),
        length: radius * (0.735 + 0.14 * Math.sin(turn)),
      };
    }
    const phase = f * (anchors.length - 1),
      k = Math.min(anchors.length - 2, Math.floor(phase)),
      u = phase - k;
    const A = anchors[k],
      B = anchors[k + 1],
      v = ease(u);
    const length =
      Math.min(w * 0.104, h * 0.1) * (0.91 + Math.sin(u * Math.PI) * 0.19);
    const dx = B.x - A.x,
      dy = B.y - A.y;
    const bend =
      (i === 2 ? (k % 2 ? -1 : 1) : 1) * Math.sin(Math.PI * u) ** 2 * 0.28;
    const x = mix(A.x, B.x, v) - dy * bend,
      y = mix(A.y, B.y, v) + dx * bend;
    const angleAt = (j) => {
      const q = anchors[j];
      if (orientation.portrait) return Math.atan2((w / 2 - q.x) / radius, -1);
      if (i === 2) return Math.atan2(1, ((q.y - cy) / radius) * 0.83);
      return Math.atan2(cy - q.y, w / 2 - q.x);
    };
    const first = angleAt(k),
      diff = angleAt(k + 1) - first;
    const angle = first + v * Math.atan2(Math.sin(diff), Math.cos(diff));
    const gap = 0.58 * length + 9 + 2.7 * Math.sin(t * 1.4);
    return {
      x: x - Math.sin(angle) * gap,
      y: y + Math.cos(angle) * gap,
      length,
      angle,
    };
  }
  return {
    cy,
    radius,
    rx,
    ry,
    tilt,
    orientation,
    points,
    anchors,
    update,
    sample,
  };
}
export function path(layout, leg, u, progress, t, w, h) {
  const a = layout[leg].sample(progress, t);
  if (!u) return a;
  const b = layout[leg + 1].sample(0, t);
  const k = ease(u),
    arc = Math.sin(Math.PI * u) ** 2;
  const v = (x, y) => mix(x, y, k);
  const point = {
    x: v(a.x, b.x),
    y: v(a.y, b.y),
    length: v(a.length, b.length),
    z: 1,
  };
  const turn = (from, to, s) =>
    from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * s;
  point.angle = turn(a.angle, b.angle, k);
  if (leg === 0) {
    const phase = u * circle * 1.32;
    point.x = mix(
      point.x,
      w / 2 + Math.min(w, h) * 0.118 * Math.cos(phase),
      arc,
    );
    point.y = mix(point.y, h * 0.53 + h * 0.112 * Math.sin(phase), arc);
    point.angle -= circle * k;
    point.length *= 1 - 0.57 * arc;
  } else if (leg === 1) {
    point.x = mix(
      point.x,
      w / 2 + Math.min(w * 0.23, h * 0.29) * (u - 0.5) * 2,
      arc,
    );
    point.y = mix(point.y, h * (0.5 + 0.32 * Math.cos(Math.PI * u)), arc);
    point.angle = turn(point.angle, 0.46, arc);
    point.length *= 1 + 0.55 * arc;
  } else if (leg === 2) {
    point.x = mix(
      point.x,
      w / 2 + Math.sin(circle * u) * Math.min(w * 0.25, h * 0.34),
      arc,
    );
    point.y = mix(point.y, h * 0.58 + Math.cos(circle * u) * h * 0.14, arc);
    point.angle += circle * k;
    point.length *= 1 - 0.24 * arc;
  } else {
    // Spiral into the luminous core. The vehicle vanishes before
    // the contact controls finish fading in, leaving the galaxy clear.
    const spiral = 1 - ease((u - 0.37) / 0.6);
    const turn = 5.63 * u + 0.49;
    point.x = mix(
      a.x,
      b.x + Math.min(0.36 * w, h * 0.43) * Math.cos(turn) * spiral,
      ease(u / 0.53),
    );
    point.y = mix(
      a.y,
      b.y + 0.24 * h * Math.sin(turn) * spiral,
      ease(u / 0.53),
    );
    point.angle =
      turn +
      Math.PI * 0.91 +
      (1 - ease(u / 0.36)) * (a.angle - 0.49 - Math.PI * 0.91);
    point.length = a.length * (1 + 0.86 * arc) * spiral;
  }
  return point;
}
