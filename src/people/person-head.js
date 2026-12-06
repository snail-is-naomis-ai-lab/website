import * as THREE from "three";
import { coloredMesh, lerp, oval, path, smoothstep, surface, sweep, turn } from "../specimens/specimen-geometry.js";

const eyes = new THREE.MeshStandardMaterial({ color: 0x101116, roughness: 0.82 });
// A superellipsoid keeps the cheek and forehead planes broad while rounding their edges.
const headExponent = 4.2;

function roundCorner(value) {
  return Math.sign(value) * Math.abs(value) ** (2 / headExponent);
}

function headPoint(radius, polar, around, position) {
  const ring = roundCorner(Math.sin(polar));
  position.set(
    radius[0] * roundCorner(Math.sin(around)) * ring,
    radius[1] * roundCorner(Math.cos(polar)),
    radius[2] * roundCorner(Math.cos(around)) * ring,
  );
}

function line(material, points, radius) {
  return new THREE.Mesh(new THREE.TubeGeometry(path(points), 18, radius, 8, false), material);
}

function frontOfFace(radius, x, y) {
  const [width, height, depth] = radius;
  const front = 1 - Math.abs(x / width) ** headExponent - Math.abs(y / height) ** headExponent;
  return depth * Math.max(0, front) ** (1 / headExponent);
}

function makeScalp(radius, hair, frontAngle, backAngle, heightOffset) {
  const [width, height, depth] = radius;
  const scalpRadius = [width + 0.026, height + heightOffset, depth + 0.031];
  const base = new THREE.Color(hair.color);
  const light = new THREE.Color(hair.highlights);
  const part = hair.part ?? 0;
  const centerPart = hair.centerPart ?? 0;
  return coloredMesh([surface(29, 57, true, (t, u, position, color) => {
    const around = -u * turn;
    const front = Math.cos(around);
    const lineAngle = lerp(backAngle, frontAngle, smoothstep(front, -0.04, 0.83))
      + 0.065 * Math.sin(3 * around + part * 9) * (0.5 + 0.5 * front)
      - centerPart * smoothstep(front, 0.966, 0.999);
    headPoint(scalpRadius, t * lineAngle, around, position);
    position.y += 0.012;
    position.z -= 0.010;
    const grain = 0.5 + 0.5 * Math.sin(around * 17 + 3 * t + 0.83 * Math.sin(around * 5));
    color.copy(base).lerp(light, 0.08 + 0.18 * grain * smoothstep(t, 0.04, 0.40));
  })], { roughness: 0.61 });
}

function makeWaves(group, hair, radius) {
  const ends = { bob: -0.35, "shoulder waves": -0.47, "long waves": -0.59 };
  const end = ends[hair.style];
  const [width, height, depth] = radius;
  const base = new THREE.Color(hair.color);
  const light = new THREE.Color(hair.highlights);
  const strands = [];
  const part = hair.part ?? 0;
  group.add(makeScalp(radius, hair, 1.15, 2.21, 0.040),
    oval(new THREE.MeshStandardMaterial({ color: hair.color, roughness: 0.60 }),
      [0, end * 0.48 + 0.03, -0.190], [width * 1.00, 0.410 + (-end - 0.35) * 0.54, 0.205]));

  for (const side of [-1, 1]) {
    const overShoulder = hair.overShoulder === side;
    const shoulderDrop = overShoulder ? 0.061 : (hair.overShoulder ? -0.162 : 0);
    const drape = overShoulder ? 0.097 : 0;
    for (let layer = 0; layer < 3; layer++) {
      const laidBack = layer * 0.132;
      const longSide = side > 0 ? 0.021 : -0.012;
      const tip = end + layer * 0.040 + longSide - shoulderDrop;
      const sway = Math.sin(layer * 1.9 + side * 0.77);
      const wave = path([
        [part + side * (0.027 + layer * 0.054), height + 0.024 - layer * 0.010, depth * 0.49 - laidBack * 0.7],
        [side * (width * 0.62 + layer * 0.022), 0.281 + layer * 0.007, depth * 0.72 - laidBack],
        [side * (width * 0.91 + layer * 0.012), 0.133, depth * 0.73 - laidBack],
        [side * (width * 0.98 + sway * 0.019), -0.074, depth * 0.5 - laidBack],
        [side * (width * 0.94 + 0.030 * sway - drape * 0.41), (tip - 0.067) * 0.70, depth * 0.65 - laidBack + drape],
        [side * (width * 0.835 + 0.052 * sway - drape * 0.78), tip, depth * 0.67 - laidBack + drape],
      ]);
      strands.push(sweep(wave, (t) => (0.038 + 0.058 * Math.sin(Math.PI * t) ** 0.62)
        * (1 - 0.79 * smoothstep(t, 0.85, 1)), (t, angle, color) => {
        color.copy(base).lerp(light, 0.20 + 0.15 * Math.cos(angle + 1.0) + 0.13 * Math.cos(t * 9 + layer));
      }, { rows: 31, sides: 13, flatten: 0.78 }));
    }
  }
  group.add(coloredMesh(strands, { roughness: 0.52 }));
}

function makeTuckedHair(group, hair, radius, material) {
  const [width, height, depth] = radius;
  const base = material.color;
  const light = new THREE.Color(hair.highlights);
  const part = hair.part ?? 0;
  group.add(makeScalp(radius, hair, 1.01, 2.19, 0.035),
    oval(material, [0, -0.143, -0.220], [width * 0.95, 0.350, 0.171]));
  const sections = [-1, 1].map((side) => {
    const lock = path([
      [part + side * 0.037, height + 0.019, depth * 0.55],
      [side * width * 0.61, 0.299, depth * 0.67],
      [side * width * 0.92, 0.151, depth * 0.34],
      [side * (width + 0.007), -0.063, -0.071],
      [side * width * 0.92, -0.252, -0.106],
      [side * width * 0.76, -0.443, -0.076],
    ]);
    return sweep(lock, (t) => (0.047 + 0.039 * Math.sin(Math.PI * t)) * (1 - 0.64 * smoothstep(t, 0.90, 1)),
      (t, angle, tint) => tint.copy(base).lerp(light, 0.18 + 0.18 * Math.cos(angle - t * 0.8)),
      { rows: 36, sides: 16, flatten: 0.79 });
  });
  group.add(coloredMesh(sections, { roughness: 0.61 }));
}

function makeCurls(group, hair, radius) {
  const [width, height, depth] = radius;
  const loose = hair.style === "loose curls";
  const volume = loose ? 0.059 : 0.064;
  group.add(makeScalp(radius, hair, 1.11, loose ? 2.08 : 1.68, volume));
  const base = new THREE.Color(hair.color);
  const light = new THREE.Color(hair.highlights);
  const colors = [0.05, 0.18, 0.29].map((blend) => new THREE.MeshStandardMaterial({
    color: base.clone().lerp(light, blend), roughness: 0.60,
  }));
  const bands = loose ? [[0.25, 6], [0.59, 11], [0.94, 15], [1.25, 15], [1.48, 13]]
    : [[0.17, 7], [0.42, 11], [0.69, 15], [0.93, 18], [1.15, 19], [1.36, 19]];
  const curlRadius = [width - 0.013, height + volume - 0.041, depth + 0.002];
  const position = new THREE.Vector3();
  for (const [polar, count] of bands) {
    const curlSize = loose ? 0.087 : lerp(0.073, 0.054, smoothstep(polar, 0.68, 1.37));
    const lift = loose ? 0 : 0.027 * (1 - smoothstep(polar, 0.38, 1.23));
    for (let index = 0; index < count; index++) {
      let around = turn * index / count + polar * 1.8;
      if (!loose) {
        // Even out the spacing over the flatter forehead and sides.
        const side = Math.sin(around);
        const front = Math.cos(around);
        around = Math.atan2(
          Math.sign(side) * Math.abs(side) ** (headExponent / 2),
          Math.sign(front) * Math.abs(front) ** (headExponent / 2),
        );
      }
      const front = Math.cos(around);
      if (polar > 1.18 && front > 0.61) continue;
      const wobble = Math.sin(index * 3.19 + polar * 14.2);
      const r = curlSize * (1 + 0.22 * wobble);
      headPoint(curlRadius, polar + 0.062 * wobble, around, position);
      position.y += (loose ? 0.033 : 0.020) * wobble + 0.019 + lift;
      position.z -= 0.016;
      const curl = oval(colors[index % colors.length], position.toArray(), [r * (1.11 + wobble * 0.13), r * 0.87, r * 0.91]);
      curl.rotation.set(0.37 * wobble, around, 0.47 * wobble);
      group.add(curl);
    }
  }
}

function makeSunhat(radius, color) {
  const [width, height, depth] = radius;
  const hat = new THREE.Group();
  hat.name = "Straw sunhat";
  const straw = new THREE.Color(color);
  const highlight = new THREE.Color(0xead0a8);
  const crownRadius = [width + 0.075, height + 0.149, depth + 0.072];
  const segments = 72;
  const brimRows = 22;
  const rim = (around, position) => {
    headPoint(crownRadius, 1.43, around, position);
    position.y += 0.037 * Math.cos(around) + 0.021 * Math.sin(around);
  };
  const crown = surface(38, segments, true, (t, u, position, tint) => {
    const around = -u * turn;
    rim(around, position);
    const polar = t * Math.PI / 2;
    const ring = Math.sin(polar) ** 0.79;
    position.x *= ring;
    position.z = position.z * ring - 0.012;
    position.y = lerp(position.y, crownRadius[1], Math.cos(polar) ** 0.96);
    const braid = 0.5 + 0.5 * Math.cos(21 * turn * (crownRadius[1] - position.y) + 0.7 * Math.sin(around * 18));
    tint.copy(straw).lerp(highlight, 0.16 + 0.28 * braid);
  });
  const brim = surface(brimRows, segments, true, (t, u, position, tint) => {
    const around = -u * turn;
    const sine = Math.sin(around);
    const cosine = Math.cos(around);
    rim(around, position);
    position.x = lerp(position.x, (width + 0.239) * sine, t);
    position.z = lerp(position.z, (depth + 0.232) * cosine, t) - 0.012;
    position.y += t * (-0.027 + 0.052 * sine + 0.046 * Math.sin(2 * around + 0.55));
    const braid = 0.5 + 0.5 * Math.cos(7 * turn * t + 0.6 * Math.sin(around * 18));
    tint.copy(straw).lerp(highlight, 0.16 + 0.29 * braid);
  });
  hat.add(coloredMesh([crown, brim], { roughness: 0.82, side: THREE.DoubleSide }));

  const ribbon = new THREE.MeshStandardMaterial({ color: 0xd9b27c, roughness: 0.77 });
  const contour = Array.from({ length: segments }, (_, index) =>
    new THREE.Vector3().fromBufferAttribute(brim.attributes.position, brimRows * segments + index));
  const edge = new THREE.CatmullRomCurve3(contour, true);
  const knot = oval(ribbon, [-0.379, 0.264, 0.324], [0.043, 0.029, 0.027]);
  const upperLoop = oval(ribbon, [-0.364, 0.311, 0.318], [0.042, 0.072, 0.028]);
  upperLoop.rotation.z = -0.36;
  const lowerLoop = oval(ribbon, [-0.433, 0.242, 0.292], [0.066, 0.034, 0.028]);
  lowerLoop.rotation.set(0, -0.62, 0.46);
  hat.add(new THREE.Mesh(new THREE.TubeGeometry(edge, segments, 0.008, 8, true), ribbon), knot, upperLoop, lowerLoop);
  return hat;
}

function addHoops(head, width, count) {
  const metal = new THREE.MeshStandardMaterial({ color: 0xd3caca, roughness: 0.34, metalness: 0.47 });
  const geometry = new THREE.TorusGeometry(1, 0.19, 8, 24);
  for (const side of [-1, 1]) {
    for (let ring = 0; ring < count; ring++) {
      const hoop = new THREE.Mesh(geometry, metal);
      hoop.name = "Hoop earring";
      hoop.scale.setScalar(0.026 - ring * 0.005);
      hoop.rotation.y = side * 0.54;
      hoop.position.set(side * (width + 0.016 + ring * 0.007), -0.124 + ring * 0.015, 0.043 - ring * 0.018);
      head.add(hoop);
    }
  }
}

function makeHair(hair, radius) {
  const group = new THREE.Group();
  group.name = hair.style;
  const tint = new THREE.MeshStandardMaterial({ color: hair.color, roughness: 0.56 });
  switch (hair.style) {
    case "bob":
    case "shoulder waves":
    case "long waves":
      makeWaves(group, hair, radius);
      break;
    case "tucked":
      makeTuckedHair(group, hair, radius, tint);
      break;
    case "loose curls":
    case "tight curls":
      makeCurls(group, hair, radius);
      break;
    case "pulled back":
      group.add(makeScalp(radius, hair, 1.01, 2.10, 0.033),
        oval(tint, [0.013, -0.155, -0.323], [0.146, 0.112, 0.120]));
      break;
    case "swept": {
      group.add(makeScalp(radius, hair, 1.13, 1.66, 0.033));
      for (let index = 0; index < 3; index++) {
        const forelock = oval(tint, [0.112 - index * 0.083, 0.268 + index * 0.022, 0.252 - index * 0.018],
          [0.169 - index * 0.024, 0.053, 0.076]);
        forelock.rotation.z = -0.23 - index * 0.17;
        group.add(forelock);
      }
      break;
    }
    default: {
      group.add(makeScalp(radius, hair, 1.19, 1.74, 0.037));
      const fringe = oval(tint, [-0.035, 0.213, 0.290], [0.239, 0.051, 0.053]);
      fringe.rotation.z = 0.075;
      group.add(fringe);
    }
  }
  return group;
}

function makeSpectacles(radius, face, centerY, spacing) {
  const group = new THREE.Group();
  group.name = "Clear spectacles";
  const { width, height, thickness, corner, color } = face.spectacles;
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.37, metalness: 0.12 });
  const signedPower = (value) => Math.sign(value) * Math.abs(value) ** corner;
  const z = frontOfFace(radius, spacing, centerY) + 0.044;
  const templeY = centerY + 0.027;
  const [faceWidth] = radius;
  for (const side of [-1, 1]) {
    const points = Array.from({ length: 40 }, (_, index) => {
      const angle = index / 40 * turn;
      return new THREE.Vector3(width * signedPower(Math.cos(angle)), height * signedPower(Math.sin(angle)), 0);
    });
    const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true),
      44, thickness, 8, true), material);
    rim.position.set(side * spacing, centerY + 0.005, z);
    rim.rotation.y = side * 0.19;
    group.add(rim, line(material, [
      [side * (spacing + width * 0.95), templeY, z - 0.016],
      [side * faceWidth * 0.83, templeY, frontOfFace(radius, faceWidth * 0.83, templeY) + 0.030],
      [side * faceWidth * 0.95, templeY, frontOfFace(radius, faceWidth * 0.95, templeY) + 0.033],
      [side * faceWidth * 1.01, centerY + 0.009, 0.119],
      [side * faceWidth * 1.02, centerY - 0.025, 0.029],
    ], thickness * 0.74));
  }
  const gap = spacing - width * 0.97;
  group.add(line(material, [[-gap, centerY + 0.021, z + 0.015], [0, centerY + 0.034, z + 0.019],
    [gap, centerY + 0.021, z + 0.015]], thickness * 0.76));
  return group;
}

function makeFullBeard(radius, color) {
  const [width, height, depth] = radius;
  const base = new THREE.Color(color);
  const light = base.clone().lerp(new THREE.Color(0x9a6b53), 0.22);
  const beard = surface(17, 48, false, (t, u, position, tint) => {
    const angle = lerp(-1.63, 1.63, u);
    const side = Math.abs(Math.sin(angle));
    const jaw = -height * 0.95 + side * 0.025;
    const edge = lerp(-0.193, -0.030, smoothstep(side, 0.52, 1));
    const y = lerp(jaw, edge, t);
    const ring = Math.max(0, 1 - Math.abs(y / height) ** headExponent) ** (1 / headExponent);
    position.set(roundCorner(Math.sin(angle)) * (width + 0.020) * ring, y,
      roundCorner(Math.cos(angle)) * (depth + 0.020) * ring);
    tint.copy(base).lerp(light, 0.08 + 0.12 * t);
  });
  const moustache = [-1, 1].map((side) => {
    const points = [
      [0.009, -0.099, 0.010],
      [0.053, -0.106, 0.023],
      [0.109, -0.128, 0.022],
      [0.150, -0.169, 0.021],
      [0.154, -0.220, 0.010],
    ].map(([x, y, lift]) => [side * x, y, frontOfFace(radius, x, y) + lift]);
    return sweep(path(points), (t) => lerp(0.027, 0.019, t) * (1 - smoothstep(t, 0.76, 1)),
      (t, angle, tint) => tint.copy(base).lerp(light, 0.26 - 0.08 * t), { rows: 24, sides: 12, flatten: 0.81 });
  });
  const facialHair = coloredMesh([beard, ...moustache], { roughness: 0.68 });
  facialHair.name = "Connected beard and moustache";
  return facialHair;
}

function makeChevronMustache(radius, color) {
  const base = new THREE.Color(color);
  const light = base.clone().lerp(new THREE.Color(0x9a6b53), 0.22);
  const shape = surface(14, 44, false, (t, u, position, tint) => {
    const across = 2 * u - 1;
    const wing = Math.abs(across);
    const x = across * 0.169;
    const center = -0.122 - 0.026 * wing ** 1.45;
    const thickness = lerp(0.049, 0.062, smoothstep(wing, 0, 0.32))
      * (1 - 0.98 * smoothstep(wing, 0.81, 1));
    const y = center + (t - 0.5) * thickness;
    const bevel = 0.028 * Math.sin(Math.PI * t) * (1 - smoothstep(wing, 0.68, 1));
    position.set(x, y, frontOfFace(radius, x, y) + 0.002 + bevel);
    tint.copy(base).lerp(light, 0.12 + t * 0.17);
  });
  const moustache = coloredMesh([shape], { roughness: 0.71 });
  moustache.name = "Chevron moustache";
  return moustache;
}

export function makePersonHead(face, hair, skin) {
  const head = new THREE.Group();
  const radius = face.radius;
  const [width] = radius;
  const spacing = width * 0.426;
  const eyeY = -0.015;
  const stubble = face.beard === "stubble" ? new THREE.Color(hair.color) : null;
  const faceGeometry = surface(40, 64, true, (t, u, position, tint) => {
    headPoint(radius, Math.PI * t, -turn * u, position);
    if (stubble) {
      const cheek = smoothstep(Math.abs(position.x) / width, 0.45, 0.98);
      const edge = lerp(-0.228, -0.141, cheek);
      const jaw = 1 - smoothstep(position.y, edge - 0.044, edge + 0.030);
      const front = smoothstep(position.z, -0.095, 0.130);
      tint.copy(skin.color).lerp(stubble, 0.39 * jaw * front);
    }
  });
  const faceMaterial = stubble ? skin.clone() : skin;
  if (stubble) {
    faceMaterial.color.set(0xffffff);
    faceMaterial.vertexColors = true;
  }
  const faceMesh = new THREE.Mesh(faceGeometry, faceMaterial);
  faceMesh.name = "Rounded rectangular face";
  head.add(faceMesh);
  for (const side of [-1, 1]) {
    const x = side * spacing;
    const eye = oval(eyes, [x, eyeY, frontOfFace(radius, x, eyeY) + 0.006], [0.067, 0.066, 0.023]);
    eye.name = "Solid black eye";
    eye.rotation.y = side * 0.12;
    head.add(eye, oval(skin, [side * width * 0.965, -0.054, 0.014], [0.058, 0.075, 0.063]));
  }
  head.add(oval(skin, [0, -0.072, frontOfFace(radius, 0, -0.072) - 0.004], [0.036, 0.031, 0.035]),
    makeHair(hair, radius));
  if (face.beard === "full") head.add(makeFullBeard(radius, hair.color));
  if (stubble) head.add(makeChevronMustache(radius, hair.color));
  if (face.spectacles) head.add(makeSpectacles(radius, face, eyeY, spacing));
  if (face.hoops) addHoops(head, width, face.hoops);
  if (hair.sunhat) head.add(makeSunhat(radius, hair.sunhat));
  return head;
}
