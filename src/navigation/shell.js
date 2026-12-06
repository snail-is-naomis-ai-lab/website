import * as THREE from "three";
import { coloredMesh, path, smoothstep, surface, sweep, turn } from "../specimens/specimen-geometry.js";

function shellPoint(t, u, point) {
  const theta = (t - 1) * turn * 2.35 - 0.79;
  const section = u * turn;
  const spiral = 0.022 + 0.507 * t ** 2.38;
  const whorl = 0.021 + 0.361 * t ** 2.08;
  const rib = 1 + 0.010 * Math.sin(t * 151 + 2 * Math.sin(section));
  const radius = spiral + Math.cos(section) * whorl * rib;
  point.set(-0.235 + Math.cos(theta) * radius, 0.266 + Math.sin(theta) * radius,
    0.016 + 0.230 * (1 - t) ** 1.3 - Math.sin(section) * whorl * 0.91 * rib);
  return theta;
}

export function makeGardenSnailShell() {
  const chestnut = new THREE.Color(0x734533);
  const ochre = new THREE.Color(0xb88756);
  const straw = new THREE.Color(0xdfba82);
  const lip = new THREE.Color(0xe3c8a4);
  const shadow = new THREE.Color(0x59473b);
  const shell = surface(162, 40, true, (t, u, point, color) => {
    const theta = shellPoint(t, u, point);
    const flank = Math.cos(u * turn);
    const band = Math.sin(flank * 11.2 + 0.40 * Math.sin(theta * 2.8));
    const fleck = Math.sin(theta * 15.4 + flank * 5.7) * Math.cos(theta * 8.6 - flank * 7.7);
    const dark = smoothstep(band, -0.1, 0.78) * (0.85 - 0.28 * smoothstep(fleck, 0.22, 0.8));
    color.copy(ochre).lerp(chestnut, dark * 0.68)
      .lerp(straw, 0.16 + 0.29 * smoothstep(fleck, 0.42, 0.86))
      .lerp(lip, 0.48 * smoothstep(t, 0.981, 1));
  });

  const rimPoints = [];
  const point = new THREE.Vector3();
  for (let i = 0; i <= 44; i++) {
    shellPoint(1, i / 44, point);
    rimPoints.push(point.toArray());
  }
  const aperture = new THREE.Vector3(-0.235 + Math.cos(-0.79) * 0.529,
    0.266 + Math.sin(-0.79) * 0.529, 0.016);
  const interior = surface(12, 44, true, (t, u, position, color) => {
    shellPoint(1, u, position);
    position.lerp(aperture, 1 - t);
    position.x -= (1 - t) * 0.13;
    position.y -= (1 - t) * 0.12;
    color.copy(shadow).lerp(lip, 0.91 * t ** 5);
  });
  const rim = sweep(path(rimPoints), (t) => 0.018 + 0.005 * Math.sin(t * Math.PI),
    (t, angle, color) => color.copy(lip).lerp(ochre, 0.14 + 0.12 * Math.cos(angle)),
    { rows: 65, sides: 11 });
  const group = new THREE.Group();
  group.add(
    coloredMesh([shell, rim], { roughness: 0.39 }),
    coloredMesh([interior], { roughness: 0.62, side: THREE.DoubleSide }),
  );
  return group;
}
