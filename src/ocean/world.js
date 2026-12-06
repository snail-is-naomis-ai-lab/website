import * as THREE from "three";

export const surfaceHeight = 8.1;

export function addWorld(scene, time, aspect) {
  scene.fog = new THREE.FogExp2(0x20576a, 0.029);

  const screen = new THREE.PlaneGeometry(2, 2);
  const atmosphere = new THREE.Mesh(screen, new THREE.ShaderMaterial({
    uniforms: { waterTime: time, aspect },
    vertexShader: screenVertex,
    fragmentShader: atmosphereFragment,
    depthTest: false,
    depthWrite: false,
  }));
  atmosphere.frustumCulled = false;
  atmosphere.renderOrder = -10;
  scene.add(atmosphere);

  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(165, 165),
    new THREE.ShaderMaterial({
      uniforms: { waterTime: time },
      vertexShader: surfaceVertex,
      fragmentShader: surfaceFragment,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.set(0, surfaceHeight, -25);
  surface.renderOrder = -5;
  scene.add(surface);

  const shade = new THREE.Mesh(screen, new THREE.ShaderMaterial({
    vertexShader: screenVertex,
    fragmentShader: vignetteFragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  }));
  shade.frustumCulled = false;
  shade.renderOrder = 20;
  scene.add(shade);
}

const screenVertex = `
  varying vec2 screenUv;

  void main() {
    screenUv = uv;
    gl_Position = vec4(position.xy, 0.999, 1.0);
  }
`;

const atmosphereFragment = `
  uniform float waterTime;
  uniform float aspect;
  varying vec2 screenUv;

  void main() {
    vec2 uv = screenUv;
    vec2 p = vec2((uv.x - 0.5) * max(aspect, 0.72), uv.y);
    vec2 light = p - vec2(-0.30, 1.13);
    float bloom = exp(-1.9 * dot(light, light));
    float depth = smoothstep(0.05, 1.0, uv.y);
    vec3 color = mix(vec3(0.007, 0.037, 0.064), vec3(0.023, 0.119, 0.159), depth);
    color += vec3(0.038, 0.151, 0.145) * bloom;

    float rayAngle = p.x / (1.6 - 0.63 * p.y) + p.y * 0.27;
    float broad = sin(rayAngle * 15.0 + 0.52 * sin(rayAngle * 5.0 - 0.25 * waterTime));
    float narrow = sin(rayAngle * 33.0 + 0.68 * sin(rayAngle * 13.0 + 0.16 * waterTime));
    float rays = pow(0.5 + 0.5 * broad, 5.0) + 0.28 * pow(0.5 + 0.5 * narrow, 8.0);
    rays *= smoothstep(0.22, 0.95, uv.y) * bloom;
    color += vec3(0.036, 0.085, 0.076) * rays;

    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    color += (grain - 0.5) * 0.0026;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

const surfaceVertex = `
  varying vec3 waterPoint;

  void main() {
    waterPoint = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const surfaceFragment = `
  uniform float waterTime;
  varying vec3 waterPoint;

  void main() {
    vec2 p = waterPoint.xz * 0.68;
    float ripple = sin(p.x * 1.17 + p.y * 1.72 + sin(p.y * 1.11 + waterTime * 0.64) * 1.16);
    ripple *= sin(p.y * 2.21 - p.x * 1.31 + sin(p.x * 1.6 - waterTime * 0.41));
    float crest = pow(0.5 + 0.5 * ripple, 9.0);
    float distanceToEye = length(waterPoint - cameraPosition);
    float clarity = 1.0 - smoothstep(13.0, 45.0, distanceToEye);
    vec3 color = mix(vec3(0.035, 0.152, 0.188), vec3(0.31, 0.61, 0.56), crest * 0.83);
    gl_FragColor = vec4(color, clarity * (0.10 + 0.31 * crest));
    #include <colorspace_fragment>
  }
`;

const vignetteFragment = `
  varying vec2 screenUv;

  void main() {
    float base = 1.0 - smoothstep(-0.04, 0.34, screenUv.y);
    float side = pow(abs(screenUv.x * 2.0 - 1.0), 3.0);
    float edge = side * (0.09 + 0.16 * (1.0 - screenUv.y));
    gl_FragColor = vec4(vec3(0.002, 0.014, 0.028), min(0.95, base * 0.93 + edge));
    #include <colorspace_fragment>
  }
`;
