import * as THREE from 'three';

const tau = Math.PI * 2;

// Everything outside the playable blocks is static scenery. Its colours already
// include distance haze, so the map's short-range fog can stay on the streets.
export function createYoyleLandscape(group) {
  const landscape = new THREE.Group();
  landscape.name = 'Yoyle Valley';
  group.add(landscape);

  let seed = 84079;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  addSunset(landscape, random);
  const forest = [];
  addMountains(landscape, random, forest);
  const pines = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 4),
    new THREE.MeshBasicMaterial({ fog: false }), forest.length);
  const pose = new THREE.Matrix4();
  forest.forEach(([x,y,z,w,h,d,color],i) => {
    pines.setMatrixAt(i,pose.makeScale(w,h,d).setPosition(x,y,z));
    pines.setColorAt(i,color);
  });
  landscape.add(pines);
  return landscape;
}

function addSunset(group, random) {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 ray;
        void main() {
          ray = position;
          vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
          gl_Position = clip.xyww;
        }
      `,
      fragmentShader: `
        varying vec3 ray;
        void main() {
          vec3 d = normalize(ray);
          float sun = length(d - normalize(vec3(-0.44, 0.285, -1.0)));
          vec3 color = mix(vec3(1.0, 0.46, 0.2), vec3(1.0, 0.76, 0.095),
                           smoothstep(-0.08, 0.23, d.y));
          color = mix(color, vec3(1.0, 0.51, 0.04), smoothstep(0.27, 0.97, d.y));
          color += vec3(0.0, 0.22, 0.34) * exp(-sun * 5.0);
          color += vec3(0.0, 0.17, 0.51) * exp(-abs(sun - 0.058) * 63.0);
          color = mix(vec3(1.0, 1.0, 0.86), color, smoothstep(0.057, 0.059, sun));
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  sky.name = 'Honey sky';
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  group.add(sky);

  // A single batch of hand-shaped, softly scalloped clouds and scattered lights.
  const discs = [];
  function disc(angle, height, width, radius, color, depth = 1130) {
    const pose = new THREE.Object3D();
    pose.position.set(Math.sin(angle) * depth, height, -Math.cos(angle) * depth);
    pose.rotation.y = -angle;
    pose.scale.set(width, radius, 1);
    pose.updateMatrix();
    discs.push([pose.matrix, color]);
  }
  for (let i = 0; i < 14; i++) {
    const angle = tau * (i + 0.45 + random() * 0.3) / 14;
    if (Math.abs(angle - (tau - 0.415)) < 0.22) continue;
    const height = 230 + random() * 230;
    const size = 0.45 + random() * 0.85;
    const puffs = [[0, 0, 105, 15], [-64, 12, 32, 26], [-24, 25, 47, 48],
      [22, 20, 33, 31], [60, 13, 29, 24], [88, 5, 23, 12]];
    for (const [x, y, w, h] of puffs) {
      disc(angle + x * size / 1130, height + y * size, w * size, h * size, 0xfff9d1);
      disc(angle + x * size / 1130, height + (y - 6) * size, w * size, h * size, 0xffdc88, 1140);
    }
  }
  for (let i = 0; i < 375; i++) {
    const a = random() * tau;
    const y = 120 + random() ** 1.7 * 780;
    const size = 0.7 + random() ** 3 * 3;
    disc(a, y, size, size, 0xfffbd2);
    if (i % 11 === 0) {
      disc(a, y, 1.3, 8, 0xfffbd2);
      disc(a, y, 6, 1, 0xfffbd2);
    }
  }
  const clouds = new THREE.InstancedMesh(
    new THREE.CircleGeometry(1, 16),
    new THREE.MeshBasicMaterial({ fog: false }),
    discs.length,
  );
  clouds.name = 'Cream clouds and glints';
  discs.forEach(([matrix, color], i) => {
    clouds.setMatrixAt(i, matrix);
    clouds.setColorAt(i, new THREE.Color(color));
  });
  group.add(clouds);
}

function addMountains(group, random, forest) {
  // Periodic ridges close around the entire city, including the view behind spawn.
  const segments = 192;
  const terrain = [];
  const colors = [];
  const triangle = [];
  const ridgeColors = [
    [0xc1758d, 0xda849a, 0xcd8d8a, 0x9c9451, 0x91904a, 0xad9e50],
    [0xe89786, 0xe29e83, 0xeab080, 0xd7ae6d, 0xcfa35a, 0xeeb975],
  ];
  for (const [layer, palette] of ridgeColors.entries()) {
    const base = terrain.length / 3;
    const bands = [0, 0.28, 0.53, 0.74, 0.91, 1];
    for (let i = 0; i < segments; i++) {
      const a = i / segments * tau;
      const t = a + layer * 2.1;
      const distance = 475 + layer * 172 + 43 * Math.sin(t * 3) + 22 * Math.cos(t * 6);
      const summit = 137 + 65 * layer + 45 * Math.sin(4 * t - 1.5) + 21 * Math.sin(8 * t)
        + 12 * Math.sin(17 * t + 1) + random() * 10;
      for (const [j, fraction] of bands.entries()) {
        const pct = fraction + (j === 0 || j === 5 ? 0 : (random() - 0.5) * 0.1);
        const r = distance + fraction * 262 + random() * 12;
        const y = -12 + pct * (summit + 12);
        terrain.push(Math.sin(a) * r, y, -Math.cos(a) * r);
        const color = new THREE.Color(palette[j]).multiplyScalar(0.88 + random() * 0.19);
        colors.push(color.r, color.g, color.b);
        if (j > 0) {
          const v = base + i * bands.length + j;
          const next = base + (i + 1) % segments * bands.length + j;
          triangle.push(v - 1, next - 1, v, v, next - 1, next);
        }
      }
    }
  }
  // Place clumps of pines directly on the slope triangles.
  for (let k = 0; k < segments * 10 * 3; k += 3) {
    if (random() > 0.35 || terrain[3 * triangle[k] + 1] > 105) continue;
    const verts = triangle.slice(k, k + 3).map(idx => new THREE.Vector3().fromArray(terrain, idx * 3));
    const patch = new THREE.Triangle(...verts);
    const midpoint = patch.getMidpoint(new THREE.Vector3());
    for (let i = 0; i < 8; i++) {
      const tree = midpoint.clone().lerp(verts[i % 3], random()).lerp(verts[(i + 1) % 3], random());
      if (tree.y < 0) continue;
      const radius = 4 + random() * 5;
      forest.push([tree.x, tree.y + radius * 0.8, tree.z, radius, radius * 3, radius,
        new THREE.Color(0x254333).lerp(new THREE.Color(0x98984e), random() * 0.47)]);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(terrain, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(triangle);
  const slopes = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide, vertexColors: true, fog: false,
  }));
  slopes.name = 'Mauve foothills';
  group.add(slopes);
}
