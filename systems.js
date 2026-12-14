import { magnetar, galaxy, remnant } from "./shaders.js";
import { group, glow } from "./studio.js";
import { butterfly, landmarks } from "./spectra.js";

export function system(scene, id) {
  const root = group(scene),
    body = group(root),
    dust = group(body);

  const features = id < 4 ? landmarks(root, id) : null;
  let update = () => {};
  if (id === 1) {
    const field = magnetar(dust);
    glow(body, 2.32, 0x372cff, 0.27);
    glow(body, 0.97, 0x246aff, 0.46);
    const shaft = glow(body, 1.54, 0x72d9ff, 0.32, 0, 0, 0.26);
    shaft.scale.y = 0.018;
    shaft.material.rotation = 0.12;
    update = (t, p) => {
      field(t, p);
      shaft.scale.x = 1.38 + 0.17 * Math.sin(t * 3.3);
    };
  } else if (id === 2) {
    update = butterfly(body);
  } else if (id === 3) {
    update = remnant(dust).update;
    glow(body, 0.18, 0xfff6df, 1);
  } else if (id === 4) {
    update = galaxy(dust);
    glow(body, 0.89, 0xffbc7d, 0.51);
  }
  return {
    root,
    update(t, p) {
      if (!p.expanded) {
        body.rotation.copy(root.rotation);
        root.rotation.set(0, 0, 0);
      } else body.rotation.set(0, 0, 0);
      if (id === 4 && !p.detail) body.rotation.set(0, 0, 0);
      if (id === 2) body.rotation.set(0, 0, 0);
      update(t, p);
      features?.(t, p);
    },
  };
}
