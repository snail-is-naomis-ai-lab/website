import * as THREE from "three";
import { coloredMesh, lerp, oval, part, path, smoothstep, surface, sweep, turn } from "./specimen-geometry.js";

const ivorySkin = new THREE.MeshStandardMaterial({ color: 0xe5dfcf, roughness: 0.65 });
const dark = new THREE.MeshStandardMaterial({ color: 0x2d2933, roughness: 0.36 });

export function makeBlueDragon(miniature = false) {
  const dragon = new THREE.Group();
  const blue = new THREE.Color(0x307aa9);
  const darkBlue = new THREE.Color(0x283a72);
  const silver = new THREE.Color(0xd4e5e9);
  const blueWhite = new THREE.Color(0x9fccdf);
  const skin = surface(miniature ? 22 : 44, miniature ? 16 : 30, true, (t, u, position, color) => {
    const angle = u * turn;
    const width = 0.176 * (1 - t) ** 0.64 * smoothstep(t, 0, 0.10) + 0.004;
    const across = Math.cos(angle);
    const top = -Math.sin(angle);
    position.set(0.125 * t ** 3 + across * width, top * width * 0.49, lerp(0.64, -1.03, t));
    const foot = smoothstep(top, -0.22, 0.54);
    const stripe = smoothstep(Math.abs(across), 0.35, 0.83);
    color.copy(silver).lerp(blueWhite, 0.79 * foot).lerp(blue, stripe * (0.40 + 0.51 * foot))
      .lerp(darkBlue, 0.56 * foot * smoothstep(Math.abs(across), 0.48, 0.87));
  });
  dragon.add(coloredMesh([skin]));

  const branches = [];
  const frontCerata = [];
  const lobes = [
    { z: 0.32, base: 0.33, reach: 0.68, count: 8, front: true },
    { z: -0.10, base: 0.265, reach: 0.54, count: 7 },
    { z: -0.51, base: 0.172, reach: 0.382, count: 5 },
  ];
  const paint = (t, angle, color) => color.copy(blueWhite)
    .lerp(blue, smoothstep(t, 0.15, 0.77)).lerp(darkBlue, 0.84 * smoothstep(t, 0.62, 0.99));
  const settings = { rows: miniature ? 10 : 19, sides: miniature ? 7 : 11, flatten: 0.83 };
  for (const side of [-1, 1]) {
    for (const { z, base, reach, count, front } of lobes) {
      const cerata = front ? frontCerata : branches;
      const stalk = path([
        [side * 0.070, 0, z + 0.003], [side * base * 0.70, 0.012, z + 0.004],
        [side * base * 0.96, 0.014, z - 0.028], [side * (base + 0.062), 0.012, z - 0.035],
      ]);
      cerata.push(sweep(stalk, (t) => 0.069 - 0.068 * smoothstep(t, 0.78, 1),
        (t, angle, color) => color.copy(blueWhite).lerp(blue, 0.24 * (1 - t)), settings));
      const fingers = miniature ? count - 2 : count;
      for (let i = 0; i < fingers; i++) {
        const fraction = i / (fingers - 1);
        const angle = lerp(-0.94, 0.76, fraction);
        const length = reach * (0.69 + 0.31 * Math.sin(Math.PI * fraction));
        const startX = base * lerp(0.90, 0.73, Math.abs(fraction - 0.47));
        const startZ = z - 0.028 + (fraction - 0.5) * 0.050;
        const x = length * Math.cos(angle);
        const zOffset = length * Math.sin(angle);
        const curve = path([
          [side * startX, 0.016, startZ],
          [side * (startX + x * 0.35), 0.035, startZ + zOffset * 0.34 - 0.038],
          [side * (startX + x * 0.76), -0.004 - fraction * 0.03, startZ + zOffset * 0.73 - 0.047],
          [side * (startX + x), 0.018 - fraction * 0.048, startZ + zOffset - 0.07],
        ]);
        cerata.push(sweep(curve, (t) => 0.042 * (1 - t) ** 0.61 + 0.003, paint, settings));
      }
    }
    const oralLobe = path([[side * 0.058, 0.018, 0.532], [side * 0.093, 0.025, 0.602], [side * 0.107, 0.022, 0.66]]);
    branches.push(sweep(oralLobe, (t) => 0.027 * (1 - t) ** 0.7 + 0.002, paint, settings));
  }
  dragon.add(
    part("front cerata", coloredMesh(frontCerata, { roughness: 0.49 })),
    part("cerata", coloredMesh(branches, { roughness: 0.49 })),
  );
  dragon.rotation.x = 0.57;
  return dragon;
}

export function makeLeafSheep(miniature = false) {
  const sheep = new THREE.Group();
  const jade = new THREE.Color(0x447c58);
  const green = new THREE.Color(0x9cbe68);
  const pale = new THREE.Color(0xe2d6b0);
  const blush = new THREE.Color(0xba8496);
  const leaves = [];
  const rows = miniature ? 4 : 6;
  const settings = { rows: miniature ? 11 : 22, sides: miniature ? 8 : 13, flatten: 0.66 };
  sheep.add(
    oval(ivorySkin, [0.026, -0.016, 0], [0.608, 0.095, 0.196]),
    oval(ivorySkin, [0.401, 0.034, 0.012], [0.218, 0.139, 0.168]),
  );

  for (let row = 0; row < rows; row++) {
    const rowFraction = row / (rows - 1);
    const x = lerp(0.237, -0.498, rowFraction);
    const leavesPerRow = row === rows - 1 || miniature ? 3 : 5;
    for (let i = 0; i < leavesPerRow; i++) {
      const spread = 2 * i / (leavesPerRow - 1) - 1;
      const height = (0.37 - 0.079 * rowFraction) * (1 - 0.25 * Math.abs(spread));
      const z = 0.108 * spread;
      const tipX = x - 0.19 - 0.029 * Math.cos(i * 2.3 + row);
      const curve = path([
        [x, 0.047, z], [x - 0.033, height * 0.59, z + spread * 0.072],
        [tipX + 0.079, height * 0.93, z + spread * 0.130],
        [tipX, height + 0.016 * Math.sin(row + i), z + spread * 0.145],
      ]);
      leaves.push(sweep(curve, (t) => 0.096 * Math.sin(Math.PI * t) ** 0.68 + 0.003,
        (t, angle, color) => {
          const vein = 0.13 * (0.5 + 0.5 * Math.cos(angle * 2)) ** 4;
          color.copy(jade).lerp(green, 0.28 + 0.50 * t + vein)
            .lerp(pale, smoothstep(t, 0.73, 0.91)).lerp(blush, 0.64 * smoothstep(t, 0.85, 0.99));
        }, settings));
    }
  }
  sheep.add(coloredMesh(leaves, { roughness: 0.46 }));

  const horn = new THREE.Color(0x3d354f);
  const feelers = [];
  for (const side of [-1, 1]) {
    const curve = path([
      [0.414, 0.111, side * 0.104], [0.454, 0.221, side * 0.156],
      [0.523, 0.329, side * 0.217], [0.576, 0.361, side * 0.274],
    ]);
    feelers.push(sweep(curve, (t) => 0.039 * (1 - t) ** 0.55 + 0.003,
      (t, angle, color) => color.copy(pale).lerp(horn, smoothstep(t, 0.24, 0.59)), settings));
    sheep.add(oval(dark, [0.527, 0.135, side * 0.041], [0.026, 0.023, 0.022]));
  }
  sheep.add(part("rhinophores", coloredMesh(feelers)));
  return sheep;
}

export function makeSeaBunny(miniature = false) {
  const bunny = new THREE.Group();
  const cream = new THREE.Color(0xeee5d4);
  const warm = new THREE.Color(0xcbbdb0);
  const umber = new THREE.Color(0x544743);
  const mantle = surface(miniature ? 22 : 37, miniature ? 21 : 34, true, (t, u, position, color) => {
    const along = Math.PI * t;
    const angle = u * turn;
    const radius = Math.max(0.001, Math.sin(along));
    position.set(0.575 * Math.cos(along), 0.133 + 0.221 * radius * Math.cos(angle),
      -0.267 * radius * Math.sin(angle));
    color.copy(warm).lerp(cream, 0.48 + 0.43 * smoothstep(position.y, 0.01, 0.31)
      + 0.06 * Math.sin(along * 21 + angle * 4));
  });
  bunny.add(oval(ivorySkin, [-0.04, -0.044, 0], [0.61, 0.077, 0.208]), coloredMesh([mantle], { roughness: 0.72 }));

  const count = miniature ? 65 : 233;
  const papillae = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshStandardMaterial({ roughness: 0.72 }), count);
  const tuft = new THREE.Object3D();
  const normal = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const fraction = (i + 0.5) / count;
    const x = lerp(-0.962, 0.962, fraction);
    const angle = (((i * 0.618034) % 1) - 0.5) * Math.PI * 1.2;
    const radius = Math.sqrt(1 - x * x);
    const y = radius * Math.cos(angle);
    const z = radius * Math.sin(angle);
    tuft.position.set(x * 0.574, 0.133 + y * 0.221, z * 0.267);
    normal.set(x / 0.575, y / 0.221, z / 0.267).normalize();
    const spot = Math.sin(x * 29 + angle * 4) + Math.sin(angle * 13 - x * 9);
    const spotted = spot > 0.84 && Math.abs(angle) > 0.17;
    const size = (miniature ? 0.0185 : 0.0125) * (0.8 + 0.20 * Math.sin(i * 15.3));
    tuft.scale.set(size, (spotted ? 1.44 : 1.73) * size, size * 0.97);
    tuft.quaternion.setFromUnitVectors(up, normal);
    tuft.updateMatrix();
    papillae.setMatrixAt(i, tuft.matrix);
    papillae.setColorAt(i, color.copy(spotted ? umber : cream)
      .lerp(warm, 0.17 + 0.14 * Math.sin(i * 52.9)));
  }
  bunny.add(papillae);

  const structures = [];
  for (const side of [-1, 1]) {
    const stalk = path([
      [0.344, 0.256, side * 0.107], [0.363, 0.348, side * 0.116],
      [0.384, 0.461, side * 0.145], [0.407, 0.543, side * 0.174],
    ]);
    structures.push(sweep(stalk, (t) => (0.033 + 0.032 * Math.sin(Math.PI * t) ** 1.5) * (1 - t) ** 0.32
      * (1 + 0.11 * Math.cos(t * 75) * smoothstep(t, 0.21, 0.33)),
    (t, angle, color) => color.copy(cream).lerp(umber, 0.96 * smoothstep(t, 0.17, 0.60)),
    { rows: miniature ? 14 : 37, sides: 12, flatten: 0.88 }));
  }
  for (let i = 0; i < 6; i++) {
    const angle = i / 6 * turn;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    const curve = path([
      [-0.328 + x * 0.070, 0.280, z * 0.075],
      [-0.328 + x * 0.12, 0.376, z * 0.108],
      [-0.328 + x * 0.157, 0.426 + 0.042 * z, z * 0.143],
    ]);
    structures.push(sweep(curve, (t) => 0.025 * (1 - t) ** 0.56 + 0.003,
      (t, phi, color) => color.copy(warm).lerp(umber, 0.74 * smoothstep(t, 0.09, 0.72))));
    for (const side of [-1, 1]) {
      const leaflet = path([
        [-0.33 + x * 0.104, 0.342, z * 0.098],
        [-0.33 + x * 0.145 - side * z * 0.047, 0.387, z * 0.135 + side * x * 0.047],
        [-0.33 + x * 0.17 - side * z * 0.058, 0.404, z * 0.163 + side * x * 0.058],
      ]);
      structures.push(sweep(leaflet, (t) => 0.017 * (1 - t) + 0.002,
        (t, phi, color) => color.copy(warm).lerp(umber, 0.84 * t), { rows: 9, sides: 7 }));
    }
  }
  bunny.add(part("rhinophores and gills", coloredMesh(structures, { roughness: 0.69 })));
  return bunny;
}

export function makeElegans(miniature = false) {
  const worm = new THREE.Group();
  const curve = path([
    [-0.90, 0.004, 0.278], [-0.695, 0.016, -0.051], [-0.465, 0.037, -0.252],
    [-0.242, 0.031, -0.216], [0, 0.005, 0.032], [0.235, 0.043, 0.264],
    [0.472, 0.061, 0.299], [0.681, 0.023, 0.143], [0.906, 0.005, -0.150],
  ]);
  const edge = new THREE.Color(0xcbb1bf);
  const flesh = new THREE.Color(0xeee3d7);
  const intestine = new THREE.Color(0xa77d91);
  const radius = (t) => (0.072 * Math.sin(Math.PI * t ** 0.73) ** 0.45 * (1 - t * 0.28)
    + 0.013 * (1 - t)) * smoothstep(t, 0, 0.025) + 0.001;
  const wall = sweep(curve, radius, (t, angle, color) => color.copy(edge)
    .lerp(flesh, 0.48 + 0.27 * Math.sin(angle) + 0.12 * Math.cos(t * 14)), {
    rows: miniature ? 36 : 79, sides: miniature ? 9 : 18,
  });
  if (!miniature) {
    const points = Array.from({ length: 24 }, (_, i) => curve.getPointAt(lerp(0.043, 0.91, i / 23)).toArray());
    const organ = sweep(path(points), (t) => radius(lerp(0.043, 0.91, t))
      * (0.28 + 0.21 * Math.exp(-((t - 0.087) ** 2) / 0.0015)
        + 0.23 * Math.exp(-((t - 0.205) ** 2) / 0.002)), (t, angle, color) => color.copy(intestine)
      .lerp(edge, 0.10 + 0.31 * Math.sin(Math.PI * t)), { rows: 58, sides: 12 });
    worm.add(coloredMesh([organ], { roughness: 0.74 }));
  }
  worm.add(part("body wall", coloredMesh([wall], miniature ? { roughness: 0.63 } : {
    transparent: true, opacity: 0.68, depthWrite: false, roughness: 0.52,
  })));
  worm.rotation.x = 0.48;
  return worm;
}
