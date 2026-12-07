import * as THREE from "three";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { part } from "./specimen-geometry.js";

// Points run from the web at the center to the tip of each arm.
const armPoses = [
  { roll: 1.15, points: [
    [0.30, 0.25, 0.17], [0.64, 0.17, 0.31], [1.08, 0.12, 0.42], [1.51, 0.11, 0.32],
    [1.85, 0.15, 0.44], [2.02, 0.38, 0.65], [1.87, 0.51, 0.83], [1.66, 0.44, 0.88],
  ] },
  { roll: -0.82, points: [
    [0.26, 0.24, 0.35], [0.61, 0.15, 0.67], [0.92, 0.13, 0.96], [1.13, 0.12, 1.30],
    [1.06, 0.15, 1.63], [0.83, 0.23, 1.72], [0.69, 0.31, 1.57],
  ] },
  { roll: 1.54, points: [
    [0.01, 0.24, 0.44], [0.13, 0.18, 0.80], [0.24, 0.14, 1.15], [0.15, 0.13, 1.47],
    [-0.14, 0.18, 1.79], [-0.43, 0.30, 1.87], [-0.59, 0.37, 1.72], [-0.51, 0.36, 1.58],
  ] },
  { roll: -1.21, points: [
    [-0.22, 0.24, 0.37], [-0.43, 0.17, 0.68], [-0.64, 0.14, 0.96], [-0.97, 0.12, 1.09],
    [-1.23, 0.14, 1.21], [-1.42, 0.21, 1.38], [-1.20, 0.42, 1.53], [-1.04, 0.50, 1.46],
  ] },
  { roll: 0.94, points: [
    [-0.34, 0.25, 0.18], [-0.72, 0.18, 0.35], [-1.13, 0.14, 0.48], [-1.59, 0.14, 0.48],
    [-1.90, 0.14, 0.58], [-2.10, 0.22, 0.74], [-2.09, 0.34, 0.91],
  ] },
  { roll: -0.59, points: [
    [-0.30, 0.26, -0.11], [-0.72, 0.18, -0.24], [-1.05, 0.13, -0.44], [-1.44, 0.13, -0.66],
    [-1.82, 0.16, -0.87], [-1.92, 0.25, -1.10], [-1.74, 0.31, -1.26],
  ] },
  { roll: -0.53, points: [
    [-0.13, 0.26, -0.29], [-0.38, 0.19, -0.58], [-0.58, 0.13, -0.91], [-0.88, 0.11, -1.17],
    [-1.03, 0.16, -1.48], [-0.88, 0.29, -1.64], [-0.68, 0.31, -1.48],
  ] },
  { roll: 0.74, points: [
    [0.24, 0.28, -0.25], [0.61, 0.19, -0.45], [0.99, 0.14, -0.62], [1.42, 0.13, -0.68],
    [1.78, 0.12, -0.76], [2.02, 0.20, -0.98], [1.94, 0.29, -1.22], [1.66, 0.35, -1.27],
  ] },
];

const up = new THREE.Vector3(0, 1, 0);
const forward = new THREE.Vector3(0, 0, 1);

function armRadius(t, miniature) {
  return (miniature ? 0.054 : 0.031) + 0.177 * (1 - t) ** 0.89;
}

// Positive values are inside the body. The blend joins the mantle, arms, and web.
function blend(a, b, width) {
  const overlap = Math.max(width - Math.abs(a - b), 0);
  return Math.max(a, b) + overlap ** 2 / (4 * width);
}

function ellipsoid(x, y, z, rx, ry, rz) {
  const nx = x / rx;
  const ny = y / ry;
  const nz = z / rz;
  return (1 - Math.sqrt(nx * nx + ny * ny + nz * nz)) * Math.min(rx, ry, rz);
}

function buildBody(arms, material, miniature, crawling) {
  const resolution = miniature ? 64 : crawling ? 100 : 88;
  const surface = new MarchingCubes(resolution, material, false, false, miniature ? 30000 : 80000);
  const field = surface.field;
  const armField = new Float32Array(field.length).fill(-1);
  const min = new THREE.Vector3(-2.39, -0.22, -1.90);
  const max = new THREE.Vector3(2.35, 1.57, 2.15);
  const size = max.clone().sub(min);
  const step = size.clone().divideScalar(resolution);
  const slice = resolution ** 2;

  function addArmSegment(start, end, startRadius, endRadius) {
    const padding = startRadius + 0.12;
    const delta = end.clone().sub(start);
    const inverseLengthSquared = 1 / delta.lengthSq();
    const lower = start.clone().min(end).addScalar(-padding).sub(min).divide(step).floor()
      .clampScalar(0, resolution - 1);
    const upper = start.clone().max(end).addScalar(padding).sub(min).divide(step).ceil()
      .clampScalar(0, resolution - 1);
    for (let iz = lower.z; iz <= upper.z; iz++) {
      const az = min.z + iz * step.z - start.z;
      for (let iy = lower.y; iy <= upper.y; iy++) {
        const ay = min.y + iy * step.y - start.y;
        for (let ix = lower.x; ix <= upper.x; ix++) {
          const ax = min.x + ix * step.x - start.x;
          const t = THREE.MathUtils.clamp((ax * delta.x + ay * delta.y + az * delta.z) *
            inverseLengthSquared, 0, 1);
          const dx = ax - t * delta.x;
          const dy = ay - t * delta.y;
          const dz = az - t * delta.z;
          const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
          const index = iz * slice + iy * resolution + ix;
          armField[index] = Math.max(armField[index],
            THREE.MathUtils.lerp(startRadius, endRadius, t) - distance);
        }
      }
    }
  }

  for (const { curve } of arms) {
    const points = curve.getSpacedPoints(miniature ? 32 : 44);
    for (let i = 1; i < points.length; i++) {
      const segments = points.length - 1;
      addArmSegment(points[i - 1], points[i], armRadius((i - 1) / segments, miniature),
        armRadius(i / segments, miniature));
    }
  }

  const pitch = 0.39;
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);
  for (let iz = 0; iz < resolution; iz++) {
    const z = min.z + iz * step.z;
    for (let iy = 0; iy < resolution; iy++) {
      const y = min.y + iy * step.y;
      const mantleY = (y - 0.81) * cosPitch + (z + 0.48) * sinPitch;
      const mantleZ = (z + 0.48) * cosPitch - (y - 0.81) * sinPitch;
      for (let ix = 0; ix < resolution; ix++) {
        const x = min.x + ix * step.x;
        const mantle = ellipsoid(x + 0.065, mantleY, mantleZ, 0.49, 0.47, 0.73);
        const head = ellipsoid(x, y - 0.53, z - 0.16, 0.425, 0.27, 0.44);
        const brow = ellipsoid(Math.abs(x) - 0.315, y - 0.65, z - 0.41, 0.148, 0.127, 0.14);
        const web = ellipsoid(x, y - 0.24, z - 0.14, 0.61, 0.235, 0.62);
        const index = iz * slice + iy * resolution + ix;
        const body = blend(blend(mantle, blend(head, brow, 0.075), 0.11), web, 0.13);
        field[index] = blend(body, armField[index], 0.10);
      }
    }
  }

  surface.isolation = 0;
  surface.update();
  const geometry = new THREE.BufferGeometry();
  const vertices = surface.count * 3;
  for (const attribute of ["position", "normal"]) {
    const array = surface.geometry.getAttribute(attribute).array.slice(0, vertices);
    geometry.setAttribute(attribute, new THREE.BufferAttribute(array, 3));
  }
  surface.geometry.dispose();
  geometry.scale(size.x / 2, size.y / 2, size.z / 2);
  geometry.translate(min.x + size.x / 2, min.y + size.y / 2, min.z + size.z / 2);
  if (!crawling) return new THREE.Mesh(geometry, material);
  const indexed = mergeVertices(geometry, 0.0001);
  geometry.dispose();
  return new THREE.Mesh(indexed, material);
}

function skinMaterial() {
  const skin = new THREE.MeshStandardMaterial({ roughness: 0.61 });
  skin.onBeforeCompile = (shader) => {
    shader.uniforms.skinRust = { value: new THREE.Color(0xc9846a) };
    shader.uniforms.skinUmber = { value: new THREE.Color(0xa65d49) };
    shader.uniforms.skinPale = { value: new THREE.Color(0xdeb095) };
    shader.vertexShader = `
      varying vec3 skinPosition;
      varying float skinUp;
    ` + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      skinPosition = position;
      skinUp = normal.y;
    `);
    shader.fragmentShader = `
      varying vec3 skinPosition;
      varying float skinUp;
      uniform vec3 skinRust;
      uniform vec3 skinUmber;
      uniform vec3 skinPale;

      float skinHash(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float skinNoise(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float nearLayer = mix(
          mix(skinHash(i), skinHash(i + vec3(1, 0, 0)), f.x),
          mix(skinHash(i + vec3(0, 1, 0)), skinHash(i + vec3(1, 1, 0)), f.x), f.y);
        float farLayer = mix(
          mix(skinHash(i + vec3(0, 0, 1)), skinHash(i + vec3(1, 0, 1)), f.x),
          mix(skinHash(i + vec3(0, 1, 1)), skinHash(i + vec3(1, 1, 1)), f.x), f.y);
        return mix(nearLayer, farLayer, f.z);
      }
    ` + shader.fragmentShader
      .replace("#include <color_fragment>", `
        #include <color_fragment>
        float coarse = skinNoise(skinPosition * 4.2 + 7.1);
        float mottle = skinNoise(skinPosition * 10.0 + coarse);
        float pigment = smoothstep(0.20, 0.82, 0.77 * coarse + 0.23 * mottle);
        vec3 skinColor = mix(skinRust, skinUmber, pigment);
        float belly = 1.0 - smoothstep(-0.65, 0.05, skinUp);
        diffuseColor.rgb *= mix(skinColor, skinPale, belly * 0.80);
      `);
  };
  return skin;
}

function makeSuckers(arms, miniature) {
  const profile = [[0, -0.18], [0.86, -0.15], [1, 0.13], [0.89, 0.34], [0.76, 0.43],
    [0.63, 0.35], [0.48, 0.17], [0.25, 0.08], [0, 0.04]];
  const geometry = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)),
    miniature ? 8 : 12);
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const recess = new THREE.Color(0x996453);
  const rim = new THREE.Color(0xe9c4a8);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const amount = THREE.MathUtils.smoothstep(position.getY(i), 0.03, 0.41);
    color.copy(recess).lerp(rim, amount).toArray(colors, i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.63 });
  const cupsPerRow = miniature ? 8 : 15;
  const suckers = new THREE.InstancedMesh(geometry, material, arms.length * 2 * cupsPerRow);
  const cup = new THREE.Object3D();
  const outward = new THREE.Vector3();
  let index = 0;
  for (const { curve, roll } of arms) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < cupsPerRow; i++) {
        const t = 0.20 + (i + (side + 1) * 0.19) * 0.74 / cupsPerRow;
        const radius = armRadius(t, miniature);
        const tangent = curve.getTangentAt(t);
        const twist = roll * THREE.MathUtils.smoothstep(t, 0.24, 0.91);
        outward.copy(up).negate().addScaledVector(tangent, tangent.y).normalize()
          .applyAxisAngle(tangent, twist + side * 0.41);
        curve.getPointAt(t, cup.position).addScaledVector(outward, radius * 0.85);
        cup.quaternion.setFromUnitVectors(up, outward);
        cup.scale.setScalar(radius * 0.36);
        cup.updateMatrix();
        suckers.setMatrixAt(index++, cup.matrix);
      }
    }
  }
  return suckers;
}

function makeEyes() {
  const eyes = new THREE.Group();
  const sphere = new THREE.SphereGeometry(1, 28, 16);
  const lid = new THREE.MeshStandardMaterial({ color: 0x89513b, roughness: 0.58 });
  const iris = new THREE.MeshStandardMaterial({ color: 0xba8150, roughness: 0.31, metalness: 0.14 });
  const pupil = new THREE.MeshStandardMaterial({ color: 0x1a100f, roughness: 0.28 });

  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * 0.362, 0.66, 0.493);
    eye.quaternion.setFromUnitVectors(forward, new THREE.Vector3(side * 0.52, 0.09, 0.85).normalize());

    const socket = new THREE.Mesh(sphere, lid);
    socket.scale.set(0.118, 0.080, 0.056);

    const lens = new THREE.Mesh(sphere, iris);
    lens.position.z = 0.032;
    lens.scale.set(0.081, 0.051, 0.034);

    const slit = new THREE.Mesh(sphere, pupil);
    slit.position.z = 0.065;
    slit.scale.set(0.060, 0.015, 0.009);
    eye.add(socket, lens, slit);
    eyes.add(eye);
  }
  return eyes;
}

function sculptOctopus(miniature, crawling) {
  const arms = armPoses.map(({ points, roll }) => ({
    curve: new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point))),
    roll,
  }));
  const model = new THREE.Group();
  const body = part("body", buildBody(arms, skinMaterial(), miniature, crawling));
  const suckers = part("suckers", makeSuckers(arms, miniature));
  model.add(body, suckers, makeEyes());
  return { model, body, suckers, arms };
}

export function makeCommonOctopus(miniature = false) {
  return sculptOctopus(miniature, false).model;
}

export function makeOctopusForCrawl(miniature) {
  return sculptOctopus(miniature, true);
}
