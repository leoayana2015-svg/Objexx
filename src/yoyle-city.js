import { createTreeField, releaseInstances } from './loose-trees.js';
import * as THREE from 'three';
import { createPlazas } from './yoyle-plazas.js';
import { createYoyleLandscape } from './yoyle-landscape.js';
import { createYoyleTower } from './yoyle-tower.js';
import { createYoyleStadium } from './yoyle-stadium.js';
import { createYoyleMuseum } from './yoyle-museum.js';
import { art, imageMap, createFacades } from './yoyle-surfaces.js';
import { createBakery } from './yoyle-bakery.js';
import { createHotel } from './yoyle-hotel.js';
import { createFleet } from './yoyle-vans.js';
import { createPoolWater } from './pool-water.js';
import { createYoyleStreets } from './yoyle-streets.js';
import { BLOCK, ROAD_WIDTH, readYoylePlan } from './yoyle-plan.js';

const bushSize = { width: 2.6, height: 1.95, depth: 2.4 };

function isYoyleBush(type, roof) {
  return type === 4 && roof >= 10 && roof < 13;
}

const treeScale = height => THREE.MathUtils.clamp(height / 8, 0.75, 1.7);

// Keep the head, light and overhead crossbar out of the driving footprint.
// These are the actual shafts, shared by the instanced meshes and collisions.
const postStyles = {
  6: { width: .17, height: 4.9, color: 0x3c3946 },
  7: { width: .12, height: 4.9, color: 0x69586b },
  8: { width: .21, height: 8.4, color: 0x684339 },
};

export function streetPosts(key, tile, hotel) {
  const posts = [];
  if (key === 0) return posts; // Open tower plaza.
  for (const { x, z, type, roof } of tile.props) {
    const style = postStyles[type];
    if (!style) continue;
    // The hotel sign and entrance replace a telephone pole in the sketch.
    if (type === 8 && Math.abs(z - hotel.z) < hotel.d / 2 && Math.abs(x - hotel.x) < hotel.w / 2 + 3) continue;
    const half = style.width / 2;
    const inside = b => Math.abs(x - b.x) < b.w / 2 + half && Math.abs(z - b.z) < b.d / 2 + half;
    if (tile.buildings.some(inside) || tile.pools.some(inside)) continue;
    // A post inside a tree trunk or berry bush would stop a van through
    // the foliage before the tree could fall or the bush could flatten.
    if (tile.props.some(p => {
      if (p.type !== 4) return false;
      const radius = isYoyleBush(p.type, p.roof) ? bushSize.width / 2 : .18 * treeScale(p.height);
      return Math.abs(x - p.x) < half + radius && Math.abs(z - p.z) < half + radius;
    })) continue;
    // Leave a walkable gap between adjoining posts and flag bases.
    const crowded = b => Math.abs(x - b.x) < 1.1 + b.halfX + half && Math.abs(z - b.z) < 1.1 + b.halfZ + half;
    if (tile.flags.some(crowded) || posts.some(crowded)) continue;
    posts.push({ x, z, type, roof, height: style.height, halfX: half, halfZ: half, rotation: 0 });
  }
  return posts;
}

export function createYoyleCity(group, data, images) {
  const plan = readYoylePlan(data);
  const updatePoolDetails = createYoyleStreets(group, plan, images);
  const updatePlazas = createPlazas(group, plan.plazas);
  const water = createPoolWater(group, plan.parks.filter(park => park.pool));
  const hotel = createHotel(group, plan.hotel);
  const fleet = createFleet(group, plan);
  const bakery = createBakery(group, plan.bakery);
  const landscape = createYoyleLandscape(group);
  const tower = createYoyleTower(group);
  const stadium = createYoyleStadium(group, plan.stadium);
  const museum = createYoyleMuseum(group, plan.museum.x, plan.museum.z);
  const updateShadows = createContactShadows(group, plan.stadium);
  const colliders = [...bakery.colliders, ...tower.colliders, ...stadium.colliders, ...museum.colliders];
  for (const { x, z, w, d } of plan.banks)
    colliders.push({ x, z, halfX: w / 2, halfZ: d / 2, height: 0, rotation: 0 });
  colliders.push({ ...plan.fountain, halfX: 5.6, halfZ: 5.6, height: 1, rotation: 0 });
  // Keep a local collision list independent of render detail. The van and the
  // camera can reach neighbouring blocks even when standing outside a city lot.
  for (const [key, tile] of plan.tiles) {
    tile.solids = tile.buildings.filter(b => b !== plan.bakery).map(({ x, z, w, d, height }) => ({
      x,
      z,
      height,
      halfX: w / 2,
      halfZ: d / 2,
      rotation: 0,
    }));
    tile.posts = streetPosts(key, tile, plan.hotel);
    tile.solids.push(...tile.flags, ...tile.posts);
    if (tile.plaza) tile.solids.push(...tile.plaza.objects);
    // The tower plaza omits its street props. Elsewhere a bush stays solid
    // even as berry detail changes. A square footprint covers every rotation.
    if (key !== 0) {
      const radius = bushSize.width / 2;
      for (const prop of tile.props) {
        const { type, roof, x, z } = prop;
        if (isYoyleBush(type, roof)) {
          tile.solids.push({ bush: prop, x, z, halfX: radius, halfZ: radius, height: bushSize.height, rotation: 0 });
        }
      }
    }
    // Only the inner 80% of the pool is water. Keep its tile border walkable.
    for (const pool of tile.pools) {
      const { x, z, w, d } = pool;
      tile.solids.push({ x, z, halfX: w * 0.4, halfZ: d * 0.4, rotation: 0, height: 0, pool });
    }
  }
  const nearby = [];
  const trees = createTreeField(nearby, 'yoyle');
  let treeSlots, localX, localZ;
  function updateLocalColliders(i, j) {
    nearby.length = 0;
    nearby.push(...colliders);
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const cell = plan.tiles.get(i + dx + 300 * (j + dz));
        if (cell) nearby.push(...cell.solids);
      }
  }
  let seed = 23589;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = (options) => options[Math.floor(random() * options.length)];
  const turn = Math.PI / 2;

  const batches = new Map();
  const transform = new THREE.Object3D();
  const mat = new THREE.MeshLambertMaterial({ flatShading: true });
  const paint = new THREE.MeshBasicMaterial();
  const cube = new THREE.BoxGeometry();
  const globe = new THREE.IcosahedronGeometry(0.5, 0);
  const crown = new THREE.IcosahedronGeometry(0.5, 1);
  const spire = new THREE.ConeGeometry(0.5, 1, 7);
  const pyramid = new THREE.ConeGeometry(0.7071, 1, 4).rotateY(turn / 2);
  const drum = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  const cloth = new THREE.PlaneGeometry(1, 1, 20, 5);
  const flag = flagMaterial(images['flag.png']);
  const updateFacades = createFacades(group, images, BLOCK);
  const buildings = [];
  const hip = new THREE.CylinderGeometry(0.34, 0.7071, 1, 4).rotateY(turn / 2);
  const crossSection = new THREE.Shape();
  crossSection.moveTo(-0.5, 0);
  crossSection.lineTo(0, 1);
  crossSection.lineTo(0.5, 0);
  crossSection.closePath();
  const gable = new THREE.ExtrudeGeometry(crossSection, { depth: 1, bevelEnabled: false }).translate(
    0,
    0,
    -0.5,
  );

  // Instances share fixed buffers across city blocks. Only refresh when crossing
  // a street. The furthest ring of buildings is already hidden in the haze.
  const tint = new THREE.Color();
  function instance(geometry, material, x, y, z, w, h, d, color, angle = 0, tilt = 0, pitch = 0) {
    const key = geometry.id + '/' + material.id;
    let batch = batches.get(key);
    if (!batch || batch.count === batch.instanceMatrix.count) {
      const mesh = new THREE.InstancedMesh(geometry, material, batch ? batch.count * 2 : 256);
      mesh.frustumCulled = false;
      mesh.count = 0;
      if (batch) {
        mesh.instanceMatrix.array.set(batch.instanceMatrix.array);
        mesh.setColorAt(0, tint);
        mesh.instanceColor.array.set(batch.instanceColor.array);
        mesh.count = batch.count;
        group.remove(batch);
        batch.dispose();
      }
      group.add(mesh);
      batch = mesh;
      batches.set(key, mesh);
    }
    transform.position.set(x, y, z);
    transform.rotation.set(pitch, angle, tilt, 'YXZ');
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    if (treeSlots) treeSlots.push({ key, index: batch.count, shadow: material === shade });
    batch.setMatrixAt(batch.count, transform.matrix);
    batch.setColorAt(batch.count++, tint.set(color));
  }
  const box = (...args) => instance(cube, mat, ...args);
  const shade = new THREE.MeshBasicMaterial({
    color: 0x160a28,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const footprint = new THREE.PlaneGeometry(1, 1).rotateX(-turn);
  function shadow(x, z, w, d) {
    instance(footprint, shade, x, 0.016, z, w, 1, d, 0xffffff);
  }
  function tree(x, z, type, scale = 1, foliage) {
    const tall = type === 0;
    const h = (tall ? 7 : 5) * scale;
    // Consume the same random choices even when a previous impact left a gap.
    const color = tall ? 0 : foliage ?? (type === 1
      ? pick([0xffaed0, 0xe888b8, 0xffc2cb, 0xf492b0])
      : pick([0x82b951, 0x259760, 0x39835e, 0x68b52e]));
    const w = tall ? 5 * scale : scale * (4.8 + random() * 2.2);
    if (trees.gone(x, z)) return;
    if (Math.abs(x - localX) < 1.5 * BLOCK && Math.abs(z - localZ) < 1.5 * BLOCK) {
      const slots = treeSlots = [];
      trees.plant(x, z, .18 * scale, tall ? h * .55 : h + .65, w * .49,
        () => releaseInstances(group, x, z, slots, key => batches.get(key)));
    }
    box(x, h / 2, z, 0.36 * scale, h, 0.36 * scale, 0x634339);
    if (tall) {
      for (let i = 0; i < 3; i++) {
        const size = (5 - i) * scale;
        instance(spire, mat, x, h * (.55 + i * .27), z, size, h * .8, size, [0x214b49, 0x316a54, 0x42795b][i]);
      }
    } else {
      instance(crown, mat, x, h + .65, z, w, w * .97, w, color);
    }
    shadow(x + 0.8, z + 1, 2.3, 3.4);
    treeSlots = null;
  }

  // Save instance slots instead of mesh references. The batch can grow
  // while a district is rebuilt, but existing slots keep their indices.
  function flattenBush(prop) {
    const batch = batches.get(globe.id + '/' + mat.id);
    const m = new THREE.Matrix4();
    const scale = new THREE.Vector3(1.28, .08, 1.28);
    for (let i = prop.first; i < prop.last; i++) {
      batch.getMatrixAt(i, m);
      m.scale(scale);
      m.elements[13] = i === prop.first ? .088 : .17;
      batch.setMatrixAt(i, m);
    }
    prop.flat = true;
    batch.instanceMatrix.needsUpdate = true;
  }

  function bush(prop, berry = false) {
    const { x, z } = prop;
    const key = globe.id + '/' + mat.id;
    prop.first = batches.get(key)?.count ?? 0;
    const { width, height, depth } = bushSize;
    instance(globe, mat, x, 0.7, z, width, height, depth, 0x387346, random() * 4);
    if (berry)
      for (let n = 0; n < 7; n++) {
        const a = n * 2.4;
        instance(
          globe,
          mat,
          x + Math.cos(a) * 0.95,
          0.92 + random() * 0.5,
          z + Math.sin(a) * 0.95,
          0.48,
          0.55,
          0.48,
          0x8122af,
        );
      }
    prop.last = batches.get(key).count;
    if (prop.flat) flattenBush(prop);
  }

  function flagpole({ x, z, angle, height: h, length, sway, halfX }) {
    box(x, h / 2, z, 0.135, h, 0.135, 0x674238);
    box(x, 0.3, z, halfX * 2, 0.6, halfX * 2, 0x494354);
    instance(globe, mat, x, h, z, 0.32, 0.32, 0.32, 0xffc347);
    instance(cloth, flag, x, h - length * .345, z, length, length * .625, sway, 0xffffff, angle);
  }

  function trafficLight(x, z, angle) {
    const dx = Math.sin(angle),
      dz = Math.cos(angle);
    box(x, 4.85, z, 0.85, 2, 0.63, 0x45364b, angle);
    box(x + dx * 0.34, 4.85, z + dz * 0.34, 0.75, 1.87, 0.1, 0x242131, angle);
    for (let i = 0; i < 3; i++)
      instance(
        globe,
        i === 0 ? paint : mat,
        x + dx * 0.42,
        5.41 - i * 0.56,
        z + dz * 0.42,
        0.4,
        0.4,
        0.18,
        [0xf94838, 0x705744, 0x27594b][i],
        angle,
      );
  }

  // Follow the sketch's nine roof families, including both ridge directions,
  // stepped rooftops and masts. Keep the same silhouette in the distance.
  function building(b, near) {
    if (b === plan.hotel || b === plan.bakery) {
      if (near) shadow(b.x, b.z, b.w + 1.2, b.d + 1.2);
      return;
    }
    buildings.push(b);
    const { x, z, w, d, height: y, roofColor: color } = b;
    const style = b.roof % 9;
    if (style === 0 || style === 1) {
      box(x, y + 0.075, z, w * 0.87, 0.15, d * 0.87, color);
    } else if (style === 2 || style === 3) {
      const ridge = style === 2;
      instance(gable, mat, x, y, z, ridge ? d : w, d * 0.25, ridge ? w : d, color, ridge ? turn : 0);
    } else if (style === 4 || style === 5) {
      const h = d * (style === 4 ? 0.4 : 0.3);
      instance(style === 4 ? pyramid : hip, mat, x, y + h / 2, z, w, h, d, color);
    } else {
      const step = (base, size, h) => box(x, y + d * (base + h / 2), z, w * size, d * h, d * size, color);
      if (style === 6) step(0, 0.8, 0.16);
      if (style === 7) {
        step(0, 0.7, 0.2);
        step(0.2, 0.14, 0.5);
      }
      if (style === 8) {
        step(0, 0.8, 0.2);
        step(0.2, 0.4, 0.2);
        step(0.4, 0.06, 0.8);
        step(1.2, 0.18, 0.13);
      }
    }
    if (!near) return;
    const extension = Math.min(y * 0.3, 9);
    shadow(x + 0.7, z + extension / 2, w + 1.6, d + extension);
  }

  function scenery() {
    const { x, z } = plan.fountain;
    const ring = (y, w, h, color) => instance(drum, mat, x, y, z, w, h, w, color);
    ring(0.36, 12, 0.68, 0xbca5a1);
    ring(0.71, 11, 0.1, 0x362547);
    ring(2, 1.35, 3.5, 0xd0bb99);
    ring(3.45, 5, 0.46, 0xd0bb99);
    ring(3.71, 4.3, 0.14, 0x4b3357);
    instance(crown, mat, x, 4.7, z, 2.3, 2.35, 2.3, 0x8a3cb6);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      if (i % 3) tree(x + Math.cos(a) * 14, z + Math.sin(a) * 14, (i % 2) + 1, 1.1);
    }
    for (const { x, z, vertical, width } of plan.crossings) {
      for (const s of [-1, 1]) {
        const rail = (at, y, h, l, d, color) =>
          box(
            x + (vertical ? (s * ROAD_WIDTH) / 2 : at),
            y,
            z + (vertical ? at : (s * ROAD_WIDTH) / 2),
            vertical ? d : l,
            h,
            vertical ? l : d,
            color,
          );
        rail(0, 1.1, 0.18, width, 0.36, 0xffdbac);
        rail(0, 0.48, 0.12, width, 0.16, 0xb68074);
        for (let n = -width / 2; n <= width / 2; n += 4) rail(n, 0.54, 1.08, 0.29, 0.25, 0x654656);
      }
    }
  }

  function populate(i, j) {
    localX = i * BLOCK;
    localZ = j * BLOCK;
    for (const mesh of batches.values()) mesh.count = 0;
    buildings.length = 0;
    seed = 23589;
    scenery();
    for (let u = i - 8; u <= i + 8; u++)
      for (let v = j - 8; v <= j + 8; v++) {
        const r = (u - i) ** 2 + (v - j) ** 2;
        if (r > 66) continue;
        const key = u + 300 * v;
        seed = Math.imul(key + 50000, 2654435761) >>> 0;
        const tile = plan.tiles.get(key);
        if (!tile) {
          if ((Math.abs(u) < 11 && Math.abs(v) < 5) || r > 36) continue;
          // Woodland in the empty green belts. Stay clear of the grid lines
          // used for long connecting roads and of the added river channel.
          for (let t = 0; t < 4; t++) {
            const x = u * BLOCK + (random() - 0.5) * 72,
              z = v * BLOCK + (random() - 0.5) * 72;
            if (plan.water.some((a) => Math.abs(x - a.x) < a.w / 2 + 3 && Math.abs(z - a.z) < a.d / 2 + 3))
              continue;
            tree(x, z, t === 2 ? 2 : 0, 0.7 + random() * 0.85);
          }
          continue;
        }
        for (const b of tile.buildings) building(b, r <= 9);
        if (r > 16) continue;
        for (const pole of tile.flags) flagpole(pole);
        for (const { x, z, type, roof, height, halfX } of tile.posts) {
          box(x, height / 2, z, halfX * 2, height, halfX * 2, postStyles[type].color);
          if (type === 6) trafficLight(x, z, roof * turn);
          else if (type === 7) box(x, 4.96, z, 0.8, 0.33, 0.55, 0xfbd998);
          else box(x, 8.15, z, 2.4, 0.14, 0.17, 0x734233);
        }
        if (key === 0) continue;
        for (const prop of tile.props) {
          const { x, z, type, height, roof, color } = prop;
          if (type !== 4) continue;
          if (isYoyleBush(type, roof)) bush(prop, r < 5);
          else
            tree(
              x,
              z,
              roof < 7 ? 0 : roof >= 13 ? 1 : 2,
              treeScale(height),
              color,
            );
        }
      }
    for (const mesh of batches.values()) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
    updateFacades(buildings);
  }
  let current = -Infinity;
  function updateDistrict(position, paint) {
    flag.uniforms.time.value = performance.now() / 1000;
    updatePlazas(position, flag.uniforms.time.value);
    landscape.position.set(position.x, 0, position.z);
    const i = Math.round(position.x / BLOCK),
      j = Math.round(position.z / BLOCK);
    const key = i + 300 * j;
    if (!fleet.refresh(key, paint) && key === current) return;
    current = key;
    updatePoolDetails(position);
    updateLocalColliders(i, j);
    fleet.update(i * BLOCK, j * BLOCK, paint, nearby);
    populate(i, j);
  }

  return {
    tower,
    stadium,
    museum,
    hotel,
    plan,
    nearby,
    water,
    bakeryCameraBox: { x: plan.bakery.x, z: plan.bakery.z, height: plan.bakery.height,
      halfX: plan.bakery.w / 2, halfZ: plan.bakery.d / 2 },
    fleet,
    flattenBush,
    trees,
    updateShadows,
    updateDistrict,
    buildingCount: plan.buildingCount,
  };
}

// One instanced draw for the whole district. Local X starts at the pole and
// the instance's depth scales the waves to the clearance reserved in the plan.
function flagMaterial(image) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    fog: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      pattern: { value: imageMap(image) },
      time: { value: 0 },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      uniform float time;
      varying vec2 coord;
      varying float shade;
      void main() {
        coord = uv;
        float u = uv.x;
        float phase = dot(instanceMatrix[3].xz, vec2(.13, .21));
        float wave = 8.0*u - 4.4*time + phase + .65*uv.y;
        float ripple = 17.0*u - 8.1*time + phase - 1.7*uv.y;
        float gust = .77 + .23*sin(1.8*time + phase);
        float lift = gust * (.76*sin(wave) + .24*sin(ripple));
        vec3 cloth = vec3(u * (.965 + .025*cos(wave)),
                          position.y + u*(.035*lift - .07*u),
                          u * lift);
        shade = .91 + u * (.14*cos(wave) + .055*cos(ripple));
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(cloth, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform sampler2D pattern;
      varying vec2 coord;
      varying float shade;
      void main() {
        gl_FragColor = vec4(texture2D(pattern, coord).rgb * shade, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
}

// The street texture already includes static shadows. Only the moving objects need these.
function createContactShadows(group, stadium) {
  const texture = art(64, 64, (ctx) => {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(15, 6, 31, .8)');
    gradient.addColorStop(0.48, 'rgba(15, 6, 31, .58)');
    gradient.addColorStop(1, 'rgba(15, 6, 31, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  });
  function make(width, length) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, length).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
    );
    group.add(mesh);
    return mesh;
  }
  const feet = make(2.8, 1.75);
  const wheels = make(6.4, 12);
  function track(mesh, root) {
    const { x, z } = root.position;
    const field = Math.abs(x - stadium.x) < 42 && Math.abs(z - stadium.z) < 32;
    mesh.position.set(x, field ? 0.18 : x * x + z * z < 1764 ? 0.32 : 0.025, z);
    mesh.rotation.y = root.rotation.y;
  }
  return (player, vehicle) => {
    if (!player) {
      feet.visible = wheels.visible = false;
      return;
    }
    feet.visible = !vehicle.occupied && !player.groundedY && !player.swim;
    feet.material.opacity = 1 / (1 + player.jumpY);
    track(feet, player.root);
    wheels.visible = vehicle.loaded && !vehicle.sinking;
    wheels.scale.z = vehicle.collisionHalfLength / 4.55;
    track(wheels, vehicle.root);
  };
}
