import * as THREE from "three";
import { coloredMesh, lerp, oval, path, smoothstep, surface, sweep, turn } from "./specimen-geometry.js";

function shellPoint(t, u, position) {
  const angle = u * turn;
  const taper = 0.006 + 0.353 * t ** 1.04 + 0.127 * Math.sin(Math.PI * t) ** 1.8;
  const grooves = 1 + 0.105 * (1 - smoothstep(t, 0.73, 0.98))
    * Math.cos(turn * 4.7 * t + 0.52 * Math.cos(angle));
  const radius = taper * grooves * (1 + 0.012 * Math.cos(angle * 28 + t * 14));
  position.set(
    -0.36 * (1 - t) ** 1.6 + 0.06 * Math.sin(t * Math.PI) + radius * Math.cos(angle),
    0.314 + 0.55 * (1 - t) ** 1.4 + 0.082 * Math.sin(t * Math.PI) + 0.85 * radius * Math.sin(angle),
    lerp(-0.69, 0.24, t) + 0.055 * t ** 3 * Math.sin(angle),
  );
}

function makeShell() {
  const shell = new THREE.Group();
  shell.name = "Hermit crab shell";
  const clay = new THREE.Color(0x976f67);
  const stripe = new THREE.Color(0x5b4c50);
  const pearl = new THREE.Color(0xe4caa7);
  const recess = new THREE.Color(0x392e2c);
  const outer = surface(88, 48, true, (t, u, position, color) => {
    shellPoint(t, u, position);
    const angle = u * turn;
    const bands = Math.sin(45 * t + 1.1 * Math.cos(angle * 2 - 2.8 * t));
    const grain = Math.sin(angle * 18 + t * 107) * Math.cos(t * 66 - angle * 9);
    color.copy(clay).lerp(pearl, 0.40 + 0.15 * Math.sin(angle) + 0.10 * grain)
      .lerp(stripe, 0.48 * smoothstep(bands, 0.1, 0.89))
      .lerp(pearl, 0.63 * smoothstep(t, 0.969, 1));
  });

  const rear = new THREE.Vector3(0, 0.306, -0.11);
  const inside = surface(14, 48, true, (t, u, position, color) => {
    shellPoint(1, u, position);
    position.lerp(rear, 1 - t);
    color.copy(recess).lerp(pearl, 0.84 * t ** 8);
  });
  const point = new THREE.Vector3();
  const rimPoints = Array.from({ length: 49 }, (_, index) => {
    shellPoint(1, index / 48, point);
    return point.toArray();
  });
  const rim = sweep(path(rimPoints), () => 0.021, (t, angle, color) => color.copy(pearl).lerp(clay, 0.16),
    { rows: 56, sides: 10 });
  shell.add(coloredMesh([outer, rim], { roughness: 0.51 }),
    coloredMesh([inside], { roughness: 0.66, side: THREE.DoubleSide }));
  return shell;
}

function makeClaw(side, material, paint) {
  const arm = new THREE.Group();
  arm.position.set(side * 0.191, -0.034, 0.079);
  const segment = sweep(path([[0, 0, 0], [side * 0.104, -0.023, 0.102], [side * 0.104, 0.006, 0.212]]),
    (t) => lerp(0.060, 0.039, t), paint, { rows: 17, sides: 10 });
  const pincer = new THREE.Group();
  pincer.position.set(side * 0.104, 0.006, 0.203);
  pincer.scale.setScalar(side > 0 ? 1.17 : 0.93);
  const top = sweep(path([[side * 0.082, 0.017, 0.081], [side * 0.104, 0.023, 0.188],
    [side * 0.075, 0.019, 0.272], [side * 0.011, 0.011, 0.31]]),
    (t) => 0.063 * (1 - t) ** 0.72 + 0.003, paint, { rows: 18, sides: 10, flatten: 0.78 });

  const jaw = new THREE.Group();
  jaw.name = "Moving claw finger";
  jaw.position.set(-side * 0.059, -0.018, 0.103);
  const finger = sweep(path([[0, 0, 0], [-side * 0.022, 0, 0.083], [side * 0.038, 0.013, 0.171],
    [side * 0.073, 0.021, 0.194]]),
    (t) => 0.043 * (1 - t) ** 0.72 + 0.003, paint, { rows: 18, sides: 10, flatten: 0.77 });
  jaw.add(coloredMesh([finger], { roughness: 0.44 }));
  pincer.add(oval(material, [0, 0, 0.062], [0.105, 0.079, 0.13]), coloredMesh([top]), jaw);
  arm.add(coloredMesh([segment]), pincer);
  return { arm, jaw, side };
}

function makeLeg(side, row, paint) {
  const leg = new THREE.Group();
  const sweptBack = row * -0.088;
  leg.position.set(side * 0.17, -0.042, 0.032 - row * 0.118);
  const limb = path([[0, 0, 0], [side * 0.137, 0.073, sweptBack * 0.38],
    [side * (0.243 + row * 0.026), -0.031, sweptBack], [side * (0.317 + row * 0.02), -0.214, sweptBack - 0.029]]);
  leg.add(coloredMesh([sweep(limb, (t) => 0.044 * (1 - t) ** 0.61 + 0.004, paint,
    { rows: 17, sides: 9 })], { roughness: 0.53 }));
  return { leg, side, row };
}

function makeEyes(material, paint) {
  const eyes = new THREE.Group();
  for (const side of [-1, 1]) {
    const stalk = path([[side * 0.085, 0.064, 0.098], [side * 0.107, 0.131, 0.145],
      [side * 0.133, 0.188, 0.18]]);
    eyes.add(coloredMesh([sweep(stalk, (t) => lerp(0.028, 0.023, t), paint, { rows: 12, sides: 9 })]),
      oval(material, [side * 0.133, 0.203, 0.191], [0.046, 0.048, 0.047]));
  }
  return eyes;
}

export const hermitReactionDuration = 1.13;

export function makeHermitCrab() {
  const model = new THREE.Group();
  model.name = "Hermit crab";
  const shell = makeShell();
  const crab = new THREE.Group();
  crab.name = "Hermit crab body";
  const materials = {
    body: new THREE.MeshStandardMaterial({ color: 0xad5849, roughness: 0.54 }),
    claw: new THREE.MeshStandardMaterial({ color: 0xc66c54, roughness: 0.46 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x231c22, roughness: 0.28 }),
  };
  const maroon = new THREE.Color(0x844733);
  const coral = new THREE.Color(0xcd795d);
  const buff = new THREE.Color(0xddae86);
  const paint = (t, angle, color) => color.copy(maroon).lerp(coral, 0.54 + 0.22 * Math.cos(angle))
    .lerp(buff, 0.31 * smoothstep(Math.sin(18 * t), 0.30, 0.95));
  const claws = [-1, 1].map((side) => makeClaw(side, materials.claw, paint));
  const legs = [-1, 1].flatMap((side) => [makeLeg(side, 0, paint), makeLeg(side, 1, paint)]);
  const eyes = makeEyes(materials.eye, paint);
  const head = oval(materials.body, [0, 0, 0], [0.224, 0.124, 0.191]);
  crab.add(head, eyes, ...claws.map(({ arm }) => arm), ...legs.map(({ leg }) => leg));
  model.add(shell, crab);

  function pose(walkTime, walking, reactionTime, engaged) {
    const peek = smoothstep(reactionTime, 0.10, 0.28);
    const reveal = smoothstep(reactionTime, 0.24, 0.55);
    const step = walking * (1 - reveal);
    const sway = Math.sin(walkTime * 12.5) * step;
    const wobble = Math.sin(reactionTime * 23) * smoothstep(reactionTime, 0, 0.12)
      * (1 - smoothstep(reactionTime, 0.19, 0.47));
    const clap = engaged ? Math.max(
      Math.exp(-((reactionTime - 0.68) ** 2) / 0.0018),
      Math.exp(-((reactionTime - 0.89) ** 2) / 0.0018),
    ) : 0;
    const reach = Math.max(reveal, 0.37 * walking);

    shell.rotation.set(-0.14 * reveal - 0.075 * step - 0.045 * clap, 0, sway * 0.048 + wobble * 0.25);
    shell.position.y = 0.014 + 0.019 * Math.abs(sway) + 0.050 * Math.abs(wobble) + 0.04 * reveal;
    crab.visible = reach > 0.02 || peek > 0.02;
    crab.scale.setScalar(lerp(0.39, 1, reach));
    crab.position.set(0.013 * sway, lerp(0.265 - 0.076 * step, 0.271, reveal),
      0.108 + 0.080 * peek + 0.188 * reach);
    eyes.position.set(0, 0.09 * (peek - reveal), 0.14 * (peek - reveal));

    for (const { arm, jaw, side } of claws) {
      arm.rotation.set(-0.09 - reveal * (0.48 + 0.32 * clap),
        side * (0.18 + reveal * (0.18 - 0.11 * clap)), side * sway * 0.044);
      jaw.rotation.y = -side * (0.10 + reveal * (0.57 - 0.62 * clap));
    }
    for (const { leg, side, row } of legs) {
      const stride = Math.sin(walkTime * 12.5 + (side > 0 ? Math.PI : 0) + row * Math.PI) * step;
      leg.rotation.set(0.21 * stride, 0.26 * stride * side, 0.09 * stride);
    }
  }

  return { model, pose };
}
