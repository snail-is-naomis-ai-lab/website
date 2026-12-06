import * as THREE from "three";
import {
  addDarkEye, coloredMesh, lerp, oval, path, smoothstep, surface, sweep, turn,
} from "./specimen-geometry.js";

const mantleHeight = (t) => lerp(-0.174, 1.055, t);
const mantleDepth = (t) => -0.061 * t * t;

function mantleRadius(t) {
  const collar = lerp(0.135, 0.179, smoothstep(t, 0, 0.15));
  return (collar + 0.145 * Math.sin(Math.PI * t)) * (1 - t) ** 0.68;
}

function makeMantle({ russet, blush, pearl, pigment }) {
  const mantle = surface(60, 48, true, (t, u, position, color) => {
    const angle = u * turn;
    const radius = mantleRadius(t);
    const belly = Math.cos(angle);
    position.set(Math.sin(angle) * radius, mantleHeight(t), mantleDepth(t) + 0.78 * radius * belly);
    const mottling = 0.5 + 0.5 * Math.sin(t * 56 + Math.sin(angle * 9)) * Math.cos(t * 43 - angle * 11);
    color.copy(russet).lerp(pearl, 0.24 + 0.46 * smoothstep(belly, -0.56, 0.90));
    color.lerp(pigment, 0.40 * smoothstep(mottling, 0.70, 0.99));
  });

  const finOutline = new THREE.SplineCurve([
    new THREE.Vector2(0, 0), new THREE.Vector2(0.106, 0.25), new THREE.Vector2(0.293, 0.62),
    new THREE.Vector2(0.167, 0.83), new THREE.Vector2(0, 1),
  ]);
  const edge = new THREE.Vector2();
  const fins = [-1, 1].map((side) => surface(34, 9, false, (t, u, position, color) => {
    finOutline.getPoint(t, edge);
    const reach = edge.x;
    const mantleT = lerp(0.40, 0.997, edge.y);
    position.set(
      side * (mantleRadius(mantleT) * 0.92 + u * reach),
      mantleHeight(mantleT) + u * reach * 0.12,
      mantleDepth(mantleT) - 0.034 * (1 - edge.y)
        + reach * (0.37 * Math.sin(u * Math.PI) - 0.31 * u),
    );
    color.copy(russet).lerp(blush, 0.19 + 0.62 * u + 0.09 * Math.sin(edge.y * Math.PI));
  }));
  return [
    coloredMesh([mantle], { roughness: 0.43 }),
    coloredMesh(fins, { side: THREE.DoubleSide, roughness: 0.48 }),
  ];
}

function makeArms({ blush, pearl }) {
  const arms = [];
  const paint = (t, angle, color) => color.copy(blush).lerp(pearl, 0.24 + 0.28 * t + 0.19 * Math.cos(angle));
  const tessellation = { rows: 20, sides: 10 };
  for (let index = 0; index < 8; index++) {
    const angle = (index + 0.5) * turn / 8;
    const across = Math.cos(angle);
    const depth = Math.sin(angle);
    const length = 0.32 + 0.11 * Math.abs(across) + 0.08 * (1 - depth);
    const arm = path([
      [0.091 * across, -0.343, 0.079 * depth + 0.016],
      [0.138 * across, -0.450, 0.109 * depth + 0.031],
      [0.181 * across + 0.04, -0.356 - length * 0.74, 0.117 * depth + 0.038],
      [0.128 * across + 0.084, -0.356 - length, 0.103 * depth + 0.065],
    ]);
    arms.push(sweep(arm, (t) => 0.038 * (1 - t) ** 0.82 + 0.0025, paint, tessellation));
  }

  for (const side of [-1, 1]) {
    const end = side < 0 ? -1.11 : -1.01;
    const tentacle = path([
      [side * 0.094, -0.360, 0.021],
      [side * 0.183, -0.54, 0.027],
      [side * 0.223 + 0.036, end + 0.23, 0.044],
      [side * 0.229 + 0.077, end + 0.070, 0.107],
      [side * 0.192 + 0.110, end, 0.120],
    ]);
    const radius = (t) => 0.017 * (1 - t) + 0.0025
      + 0.021 * Math.exp(-((t - 0.89) ** 2) / 0.005);
    arms.push(sweep(tentacle, radius, paint, { rows: 28, sides: 10, flatten: 0.81 }));
  }
  return coloredMesh(arms, { roughness: 0.51 });
}

function addSiphon(squid, { blush, pearl }) {
  const funnel = path([
    [0.007, -0.179, 0.117], [-0.023, -0.217, 0.151],
    [-0.076, -0.247, 0.174], [-0.133, -0.255, 0.196],
  ]);
  const opening = funnel.getPointAt(1);
  const tube = sweep(funnel, (t) => lerp(0.048, 0.021, t), (t, angle, color) => {
    color.copy(blush).lerp(pearl, 0.25 + 0.38 * t);
  });
  const inside = new THREE.Mesh(new THREE.CircleGeometry(0.019, 16),
    new THREE.MeshStandardMaterial({ color: 0x65413c, roughness: 0.61, side: THREE.DoubleSide }));
  inside.position.copy(opening);
  inside.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), funnel.getTangentAt(1));
  squid.add(coloredMesh([tube]), inside);
  return opening;
}

// The inshore longfin squid has diamond-shaped fins and two club-tipped feeding tentacles.
export function makeLongfinSquid() {
  const squid = new THREE.Group();
  squid.name = "longfin squid";
  const skin = {
    russet: new THREE.Color(0xa25246),
    blush: new THREE.Color(0xd08777),
    pearl: new THREE.Color(0xeac1b0),
    pigment: new THREE.Color(0x82463e),
  };
  const head = new THREE.MeshStandardMaterial({ color: 0xc58a75, roughness: 0.48 });
  const iris = new THREE.MeshStandardMaterial({ color: 0xb5a181, roughness: 0.38 });
  squid.add(...makeMantle(skin), oval(head, [0, -0.256, 0.014], [0.168, 0.152, 0.153]), makeArms(skin));
  for (const side of [-1, 1]) {
    addDarkEye(squid, [side * 0.131, -0.268, 0.084], [side * 0.89, -0.04, 0.46], 0.074, iris);
  }
  return { model: squid, inkOrigin: addSiphon(squid, skin) };
}
