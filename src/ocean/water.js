import * as THREE from "three";
import { seabedHeight } from "./habitat.js";

export function addWater(scene, time, viewportHeight) {
  const positions = [];
  const drift = [];
  for (let index = 0; index < 155; index += 1) {
    positions.push((Math.random() - 0.5) * 34, 0.4 + Math.random() * 7.9, 7 - Math.random() * 47);
    drift.push(Math.random(), 0.12 + Math.random() * 0.42, 0.025 + Math.random() ** 3 * 0.15, 0);
  }

  const cracks = [[-3.2, -2.3, 16], [3.2, -5.1, 12], [-5.5, -9.2, 7]];
  for (const [x, z, count] of cracks) {
    const base = seabedHeight(x, z) + 0.55;
    for (let index = 0; index < count; index += 1) {
      positions.push(x + (Math.random() - 0.5) * 0.49, base, z + (Math.random() - 0.5) * 0.35);
      drift.push(
        (index + Math.random()) / count,
        0.32 + Math.random() * 0.43,
        0.035 + Math.random() ** 1.6 * 0.12,
        1,
      );
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("drift", new THREE.Float32BufferAttribute(drift, 4));
  const particles = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms: { waterTime: time, viewportHeight },
    vertexShader: particleVertex,
    fragmentShader: particleFragment,
    transparent: true,
    depthWrite: false,
  }));
  particles.frustumCulled = false;
  particles.renderOrder = 2;
  scene.add(particles);
}

const particleVertex = `
  uniform float waterTime;
  uniform float viewportHeight;
  attribute vec4 drift;
  varying float opacity;
  varying float bubble;

  void main() {
    vec3 p = position;
    bubble = drift.w;
    float rise = 8.0 - position.y;
    if (bubble > 0.5) {
      float age = fract(drift.x + waterTime * drift.y / rise);
      p.y += rise * age;
      p.x += (0.09 + age * 0.23) * sin(age * 10.0 + drift.x * 73.0);
      p.z += (0.05 + age * 0.18) * cos(age * 7.0 + drift.x * 91.0);
      opacity = smoothstep(0.0, 0.07, age) * (1.0 - smoothstep(0.9, 1.0, age));
    } else {
      float phase = drift.x * 49.0 + waterTime * drift.y;
      p.x += 0.88 * sin(phase);
      p.y += 0.41 * cos(phase * 0.65);
      p.z += 0.61 * cos(phase * 0.7);
      opacity = 0.17 + 0.46 * drift.x;
    }

    vec4 eye = modelViewMatrix * vec4(p, 1.0);
    float depth = max(0.4, -eye.z);
    opacity *= (1.0 - smoothstep(20.0, 57.0, depth)) * smoothstep(0.4, 4.0, depth);
    gl_PointSize = clamp(drift.z * viewportHeight * projectionMatrix[1][1] / (2.0 * depth), 1.0, 30.0);
    gl_Position = projectionMatrix * eye;
  }
`;

const particleFragment = `
  varying float opacity;
  varying float bubble;

  void main() {
    vec2 p = 2.0 * (gl_PointCoord - 0.5);
    float radius = length(p);
    float soft = 1.0 - smoothstep(0.09, 1.0, radius);
    float edge = smoothstep(0.56, 0.9, radius) * (1.0 - smoothstep(0.88, 1.0, radius));
    vec2 glintUv = p - vec2(-0.33, -0.39);
    float glint = exp(-11.0 * dot(glintUv, glintUv));
    vec3 color = mix(vec3(0.21, 0.44, 0.43), vec3(0.59, 0.86, 0.82), bubble);
    gl_FragColor = vec4(color, opacity * mix(soft, edge * 0.61 + glint * 0.66 + soft * 0.08, bubble));
    #include <colorspace_fragment>
  }
`;
