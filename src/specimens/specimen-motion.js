import * as THREE from "three";
import { makeOctopusCrawl } from "./octopus-crawl.js";
import { fitSpecimen, turn } from "./specimen-geometry.js";
import { animalModels } from "./specimens.js";

const up = new THREE.Vector3(0, 1, 0);
let contactTexture;

const profiles = {
  "common-octopus": {
    rate: 1.62, surge: 0.065, yawSwing: 0.13, poses: [],
  },
  "dumbo-octopus": {
    rate: 3.6, surge: 0.065, heave: 0.058, roll: 0.056,
    poses: [
      [["fins"], `
        float tip = smoothstep(0.26, 0.65, abs(p.x));
        float stroke = specimenTime * 3.6 - 1.6 * tip + sign(p.x) * 0.15;
        float lift = sin(stroke);
        p.y += tip * 0.19 * lift;
        p.z += tip * 0.105 * cos(stroke);
        p.x -= sign(p.x) * tip * 0.075 * lift * lift;
      `],
      [["web", "arms", "suckers"], `
        float skirt = 1.0 - smoothstep(-0.37, 0.13, p.y);
        float sweep = 0.5 + 0.5 * sin(specimenTime * 3.6 - 1.15);
        p.xz *= 1.0 - 0.16 * skirt * sweep;
        p.y -= skirt * 0.072 * sweep;
      `],
    ],
  },
  "lantern-squid": {
    pitch: Math.PI / 2, rate: 4.8, surge: 0.14, heave: 0.023, roll: 0.085,
    poses: [
      [["mantle", "photophores"], `
        float taper = smoothstep(-0.24, 0.02, p.y);
        float jet = pow(0.5 + 0.5 * cos(specimenTime * 4.8), 3.0);
        p.xz *= 1.0 - 0.12 * taper * jet;
      `],
      [["fins"], `
        float edge = smoothstep(0.11, 0.45, abs(p.x));
        p.z += edge * 0.14 * sin(specimenTime * 6.4 + p.y * 10.7);
      `],
      [["arms"], `
        float tip = 1.0 - smoothstep(-1.07, -0.37, p.y);
        p.z += 0.115 * tip * sin(specimenTime * 3.8 + p.y * 7.6);
        p.x *= 1.0 - 0.16 * tip * cos(specimenTime * 4.8);
      `],
    ],
  },
  "chambered-nautilus": {
    facing: Math.PI / 2, rate: 2.45, surge: 0.17, heave: 0.034, roll: 0.046,
    poses: [[["tentacles"], `
      float tip = smoothstep(0.66, 1.19, p.x);
      float jet = 0.5 + 0.5 * cos(specimenTime * 2.45);
      p.x -= 0.105 * tip * jet;
      p.y += 0.041 * tip * sin(specimenTime * 2.45 + p.x * 8.0);
      p.z *= 1.0 - 0.16 * tip * jet;
    `]],
  },
  "blue-dragon": {
    pitch: 0,
    poses: [
      [["front cerata"], `
        float reach = smoothstep(0.15, 0.94, abs(p.x));
        float effort = smoothstep(-0.55, 0.81, cos(specimenTime * 0.85));
        float stroke = specimenTime * 2.9 - reach * 1.80 + sign(p.x) * 0.23;
        p.z -= reach * (0.028 + 0.17 * effort) * sin(stroke);
        p.y -= reach * (0.018 + 0.053 * effort) * (0.55 + 0.45 * cos(stroke));
        p.x *= 1.0 - 0.042 * reach * effort * (0.5 + 0.5 * sin(stroke));
      `],
      [["cerata"], `
        float reach = smoothstep(0.18, 0.85, abs(p.x));
        float sway = sin(specimenTime * 1.65 + p.z * 3.3 - 1.1 * reach);
        p.z += reach * 0.041 * sway;
        p.y -= reach * 0.018 * (0.5 + 0.5 * sway);
      `],
    ],
  },
  "leaf-sheep": {
    facing: -Math.PI / 2, stretch: 0.032, rate: 2.1, surge: 0.09,
    poses: [[["rhinophores"], `
      float tip = smoothstep(0.12, 0.36, p.y);
      p.z += 0.038 * tip * sin(specimenTime * 1.9 + 1.7 * sign(p.z));
      p.x += 0.029 * tip * cos(specimenTime * 1.6);
    `]],
  },
  "sea-bunny": {
    facing: -Math.PI / 2, stretch: 0.025, rate: 1.85, surge: 0.08,
    poses: [[["rhinophores and gills"], `
      float tip = smoothstep(0.29, 0.51, p.y);
      p.z += tip * 0.029 * sin(specimenTime * 2.0 + p.x * 3.1);
    `]],
  },
  "cone-snail": {
    facing: -Math.PI / 2, stretch: 0.058, rate: 1.65, surge: 0.115,
    poses: [[["siphon and feelers"], `
      float tip = smoothstep(0.64, 0.89, p.x);
      p.y += tip * 0.046 * sin(specimenTime * 1.81);
      p.z += tip * 0.04 * sin(specimenTime * 1.37 + p.z * 7.0);
    `]],
  },
  "elegans": {
    pitch: 0, facing: Math.PI / 2,
    poses: [[["body wall"], `
      float bend = 4.55 * (p.x - 0.024);
      p.z += 0.255 * sin(bend + specimenTime * 3.2) - 0.27 * sin(bend);
    `]],
  },
};

function bendMesh(mesh, clock, code) {
  const original = mesh.material;
  const material = original.clone();
  material.customProgramCacheKey = () => original.customProgramCacheKey() + code;
  material.onBeforeCompile = (shader, renderer) => {
    original.onBeforeCompile(shader, renderer);
    shader.uniforms.specimenTime = clock;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `
        #include <common>
        uniform float specimenTime;
        vec3 bentSpecimen(vec3 p) {
          ${code}
          return p;
        }
      `)
      .replace("#include <begin_vertex>", `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          // Move the cup or photophore with the skin beneath it.
          vec3 anchor = instanceMatrix[3].xyz;
          transformed += inverse(mat3(instanceMatrix)) * (bentSpecimen(anchor) - anchor);
        #else
          transformed = bentSpecimen(transformed);
        #endif
      `);
  };
  mesh.material = material;
  mesh.frustumCulled = false;
}

export function makeContactShadow(span, floor) {
  if (!contactTexture) {
    const size = 32;
    const pixels = new Uint8Array(size * size * 4);
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        const radius = Math.hypot(2 * (x + 0.5) / size - 1, 2 * (z + 0.5) / size - 1);
        const index = (z * size + x) * 4;
        pixels.set([13, 27, 24, 255 * (1 - Math.min(radius, 1)) ** 1.37], index);
      }
    }
    contactTexture = new THREE.DataTexture(pixels, size, size);
    contactTexture.magFilter = THREE.LinearFilter;
    contactTexture.minFilter = THREE.LinearFilter;
    contactTexture.needsUpdate = true;
  }
  const geometry = new THREE.PlaneGeometry(2, 2, 9, 9).rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    map: contactTexture, transparent: true, opacity: 0.61, depthWrite: false, polygonOffset: true,
    polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  shadow.frustumCulled = false;
  const positions = geometry.getAttribute("position");
  positions.setUsage(THREE.DynamicDrawUsage);
  const rest = positions.array.slice();

  function follow(x, z, heading) {
    const sin = Math.sin(heading);
    const cos = Math.cos(heading);
    x += span * 0.064;
    z -= span * 0.045;
    shadow.position.set(x, 0, z);
    for (let i = 0; i < positions.count; i++) {
      const across = rest[i * 3] * span * 0.61;
      const along = rest[i * 3 + 2] * span * 0.44;
      const dx = across * cos + along * sin;
      const dz = along * cos - across * sin;
      positions.setXYZ(i, dx, floor(x + dx, z + dz) + 0.019, dz);
    }
    positions.needsUpdate = true;
  }

  return { shadow, follow };
}

export function addMovingSpecimen(scene, species, {
  center, range, span, period, phase = 0, heading, floor, waterline, shadow = false, miniature = true,
}) {
  const [x, y, z] = center;
  const [width, depth] = range;
  const profile = profiles[species];
  const { rate = 0, surge = 0, heave = 0, roll = 0, facing = 0, stretch = 0, yawSwing = 0.31 } = profile;
  const crawl = species === "common-octopus" ? makeOctopusCrawl({ center, range, span, floor, miniature }) : null;
  const model = crawl?.model ?? animalModels[species](miniature);
  if (profile.pitch !== undefined) model.rotation.set(profile.pitch, 0, 0);
  const { pivot, height } = fitSpecimen(model, span);
  const clock = { value: 0 };
  for (const [names, code] of profile.poses) {
    for (const name of names) bendMesh(model.getObjectByName(name), clock, code);
  }
  const contact = shadow ? makeContactShadow(span, floor) : null;
  const normal = new THREE.Vector3();
  const slope = new THREE.Quaternion();
  const yaw = new THREE.Quaternion();
  const next = new THREE.Vector3();
  const foot = model.getObjectByName("foot") ?? model;
  const footLength = foot.scale.x;
  const sampleDistance = Math.max(0.008, span * 0.075);
  pivot.name = species;
  scene.add(pivot);
  if (contact) scene.add(contact.shadow);

  function route(time, position) {
    const localTime = time + phase * 1.17;
    const pulse = Math.sin(localTime * rate);
    const angle = phase + turn / period * (time + surge * pulse);
    if (waterline !== undefined) {
      // The foot faces the air as the animal drifts with the surface current.
      const along = 0.72 * Math.cos(angle) + 0.28 * Math.cos(0.49 * angle + 0.68);
      const across = 0.69 * Math.sin(0.79 * angle + 0.33) + 0.31 * Math.sin(1.21 * angle - 0.66);
      const swell = span * 0.012 * Math.sin(localTime * 0.88);
      position.set(x + width * along, waterline - height / 2 - span * 0.021 + swell, z + depth * across);
      return (heading ?? 0) + 0.25 * Math.sin(angle * 0.63) + 0.075 * Math.sin(localTime * 0.61);
    }
    position.set(x + width * Math.cos(angle),
      y + span * (0.067 * Math.sin(angle - 0.9) + heave * pulse),
      z + depth * Math.sin(angle));
    return heading === undefined
      ? Math.atan2(-width * Math.sin(angle), depth * Math.cos(angle)) + facing
      : heading + yawSwing * Math.sin(localTime * 0.28);
  }

  function update(time) {
    const direction = route(time, next);
    const { x: nextX, z: nextZ } = next;
    const localTime = time + phase * 1.17;
    const pulse = Math.sin(localTime * rate);
    clock.value = localTime;
    foot.scale.x = footLength * (1 + stretch * pulse);

    if (floor) {
      const bottom = floor(nextX, nextZ);
      const d = sampleDistance;
      normal.set(floor(nextX - d, nextZ) - floor(nextX + d, nextZ), 2 * d,
        floor(nextX, nextZ - d) - floor(nextX, nextZ + d)).normalize();
      slope.setFromUnitVectors(up, normal);
      yaw.setFromAxisAngle(up, direction);
      pivot.quaternion.copy(slope).multiply(yaw);
      pivot.position.set(nextX, bottom, nextZ).addScaledVector(normal, height * 0.5);
      contact?.follow(nextX, nextZ, direction);
      crawl?.update(time, route);
    } else if (waterline !== undefined) {
      pivot.position.copy(next);
      pivot.rotation.set(0.038 * Math.sin(localTime * 0.88), direction,
        0.044 * Math.sin(localTime * 0.64 + 0.66), "YXZ");
    } else {
      pivot.position.copy(next);
      pivot.rotation.set(0.044 * pulse, direction, roll * Math.sin(localTime * 0.62), "YXZ");
    }
  }

  update(0);
  return update;
}
