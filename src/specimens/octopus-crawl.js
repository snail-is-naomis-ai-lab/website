import * as THREE from "three";
import { makeOctopusForCrawl } from "./common-octopus.js";

const { clamp, smoothstep, smootherstep } = THREE.MathUtils;
const phases = [0.14, 0.64, 0.39, 0.87, 0.28, 0.73, 0.49, 0.96];

function bindArms(arms) {
  const paths = arms.map(({ curve }) => {
    const points = curve.getSpacedPoints(24);
    const box = new THREE.Box3().setFromPoints(points).expandByScalar(0.32);
    const segments = points.slice(0, -1).map((point, i) => {
      const delta = points[i + 1].clone().sub(point);
      return { point, delta, inverseLength: 1 / delta.lengthSq() };
    });
    return { box, segments };
  });

  return (point, values, offset) => {
    const web = smoothstep(Math.hypot(point.x, point.z - 0.13), 0.43, 0.86);
    if (web === 0 || point.y >= 0.69) return;
    let first = { index: 0, distance: Infinity, t: 0 };
    let second = first;
    for (let index = 0; index < paths.length; index++) {
      const { box, segments } = paths[index];
      if (!box.containsPoint(point)) continue;
      let closest = Infinity;
      let progress = 0;
      for (let i = 0; i < segments.length; i++) {
        const { point: start, delta, inverseLength } = segments[i];
        const x = point.x - start.x;
        const y = point.y - start.y;
        const z = point.z - start.z;
        const u = clamp((x * delta.x + y * delta.y + z * delta.z) * inverseLength, 0, 1);
        const distance = (x - u * delta.x) ** 2 + (y - u * delta.y) ** 2 + (z - u * delta.z) ** 2;
        if (distance < closest) {
          closest = distance;
          progress = (i + u) / segments.length;
        }
      }
      const candidate = { index, distance: closest, t: progress };
      if (closest < first.distance) {
        second = first;
        first = candidate;
      } else if (closest < second.distance) {
        second = candidate;
      }
    }
    if (!Number.isFinite(first.distance)) return;
    const blend = 0.5 + 0.5 * smoothstep(Math.sqrt(second.distance) - Math.sqrt(first.distance), 0, 0.09);
    const strength = web * (1 - smoothstep(point.y, 0.44, 0.69));
    values[offset] = first.index;
    values[offset + 1] = strength * blend * smoothstep(first.t, 0.09, 0.65);
    values[offset + 2] = second.index;
    values[offset + 3] = strength * (1 - blend) * smoothstep(second.t, 0.09, 0.65);
  };
}

function floorTexture(floor, center, range, span) {
  const [x, , z] = center;
  const [width, depth] = range;
  const region = new THREE.Vector4(x - width - span, z - depth - span, 2 * (width + span), 2 * (depth + span));
  const size = 64;
  const heights = new Float32Array(size * size);
  let bottom = Infinity;
  let top = -Infinity;
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const height = floor(region.x + (column + 0.5) / size * region.z, region.y + (row + 0.5) / size * region.w);
      heights[row * size + column] = height;
      bottom = Math.min(bottom, height);
      top = Math.max(top, height);
    }
  }
  const spanY = Math.max(0.01, top - bottom);
  const samples = Uint8Array.from(heights, (height) => Math.round(255 * (height - bottom) / spanY));
  const map = new THREE.DataTexture(samples, size, size, THREE.RedFormat);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return { map, region, heights: new THREE.Vector2(bottom, spanY) };
}

function animateSkin(mesh, uniforms) {
  const material = mesh.material;
  const previousCompile = material.onBeforeCompile.bind(material);
  const previousKey = material.customProgramCacheKey();
  material.customProgramCacheKey = () => previousKey + "octopus-crawl";
  material.onBeforeCompile = (shader, renderer) => {
    previousCompile(shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `
        #include <common>
        attribute vec4 armBinding;
        uniform vec3 armOffsets[8];
        uniform sampler2D crawlFloor;
        uniform vec4 crawlRegion;
        uniform vec2 crawlHeights;
        uniform mat4 crawlToHabitat;
        uniform vec3 crawlUp;
        uniform float crawlMargin;

        vec3 crawlPosition(vec3 p) {
          p += armOffsets[int(armBinding.x)] * armBinding.y + armOffsets[int(armBinding.z)] * armBinding.w;
          if (p.y < 0.48) {
            vec3 local = (crawlToHabitat * vec4(p, 1.0)).xyz;
            vec2 uv = (local.xz - crawlRegion.xy) / crawlRegion.zw;
            float sand = crawlHeights.x + crawlHeights.y * texture2D(crawlFloor, uv).r;
            p += crawlUp * max(0.0, sand + crawlMargin - local.y);
          }
          return p;
        }
      `)
      .replace("#include <begin_vertex>", `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 attached = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          transformed += inverse(mat3(instanceMatrix)) * (crawlPosition(attached) - attached);
        #else
          transformed = crawlPosition(transformed);
        #endif
      `);
  };
  mesh.frustumCulled = false;
}

export function makeOctopusCrawl({ center, range, span, floor, miniature }) {
  const { model, body, suckers, arms } = makeOctopusForCrawl(miniature);
  const binding = bindArms(arms);
  const point = new THREE.Vector3();
  const positions = body.geometry.getAttribute("position");
  const weights = new Float32Array(positions.count * 4);
  for (let i = 0; i < positions.count; i++) binding(point.fromBufferAttribute(positions, i), weights, i * 4);
  body.geometry.setAttribute("armBinding", new THREE.BufferAttribute(weights, 4));
  const cups = new Float32Array(suckers.count * 4);
  for (let i = 0; i < suckers.count; i++) {
    binding(point.fromArray(suckers.instanceMatrix.array, i * 16 + 12), cups, i * 4);
  }
  suckers.geometry.setAttribute("armBinding", new THREE.InstancedBufferAttribute(cups, 4));

  const terrain = floorTexture(floor, center, range, span);
  const armOffsets = arms.map(() => new THREE.Vector3());
  const localUp = new THREE.Vector3();
  const toHabitat = new THREE.Matrix4();
  const uniforms = {
    armOffsets: { value: armOffsets },
    crawlFloor: { value: terrain.map },
    crawlRegion: { value: terrain.region },
    crawlHeights: { value: terrain.heights },
    crawlToHabitat: { value: toHabitat },
    crawlUp: { value: localUp },
    crawlMargin: { value: span * 0.006 },
  };
  animateSkin(body, uniforms);
  animateSkin(suckers, uniforms);

  const contacts = arms.map(({ curve }, i) => curve.getPointAt(0.60 + 0.028 * Math.sin(i * 3.2))
    .add(new THREE.Vector3(0, -0.086, 0)));
  const inverse = new THREE.Matrix4();
  const inverseLinear = new THREE.Matrix3();
  const root = new THREE.Vector3();
  const stride = new THREE.Vector3();
  const destination = new THREE.Vector3();

  function plant(contact, time, route, target) {
    const heading = route(time, root);
    const x = contact.x * model.scale.x + model.position.x;
    const z = contact.z * model.scale.z + model.position.z;
    const nextX = root.x + x * Math.cos(heading) + z * Math.sin(heading);
    const nextZ = root.z + z * Math.cos(heading) - x * Math.sin(heading);
    target.set(nextX, floor(nextX, nextZ) + span * 0.009, nextZ);
  }

  function update(time, route) {
    model.parent.updateMatrix();
    model.updateMatrix();
    toHabitat.multiplyMatrices(model.parent.matrix, model.matrix);
    inverse.copy(toHabitat).invert();
    localUp.set(0, 1, 0).applyMatrix3(inverseLinear.setFromMatrix4(inverse));
    for (let i = 0; i < contacts.length; i++) {
      const duration = 3.28 + 0.27 * Math.sin(i * 3.8);
      const fraction = ((time / duration + phases[i]) % 1 + 1) % 1;
      const swing = clamp((fraction - 0.61) / 0.39, 0, 1);
      const plantedAt = time + (0.32 - fraction) * duration;
      plant(contacts[i], plantedAt, route, stride);
      if (swing > 0) {
        plant(contacts[i], plantedAt + duration, route, destination);
        stride.lerp(destination, smootherstep(swing, 0, 1));
        stride.y = floor(stride.x, stride.z) + span * (0.009 + 0.048 * Math.sin(Math.PI * swing) ** 2);
      }
      armOffsets[i].copy(stride).applyMatrix4(inverse).sub(contacts[i]).clampLength(0, 0.43);
    }
  }

  return { model, update };
}
