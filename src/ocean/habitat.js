import * as THREE from "three";

export const sandClearing = { x: 0.20, z: -0.62, width: 2.14, depth: 1.84 };

function mound(x, z, centerX, centerZ, width, depth) {
  return Math.exp(-(((x - centerX) / width) ** 2 + ((z - centerZ) / depth) ** 2));
}

export function seabedHeight(x, z) {
  const descent = 2.5 * THREE.MathUtils.smoothstep(-z, 4, 34);
  const ledge = 0.67 * mound(x, z, -1.2, -3.4, 5.2, 4.2);
  const leftBank = 1.2 * mound(x, z, -9.2, -12, 5.4, 13);
  const rightBank = 0.86 * mound(x, z, 10.1, -7.7, 4.6, 12);
  const sand = 0.09 * Math.sin(1.24 * z + x * 0.45) + 0.07 * Math.cos(1.3 * x - z * 0.66);
  return -0.47 - descent + ledge + leftBank + rightBank + sand;
}

export function addHabitat(scene, time) {
  const random = seededRandom(419);
  addSeabed(scene, time);
  const crabPerches = addReef(scene, time, random);
  addPebbles(scene, time, random);
  addSeaweed(scene, time, random);
  return crabPerches;
}

function crabPerch(rock, offsetX, offsetZ, halfSpan = 0.22) {
  rock.updateMatrixWorld();
  const ray = new THREE.Raycaster();
  ray.ray.direction.set(0, -1, 0);
  const rayHeight = rock.position.y + rock.scale.y * 2;

  function height(x, z) {
    ray.ray.origin.set(x, rayHeight, z);
    return ray.intersectObject(rock)[0]?.point.y ?? seabedHeight(x, z);
  }

  return { x: rock.position.x + offsetX, z: rock.position.z + offsetZ, halfSpan, height };
}

function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function addSeabed(scene, time) {
  const geometry = new THREE.PlaneGeometry(116, 125, 205, 220);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -32);
  const positions = geometry.attributes.position;
  const shades = [];
  const shoal = new THREE.Color(0xbbb49a);
  const basin = new THREE.Color(0x587b78);
  const color = new THREE.Color();
  for (let vertex = 0; vertex < positions.count; vertex += 1) {
    const x = positions.getX(vertex);
    const z = positions.getZ(vertex);
    positions.setY(vertex, seabedHeight(x, z));
    const silt = THREE.MathUtils.smoothstep(-z, 4, 28);
    const grains = 0.05 * Math.sin(x * 3.7 + z * 4.7) + 0.07 * Math.cos(x * 0.78 - z * 0.71);
    color.copy(shoal).lerp(basin, THREE.MathUtils.clamp(silt + grains, 0, 1));
    shades.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  geometry.computeVertexNormals();

  const material = underwaterMaterial({ vertexColors: true, roughness: 0.94 }, time, "sand");
  const surface = new THREE.Mesh(geometry, material);
  surface.receiveShadow = true;
  scene.add(surface);
}

function addReef(scene, time, random) {
  const stone = underwaterMaterial({ vertexColors: true, roughness: 0.88 }, time, "stone");
  const middleLeft = [-4.5, -1.5, 1.75, 1.02, 1.28];
  const innerLeft = [-2.35, -1.35, 0.71, 0.36, 0.58];
  const outcrops = [
    // The foreground is a gently sloping shelf with open sand through its center.
    middleLeft,
    [-3.18, -3.15, 1.85, 0.55, 1.15],
    [-4.95, -3.74, 1.62, 1.48, 1.4],
    [-2.1, -3.9, 1.65, 0.72, 1.08],
    [-1.05, -4.93, 1.5, 0.42, 1.06],
    [-3.9, -4.93, 1.6, 0.85, 1.2],
    [-4.84, -0.07, 0.95, 0.44, 0.8],
    innerLeft,
    [3.45, -3.83, 1.48, 0.61, 0.93],
    [4.78, -5.27, 1.6, 1.1, 1.25],
    [3.07, -5.84, 1.3, 0.71, 0.94],
    [5.47, -2.34, 1.32, 0.89, 1.16],
    [4.38, -1.28, 0.86, 0.48, 0.63],
    [2.84, -1.18, 0.55, 0.3, 0.39],
    [1.63, -5.04, 0.76, 0.29, 0.55],
    [-6.9, 2.5, 1.85, 0.79, 1.3],
    [7, 2.2, 1.6, 0.87, 1.1],
    // Distant formations leave a passage behind the shelf.
    [-8, -10.2, 2.5, 1.7, 2.4],
    [-5.9, -13.7, 2.5, 1.65, 2.06],
    [-10.1, -16.8, 3.25, 2.9, 3.1],
    [-7.3, -20.6, 3.25, 2.7, 2.65],
    [-6.55, -25.4, 3.04, 2.05, 2.8],
    [8.1, -10.9, 2.52, 1.45, 2.1],
    [7.45, -16.5, 3.1, 2.65, 2.85],
    [5.86, -22.1, 2.7, 1.59, 3.1],
    [11.8, -21.1, 4.8, 3.35, 4.53],
    [7.3, -27.4, 4.5, 3.2, 4.2],
    [-13.6, -43, 8.7, 3.1, 9.3],
    [18, -41, 8.7, 5.9, 10.5],
  ];

  const crabPerches = {};
  for (const outcrop of outcrops) {
    const [x, z, width, height, depth] = outcrop;
    const rock = new THREE.Mesh(rockGeometry(random), stone);
    rock.position.set(x, seabedHeight(x, z) + height * 0.43, z);
    rock.scale.set(width, height, depth);
    rock.rotation.set((random() - 0.5) * 0.3, random() * Math.PI, (random() - 0.5) * 0.25);
    rock.castShadow = z > -14;
    rock.receiveShadow = true;
    scene.add(rock);
    if (outcrop === middleLeft) crabPerches.foreground = crabPerch(rock, 0.45, 0.14);
    if (outcrop === innerLeft) crabPerches.reef = crabPerch(rock, 0.20, -0.16, 0.16);
  }
  return crabPerches;
}

function rockGeometry(random) {
  const geometry = new THREE.IcosahedronGeometry(1, 5);
  const positions = geometry.attributes.position;
  const colors = [];
  const seed = random() * 23;
  const dark = new THREE.Color(0x354f54);
  const light = new THREE.Color(random() > 0.54 ? 0x8b9380 : 0x6c867b);
  const color = new THREE.Color();
  for (let vertex = 0; vertex < positions.count; vertex += 1) {
    const x = positions.getX(vertex);
    const y = positions.getY(vertex);
    const z = positions.getZ(vertex);
    const relief = Math.sin(3.9 * x + 2.2 * y + seed) * Math.cos(4.2 * z + seed * 0.71);
    const chips = Math.cos(9.1 * y + 4.3 * z + seed) * Math.cos(8.6 * x + z);
    const radius = 0.92 + relief * 0.19 + chips * 0.038;
    const layers = Math.sin(y * 11.9 + x * 2.4 - z * 1.2 + seed);
    positions.setXYZ(vertex, x * radius, Math.sign(y) * Math.abs(y) ** 0.71 * radius, z * radius);
    color.copy(dark).lerp(light, THREE.MathUtils.clamp(
      0.41 + y * 0.22 + relief * 0.19 + layers * 0.1, 0, 1,
    ));
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function addPebbles(scene, time, random) {
  const count = 192;
  const gravel = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 2),
    underwaterMaterial({ roughness: 0.91 }, time, "stone"),
    count,
  );
  const pebble = new THREE.Object3D();
  const light = new THREE.Color(0xa8a58d);
  const dark = new THREE.Color(0x466768);
  const color = new THREE.Color();
  let stone = 0;
  for (let index = 0; index < count; index += 1) {
    const x = (random() - 0.5) * 17.5;
    const z = 4 - random() * 18;
    const radius = 0.028 + 0.28 * random() ** 3.8;
    pebble.position.set(x, seabedHeight(x, z) + radius * 0.24, z);
    pebble.scale.set(radius * 1.4, radius * 0.62, radius);
    pebble.rotation.set(random() * 0.4, random() * Math.PI, 0);
    const shade = random();
    const clearSand = ((x - sandClearing.x) / sandClearing.width) ** 2
      + ((z - sandClearing.z) / sandClearing.depth) ** 2 < 1;
    if (clearSand) continue;
    pebble.updateMatrix();
    gravel.setMatrixAt(stone, pebble.matrix);
    gravel.setColorAt(stone, color.copy(dark).lerp(light, shade));
    stone++;
  }
  gravel.count = stone;
  gravel.receiveShadow = true;
  scene.add(gravel);
}

function addSeaweed(scene, time, random) {
  const beds = [
    [-6.9, 2.03, 4.4, 0.29, 14],
    [-5.93, -0.45, 3.42, 0.24, 14],
    [-4.63, -3.05, 3.1, 0.23, 18],
    [-3.08, -4.22, 2.03, 0.115, 13],
    [-2.43, -5.85, 1.59, 0.13, 14],
    [-4.97, -6.13, 2.72, 0.19, 13],
    [6.81, 0.79, 3.78, 0.25, 12],
    [5.65, -1.86, 2.94, 0.21, 14],
    [3.75, -4.04, 2.58, 0.195, 15],
    [2.37, -5.75, 1.18, 0.095, 12],
    [5.26, -6.82, 2.85, 0.19, 17],
    [-1.72, -7.61, 1.08, 0.085, 9],
    [1.01, -9.12, 0.86, 0.08, 10],
    [-6.12, -12.24, 3.6, 0.21, 12],
    [7.15, -15.3, 4.35, 0.26, 14],
    [-8.84, -17.9, 4.1, 0.28, 16],
    [0.64, -21, 2.79, 0.2, 13],
    [4.1, -25, 2.87, 0.23, 11],
  ];
  const positions = [];
  const colors = [];
  const bends = [];
  const indices = [];
  const segments = 21;
  const root = new THREE.Color(0x143f3e);
  const tips = [0x59906f, 0x7e9a65, 0x3c8d7d, 0xa29650, 0x4e8271].map((value) => new THREE.Color(value));
  const color = new THREE.Color();

  for (const [x, z, scale, width, count] of beds) {
    const y = seabedHeight(x, z) - 0.04;
    for (let leaf = 0; leaf < count; leaf += 1) {
      const start = positions.length / 3;
      const angle = random() * Math.PI * 2;
      const ax = Math.cos(angle);
      const az = Math.sin(angle);
      const reach = 0.61 + random() * 1.19;
      const height = scale * (0.46 + random() * 0.57);
      const leafWidth = width * (0.48 + random() * 0.6);
      const twist = random() * 8.5;
      const tip = tips[Math.floor(random() * tips.length)];
      const originX = x + (random() - 0.5) * 0.62;
      const originZ = z + (random() - 0.5) * 0.55;
      for (let row = 0; row <= segments; row += 1) {
        const t = row / segments;
        const bend = t ** 1.72 * reach;
        const ribbon = Math.sin(t * Math.PI) ** 0.76;
        const bladeWidth = leafWidth * (0.024 + ribbon * (0.91 + 0.18 * Math.sin(t * 15.5 + twist)));
        const bladeX = originX + bend * ax + t * t * 0.44;
        const bladeZ = originZ + bend * az;
        const bladeY = y + height * t - 0.19 * reach * t ** 3.3;
        for (const side of [-1, 0, 1]) {
          const rib = 1 - Math.abs(side);
          positions.push(
            bladeX + bladeWidth * (-az * side + ax * rib * 0.28),
            bladeY + side * bladeWidth * 0.51 * Math.sin(t * 4.1 + twist),
            bladeZ + bladeWidth * (ax * side + az * rib * 0.28),
          );
          bends.push(t ** 1.6 * Math.min(1.2, height * 0.55));
          color.copy(root).lerp(tip, 0.12 + 0.42 * t + 0.15 * rib + 0.14 * ribbon);
          colors.push(color.r, color.g, color.b);
        }
        if (row > 0) {
          const a = start + (row - 1) * 3;
          const b = a + 3;
          indices.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
        }
      }
    }
  }

  const blades = new THREE.BufferGeometry();
  blades.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  blades.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  blades.setAttribute("bend", new THREE.Float32BufferAttribute(bends, 1));
  blades.setIndex(indices);
  blades.computeVertexNormals();
  const leaves = underwaterMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.71 }, time, "leaf");
  const seaweed = new THREE.Mesh(blades, leaves);
  seaweed.receiveShadow = true;
  scene.add(seaweed);
}

function underwaterMaterial(parameters, time, kind) {
  const material = new THREE.MeshStandardMaterial(parameters);
  material.customProgramCacheKey = () => kind;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.waterTime = time;
    const motion = kind === "leaf" ? "attribute float bend;\n" : "";
    const shift = kind === "leaf" ? `
      transformed.x += bend * 0.28 * sin(waterTime * 0.85 + position.z * 0.88 + position.y);
      transformed.z += bend * 0.17 * cos(waterTime * 0.67 + position.x * 0.93);
    ` : "";
    shader.vertexShader = "varying vec3 waterPosition;\nuniform float waterTime;\n"
      + motion + shader.vertexShader.replace("#include <project_vertex>", shift + `
        vec4 seaPoint = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          seaPoint = instanceMatrix * seaPoint;
        #endif
        waterPosition = (modelMatrix * seaPoint).xyz;
        #include <project_vertex>
      `);

    const grain = kind === "sand" ? `
      float ripples = sin(waterPosition.z * 14.0 + waterPosition.x * 4.3 + sin(waterPosition.x * 1.51) * 2.2);
      float silt = fract(sin(dot(waterPosition.xz * 187.1, vec2(12.9898, 78.233))) * 43758.5453);
      diffuseColor.rgb *= 0.9 + 0.13 * silt + 0.064 * ripples;
    ` : "";
    shader.fragmentShader = "varying vec3 waterPosition;\nuniform float waterTime;\n"
      + shader.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + grain)
        .replace("#include <opaque_fragment>", `
          vec2 p = waterPosition.xz * 1.81 + waterPosition.y * vec2(0.42, 0.31);
          float ripplesX = abs(sin(p.x + 0.78 * sin(p.y * 1.23 + waterTime * 0.53)));
          float ripplesZ = abs(sin(p.y * 1.21 + 0.91 * cos(p.x - waterTime * 0.47)));
          float lace = max(pow(1.0 - ripplesX, 15.0), pow(1.0 - ripplesZ, 17.0));
          float attenuation = 1.0 - smoothstep(2.0, 31.0, -waterPosition.z);
          float veining = lace * (0.61 + 0.39 * cos(p.x * 2.2 - p.y * 1.7)) * attenuation;
          outgoingLight += vec3(0.38, 0.66, 0.55) * diffuseColor.rgb * veining * 0.44;
          #include <opaque_fragment>
        `);
  };
  return material;
}
