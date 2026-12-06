import * as THREE from "three";
import { addDarkEye, coloredMesh, lerp, oval, part, path, smoothstep, surface, sweep, turn } from "./specimen-geometry.js";

const twoSided = { side: THREE.DoubleSide };

function fin(side, origin, span, lift, bend, rootColor, tipColor, miniature) {
  return surface(miniature ? 13 : 24, 7, false, (t, u, position, color) => {
    const width = Math.sin(Math.PI * t) ** 0.82;
    position.set(
      side * (origin(t) + u * (0.002 + span * width)),
      lift(t) + u * bend * width,
      -0.038 + 0.092 * width * Math.sin(Math.PI * u) - 0.062 * u * width,
    );
    color.copy(rootColor).lerp(tipColor, u ** 0.68 * (0.71 + 0.23 * width));
  });
}

// The lantern squid uses the firefly squid as its visual reference.
export function makeLanternSquid(miniature = false) {
  const squid = new THREE.Group();
  const plum = new THREE.Color(0x754867);
  const lilac = new THREE.Color(0xc294ae);
  const rose = new THREE.Color(0xdba89c);
  const mantle = path([[0, -0.22, 0], [0.015, 0.16, 0], [-0.015, 0.55, -0.016], [-0.067, 0.88, -0.045]]);
  const mantleRadius = (t) => (0.17 + 0.20 * Math.sin(Math.PI * t)) * (1 - t) ** 0.56;
  const paintMantle = (t, angle, color, position) => {
    const dapples = 0.09 * Math.sin(t * 43 + Math.sin(angle * 6) * 2.2);
    color.copy(plum).lerp(lilac, 0.33 + 0.42 * smoothstep(position.z, -0.16, 0.18) + dapples);
  };
  squid.add(part("mantle", coloredMesh([sweep(mantle, mantleRadius, paintMantle, {
    rows: miniature ? 20 : 46, sides: miniature ? 16 : 32,
  })])));

  const fins = [-1, 1].map((side) => fin(
    side, (t) => 0.178 * (1 - t) - side * 0.058 * t, (side < 0 ? 0.379 : 0.40),
    (t) => lerp(0.30, 0.872, t), -0.095, plum, lilac, miniature,
  ));
  squid.add(part("fins", coloredMesh(fins, twoSided)));

  const head = new THREE.MeshStandardMaterial({ color: 0x96627b, roughness: 0.46 });
  const eyeRim = new THREE.MeshStandardMaterial({ color: 0x9c778b, roughness: 0.44 });
  squid.add(oval(head, [0, -0.275, 0.015], [0.196, 0.157, 0.167]));
  for (const side of [-1, 1]) {
    addDarkEye(squid, [side * 0.145, -0.291, 0.106], [side * 0.74, -0.05, 0.67], 0.079, eyeRim);
  }

  const arms = [];
  const paintArm = (t, angle, color) => color.copy(plum).lerp(rose, 0.49 + t * 0.33 + 0.12 * Math.cos(angle));
  const armSettings = { rows: miniature ? 12 : 24, sides: miniature ? 7 : 11 };
  for (let index = 0; index < 8; index++) {
    const angle = index / 8 * turn;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    const length = 0.27 + 0.12 * (0.5 + 0.5 * Math.sin(index * 4.1));
    const arm = path([
      [0.095 * x, -0.36, 0.105 * z + 0.03],
      [0.16 * x, -0.44, 0.13 * z + 0.06],
      [0.27 * x - 0.034, -0.37 - length * 0.73, 0.225 * z + 0.072],
      [0.25 * x - 0.071, -0.365 - length, 0.23 * z + 0.14],
      [0.21 * x - 0.042, -0.335 - length, 0.195 * z + 0.177],
    ]);
    arms.push(sweep(arm, (t) => 0.042 * (1 - t) ** 0.8 + 0.004, paintArm, armSettings));
  }

  const clubs = [];
  for (const side of [-1, 1]) {
    const reach = side < 0 ? -0.97 : -1.06;
    const tentacle = path([
      [side * 0.073, -0.375, 0.088],
      [side * 0.171, -0.57, 0.134],
      [side * 0.265, reach + 0.24, 0.185],
      [side * 0.236 - 0.055, reach + 0.05, 0.257],
      [side * 0.182 - 0.081, reach, 0.293],
    ]);
    arms.push(sweep(tentacle, (t) => 0.019 * (1 - t) + 0.004
      + 0.022 * Math.exp(-((t - 0.87) ** 2) / 0.009), paintArm, armSettings));
    clubs.push(tentacle);
  }
  squid.add(part("arms", coloredMesh(arms)));

  const rows = miniature ? 5 : 9;
  const columns = miniature ? 3 : 5;
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({
    color: 0x91d8f0, emissive: 0x55aee1, emissiveIntensity: 0.72, roughness: 0.44,
  }), rows * columns + 6);
  const light = new THREE.Object3D();
  let lamp = 0;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const t = 0.084 + row / rows * 0.82 + 0.021 * Math.sin(column * 4);
      const angle = (column / (columns - 1) - 0.5) * 1.54 + 0.08 * Math.sin(row * 4);
      const r = mantleRadius(t);
      mantle.getPointAt(t, light.position);
      light.position.x += Math.sin(angle) * r * 0.996;
      light.position.z += Math.cos(angle) * r * 0.996;
      light.scale.setScalar((miniature ? 0.018 : 0.012) + 0.003 * Math.sin(row * 3 + column));
      light.updateMatrix();
      lamps.setMatrixAt(lamp++, light.matrix);
    }
  }
  for (const club of clubs) {
    for (let i = 0; i < 3; i++) {
      club.getPointAt(0.80 + 0.05 * i, light.position);
      light.position.z += 0.019;
      light.scale.setScalar(miniature ? 0.024 : 0.016);
      light.updateMatrix();
      lamps.setMatrixAt(lamp++, light.matrix);
    }
  }
  squid.add(part("photophores", lamps));
  squid.rotation.z = -0.29;
  return squid;
}

// The rounded bell is webbed between eight arms, with fins above the eyes.
export function makeDumboOctopus(miniature = false) {
  const octopus = new THREE.Group();
  const shadow = new THREE.Color(0xa86270);
  const mantleColor = new THREE.Color(0xe7a89a);
  const finEdge = new THREE.Color(0xe6b2a6);
  const paint = (t, angle, color) => color.copy(shadow)
    .lerp(mantleColor, 0.46 + t * 0.45 + 0.075 * Math.cos(angle * 3 + t * 16));
  const body = path([[0, -0.018, 0.018], [-0.01, 0.22, -0.017], [-0.046, 0.52, -0.04], [-0.084, 0.755, -0.028]]);
  octopus.add(coloredMesh([sweep(body, (t) => Math.sin(Math.PI * t) ** 0.61 * (0.40 - 0.095 * t), paint, {
    rows: miniature ? 22 : 38, sides: miniature ? 20 : 30,
  })]));

  const fins = [-1, 1].map((side) => fin(
    side, (t) => 0.283 - 0.067 * t, side < 0 ? 0.328 : 0.383,
    (t) => 0.276 + 0.302 * t, side < 0 ? 0.157 : 0.209, mantleColor, finEdge, miniature,
  ));
  octopus.add(part("fins", coloredMesh(fins, twoSided)));

  const bellRadius = (angle) => 0.565 + 0.103 * (0.5 + 0.5 * Math.cos(8 * angle)) ** 1.7
    + 0.045 * Math.sin(angle - 0.4);
  const bellHeight = (t, angle) => 0.13 - 0.46 * t + t * 0.064 * Math.sin(angle * 2 + 0.9);
  const web = surface(miniature ? 10 : 16, miniature ? 48 : 88, true, (t, u, position, color) => {
    const angle = u * turn;
    const radius = lerp(0.09, bellRadius(angle), t);
    position.set(Math.cos(angle) * radius, bellHeight(t, angle), Math.sin(angle) * radius);
    color.copy(mantleColor).lerp(shadow, 0.13 + 0.29 * t + 0.045 * Math.cos(angle * 4));
  });
  octopus.add(part("web", coloredMesh([web], twoSided)));

  const arms = [];
  const armPaths = [];
  for (let arm = 0; arm < 8; arm++) {
    const angle = arm / 8 * turn;
    const radius = bellRadius(angle);
    const curl = angle + 0.16 + 0.18 * Math.cos(arm * 3);
    const curve = path([
      [0.139 * Math.cos(angle), 0.112, 0.139 * Math.sin(angle)],
      [(radius - 0.20) * Math.cos(angle), bellHeight(0.65, angle), (radius - 0.20) * Math.sin(angle)],
      [radius * Math.cos(angle), bellHeight(1, angle), radius * Math.sin(angle)],
      [(radius + 0.15) * Math.cos(curl), -0.35 + 0.04 * Math.sin(arm * 2), (radius + 0.15) * Math.sin(curl)],
      [(radius + 0.111) * Math.cos(curl + 0.17), -0.32 + 0.08 * Math.sin(arm * 2), (radius + 0.111) * Math.sin(curl + 0.17)],
    ]);
    armPaths.push(curve);
    arms.push(sweep(curve, (t) => 0.085 * (1 - t) ** 0.86 + 0.005, paint, {
      rows: miniature ? 12 : 23, sides: miniature ? 8 : 12,
    }));
  }
  octopus.add(part("arms", coloredMesh(arms)));

  const rim = new THREE.MeshStandardMaterial({ color: 0xb07973, roughness: 0.59 });
  for (const side of [-1, 1]) {
    addDarkEye(octopus, [side * 0.207, 0.206, 0.229], [side * 0.49, -0.05, 0.87], 0.065, rim);
  }

  const cupsPerArm = miniature ? 3 : 7;
  const cups = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 6),
    new THREE.MeshStandardMaterial({ color: 0xe9baa7, roughness: 0.65 }), 8 * cupsPerArm);
  const cup = new THREE.Object3D();
  let index = 0;
  for (const curve of armPaths) {
    for (let number = 0; number < cupsPerArm; number++) {
      const t = 0.44 + number / cupsPerArm * 0.47;
      const radius = 0.085 * (1 - t) ** 0.86 + 0.005;
      curve.getPointAt(t, cup.position);
      cup.position.y -= radius * 0.80;
      cup.scale.set(radius * 0.42, radius * 0.30, radius * 0.46);
      cup.updateMatrix();
      cups.setMatrixAt(index++, cup.matrix);
    }
  }
  octopus.add(part("suckers", cups));
  octopus.rotation.z = -0.12;
  return octopus;
}
