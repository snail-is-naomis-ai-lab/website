import * as THREE from "three";

export const inkDuration = 1.95;

export function makeInkCloud(viewHeight, origin) {
  const points = [];
  const currents = [];
  for (let index = 0; index < 38; index += 1) {
    const angle = index * 2.399963;
    const spread = 0.42 + 0.58 * Math.sin(index * 2.71) ** 2;
    points.push(origin.x, origin.y, origin.z);
    currents.push(
      index / 38 * 0.34,
      Math.cos(angle) * spread,
      Math.sin(angle) * spread,
      0.44 + 0.55 * Math.cos(index * 1.72) ** 2,
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute("current", new THREE.Float32BufferAttribute(currents, 4));
  const age = { value: inkDuration };
  const material = new THREE.ShaderMaterial({
    uniforms: { age, viewHeight },
    vertexShader: inkVertex,
    fragmentShader: inkFragment,
    transparent: true,
    depthWrite: false,
  });
  const plume = new THREE.Points(geometry, material);
  plume.frustumCulled = false;
  plume.renderOrder = 8;
  plume.visible = false;

  function setAge(seconds) {
    plume.visible = seconds < inkDuration;
    age.value = seconds;
  }

  return { plume, setAge };
}

const inkVertex = `
  uniform float age;
  uniform float viewHeight;
  attribute vec4 current;
  varying float density;
  varying vec2 eddy;

  void main() {
    float seconds = max(age - current.x, 0.0);
    float spread = 1.0 - exp(-seconds * 2.8);
    vec3 p = position + spread * vec3(-0.56 + current.y * 0.16, -0.12 + current.z * 0.28, 0.18)
      + vec3(-0.065, 0.13, 0.065) * seconds;
    eddy = current.yz;
    density = smoothstep(0.0, 0.14, seconds) * (1.0 - smoothstep(0.48, 1.49, seconds)) * current.w;
    float size = (0.083 + 0.43 * spread + 0.13 * seconds) * (0.64 + current.w * 0.54);
    float scale = length(modelMatrix[0].xyz);
    gl_PointSize = clamp(size * scale * viewHeight * projectionMatrix[1][1] * 0.5, 1.0, 86.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const inkFragment = `
  varying float density;
  varying vec2 eddy;

  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float ripple = sin(p.x * 7.3 + eddy.x * 4.2) * cos(p.y * 8.5 + eddy.y * 5.1);
    float radius = length(p) + ripple * 0.081;
    float billow = 1.0 - smoothstep(0.11, 0.97, radius);
    float rim = smoothstep(0.3, 0.84, radius);
    vec3 color = mix(vec3(0.009, 0.008, 0.029), vec3(0.105, 0.088, 0.252), rim * 0.79);
    gl_FragColor = vec4(color, density * billow * 0.65);
    #include <colorspace_fragment>
  }
`;
