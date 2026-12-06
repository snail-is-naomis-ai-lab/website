import * as THREE from "three";
import { addDarkEye, coloredMesh, lerp, oval, part, path, smoothstep, surface, sweep, turn } from "./specimen-geometry.js";

// A textile cone's low stepped spire and long aperture are part of the shell mesh.
export function makeConeSnail(miniature = false) {
  const snail = new THREE.Group();
  const cream = new THREE.Color(0xe9d6b0);
  const ochre = new THREE.Color(0xb96e40);
  const brown = new THREE.Color(0x8b4e36);
  const shellPosition = (t, u, point) => {
    const slope = smoothstep(t, 0.24, 0.42);
    const gap = lerp(0.002, 0.44, slope) * (1 - 0.32 * smoothstep(t, 0.88, 1));
    const angle = 2.23 + gap / 2 + u * (turn - gap);
    const spire = t / 0.252;
    const taper = Math.max(0, (t - 0.252) / 0.748);
    const r = t < 0.252
      ? 0.007 + spire * 0.358 + 0.023 * Math.sin(spire * 5 * turn) * Math.sin(spire * Math.PI)
      : lerp(0.365, 0.085, taper ** 0.95);
    const ridges = 1 + 0.012 * Math.sin(56 * t + 0.47 * Math.sin(angle * 3));
    point.set(lerp(-0.80, 0.73, t), 0.227 - t * 0.058 + Math.cos(angle) * r * 0.90 * ridges,
      Math.sin(angle) * r * ridges);
    return angle;
  };
  const shell = surface(miniature ? 38 : 88, miniature ? 30 : 68, false, (t, u, position, color) => {
    const angle = shellPosition(t, u, position);
    const along = t * 10.8 + 0.16 * Math.sin(angle * 6 + t * 13);
    const across = angle / turn * 11 + t * 3.74 + 0.15 * Math.sin(angle * 5 - t * 22);
    const reflection = 0.5 + 0.5 * Math.sin(angle * 3 + t * 29);
    const fold = (Math.floor(along) % 2 === 0 ? across + along : across - along);
    const border = Math.min(
      Math.abs(along - Math.round(along)),
      Math.abs(across - Math.round(across)),
      Math.abs(fold - Math.round(fold)),
    );
    color.copy(ochre).lerp(brown, 0.25 * reflection)
      .lerp(cream, smoothstep(border, 0.031, 0.16) * 0.91)
      .lerp(cream, 0.33 * smoothstep(t, 0, 0.28) * (1 - smoothstep(t, 0.28, 0.51)));
  });
  snail.add(coloredMesh([shell], { roughness: 0.33, side: THREE.DoubleSide }));

  const foot = new THREE.MeshStandardMaterial({ color: 0xb7a18b, roughness: 0.61 });
  const sideOfFoot = new THREE.MeshStandardMaterial({ color: 0xa28270, roughness: 0.60 });
  snail.add(
    part("foot", oval(foot, [0.106, -0.126, 0.13], [0.63, 0.105, 0.265])),
    oval(sideOfFoot, [0.35, -0.035, 0.17], [0.384, 0.10, 0.162]),
    oval(foot, [0.62, -0.064, 0.20], [0.21, 0.096, 0.157]),
  );
  const rim = [];
  for (const side of [0, 1]) {
    const points = [];
    const edge = new THREE.Vector3();
    for (let i = 0; i < 26; i++) {
      shellPosition(lerp(0.28, 1, i / 25), side, edge);
      points.push(edge.toArray());
    }
    rim.push(sweep(path(points), (t) => 0.011 * Math.sin(Math.PI * t) ** 0.36 + 0.003,
      (t, angle, color) => color.copy(cream).lerp(ochre, 0.23 + 0.17 * Math.cos(angle))));
  }
  snail.add(coloredMesh(rim, { roughness: 0.37 }));

  const shade = new THREE.Color(0x84685c);
  const lip = new THREE.Color(0xd2bba1);
  const siphon = path([[0.607, 0.001, 0.206], [0.725, 0.083, 0.251], [0.811, 0.16, 0.275], [0.889, 0.211, 0.275]]);
  const projections = [
    sweep(siphon, (t) => lerp(0.042, 0.027, t) + 0.005 * Math.sin(t * 29),
      (t, angle, color) => color.copy(shade).lerp(lip, 0.48 + 0.21 * Math.cos(angle))),
  ];
  for (const side of [-1, 1]) {
    const stalk = path([[0.629, -0.012, 0.196 + side * 0.06], [0.782, -0.008, 0.207 + side * 0.092],
      [0.865, 0.015, 0.215 + side * 0.117]]);
    projections.push(sweep(stalk, (t) => 0.019 * (1 - t) ** 0.6 + 0.002,
      (t, angle, color) => color.copy(lip).lerp(shade, 0.29 + 0.57 * smoothstep(t, 0.62, 0.99))));
  }
  snail.add(part("siphon and feelers", coloredMesh(projections)));
  return snail;
}

export function makeChamberedNautilus(miniature = false) {
  const nautilus = new THREE.Group();
  const chalk = new THREE.Color(0xece0c4);
  const shellShade = new THREE.Color(0xcbb09a);
  const amber = new THREE.Color(0xb46644);
  const copper = new THREE.Color(0xa05336);
  const shellPosition = (t, u, point) => {
    const theta = (t - 1) * turn * 1.66 - 0.94;
    const angle = u * turn;
    const ridge = 1 + 0.009 * Math.sin(t * 169 + 2 * Math.cos(angle));
    const spiral = 0.024 + 0.598 * t ** 1.53;
    const whorl = 0.073 + 0.338 * t ** 1.58;
    const r = spiral + Math.cos(angle) * whorl * ridge;
    point.set(Math.cos(theta) * r, Math.sin(theta) * r, -Math.sin(angle) * (0.039 + 0.313 * t ** 1.61) * ridge);
    return theta;
  };
  const shell = surface(miniature ? 75 : 144, miniature ? 21 : 40, true, (t, u, position, color) => {
    const theta = shellPosition(t, u, position);
    const angle = u * turn;
    const flank = Math.cos(angle);
    const flame = Math.sin(theta * 9.6 + 2.4 * flank + 0.23 * Math.sin(angle * 9 + theta * 8));
    const strength = smoothstep(flank, -0.66, 0.65) * (1 - 0.68 * smoothstep(t, 0.948, 1));
    color.copy(chalk).lerp(shellShade, 0.30 * smoothstep(-flank, 0.1, 1))
      .lerp(amber, 0.85 * smoothstep(flame, 0.04, 0.65) * strength)
      .lerp(copper, 0.17 * smoothstep(flame, 0.52, 0.92) * strength);
  });
  const shellCenter = new THREE.MeshStandardMaterial({ color: chalk, roughness: 0.38 });
  nautilus.add(coloredMesh([shell], { roughness: 0.36 }),
    oval(shellCenter, [0.005, 0.005, 0], [0.192, 0.181, 0.122]));

  const rimPoints = [];
  const point = new THREE.Vector3();
  for (let column = 0; column <= 36; column++) {
    shellPosition(1, column / 36, point);
    rimPoints.push(point.toArray());
  }
  nautilus.add(coloredMesh([sweep(path(rimPoints), () => 0.018,
    (t, angle, color) => color.copy(chalk).lerp(shellShade, 0.19), { rows: 50, sides: 8 })], { roughness: 0.29 }));

  const skin = new THREE.MeshStandardMaterial({ color: 0xab8b76, roughness: 0.58 });
  const hood = new THREE.MeshStandardMaterial({ color: 0x877168, roughness: 0.55 });
  const rim = new THREE.MeshStandardMaterial({ color: 0xb5a18c, roughness: 0.54 });
  const hoodMesh = oval(hood, [0.450, -0.328, 0], [0.292, 0.117, 0.255]);
  hoodMesh.rotation.z = -0.31;
  nautilus.add(
    oval(hood, [0.354, -0.510, 0], [0.217, 0.226, 0.292]),
    oval(skin, [0.503, -0.494, 0], [0.254, 0.214, 0.285]),
    hoodMesh,
  );
  for (const side of [-1, 1]) {
    addDarkEye(nautilus, [0.564, -0.444, side * 0.277], [0.62, 0.02, side * 0.79], 0.051, rim);
  }

  const arms = [];
  const umber = new THREE.Color(0xa07660);
  const sand = new THREE.Color(0xd6b597);
  const count = miniature ? 14 : 28;
  for (let i = 0; i < count; i++) {
    const angle = i / count * turn;
    const reach = 0.24 + 0.15 * Math.sin(angle * 1.5 + 0.83) ** 2 + 0.07 * Math.sin(i * 13.4);
    const y = 0.130 * Math.cos(angle);
    const z = 0.191 * Math.sin(angle);
    const curve = path([
      [0.658, -0.494 + y * 0.78, z * 0.76],
      [0.76, -0.497 + y, z],
      [0.73 + reach * 0.64, -0.49 + y * 1.59 - 0.039 + 0.039 * Math.sin(i * 2.37), z * 1.36 + 0.03],
      [0.73 + reach, -0.49 + y * 1.80 - 0.064 + 0.10 * Math.sin(i * 2.37), z * 1.78 + 0.057 + 0.07 * Math.cos(i * 3.1)],
    ]);
    arms.push(sweep(curve, (t) => (miniature ? 0.025 : 0.019) * (1 - t) ** 0.78 + 0.0025,
      (t, phi, color) => color.copy(umber).lerp(sand, 0.35 + 0.52 * t + 0.10 * Math.sin(t * 49)),
      { rows: miniature ? 10 : 18, sides: miniature ? 7 : 9 }));
  }
  nautilus.add(part("tentacles", coloredMesh(arms)));
  nautilus.rotation.z = 0.095;
  return nautilus;
}
