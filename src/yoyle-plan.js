// Layout from Cary Huang's yoyleCityWords.pde, exported by scripts/import-yoyle.mjs.
// One coordinate system is shared by the street atlas, meshes and collision checks.
import { oilBasin } from './fountain-basin.js';
import { placeStreetPosts } from './yoyle-posts.js';
import { createYoyleRouter } from './yoyle-routes.js';

// The sketch reserves 15% of each block for the whole road including its curbs.
// This scale fits a 4.6-unit-wide van in either lane without changing lot proportions.
export const BLOCK = 104;
export const ROAD_WIDTH = BLOCK * 0.15;
export const BOUNDS = { minX: -6864, maxX: 5512, minZ: -7176, maxZ: 4368 };
export const SPAWN = { x: -52, z: -205 };
export const LIFT_ENTRY = { x: 0, z: -23.45 };
export const PARKING = { x: -55.1, z: -184 };

export function readYoylePlan(buffer) {
  const data = new DataView(buffer);
  if (buffer.byteLength !== 8 + 278806 * 30 || data.getUint32(0) !== 0x59433032)
    throw new Error('Invalid YC02 layout');
  const towerX = data.getUint8(4),
    towerZ = data.getUint8(5);
  // The sketch places the tower at (.575,.575) in its lot. Streets run at .075.
  const X = (i) => (i - towerX - 0.5) * BLOCK;
  const Z = (j) => (j - towerZ - 0.5) * BLOCK;
  const stadium = { x: X(data.getUint8(6) + 1), z: Z(data.getUint8(7) + 0.5) };
  const museum = { x: -BLOCK, z: BLOCK };
  const fountain = oilBasin(BLOCK, 0);
  const buildings = [],
    parks = [],
    bridges = [],
    tiles = new Map(),
    postSites = new Map(),
    edges = new Map();
  function road(i, j, vertical = false) {
    const key = 2 * (i + j * 300) + Number(vertical);
    if (!edges.has(key)) edges.set(key, { x1: X(i), z1: Z(j), x2: X(i + !vertical), z2: Z(j + vertical) });
  }
  function lot(i, j) {
    road(i, j);
    road(i, j, true);
    road(i + 1, j, true);
    road(i, j + 1);
  }
  for (let at = 8; at < data.byteLength; at += 30) {
    const i = data.getUint8(at),
      j = data.getUint8(at + 1),
      type = data.getUint8(at + 2),
      roof = data.getUint8(at + 3);
    const key = i - towerX + 300 * (j - towerZ);
    if (!tiles.has(key)) {
      lot(i, j);
      tiles.set(key, { buildings: [], props: [], pools: [] });
    }
    const tile = tiles.get(key);
    if (type === 10 || type === 11) {
      const vertical = type === 11;
      for (let n = (vertical ? j : i) + 1; n < roof; n++) road(vertical ? i : n, vertical ? n : j, vertical);
      bridges.push({ i, j, vertical, end: roof });
      continue;
    }
    if (type === 9) continue;
    // Keep the original ten-prop sample for trees, flags and parking. Read
    // every post site separately so lights don't displace other scenery.
    if (type === 4 && (at - 8) % 90) continue;
    if ((type === 4 || type === 5) && tile.props.length >= 10) continue;
    const unit = BLOCK / 65535;
    const w = data.getUint16(at + 8) * unit,
      d = data.getUint16(at + 10) * unit;
    const x = X(i) + data.getUint16(at + 4) * unit - 0.075 * BLOCK + w / 2;
    const z = Z(j) + data.getUint16(at + 6) * unit - 0.075 * BLOCK + d / 2;
    if (type >= 6) {
      if (!postSites.has(key)) postSites.set(key, []);
      postSites.get(key).push({ x, z, type, roof });
      if (tile.props.length >= 10) continue;
    }
    const height = (data.getUint16(at + 12) * BLOCK) / 16384;
    const color = data.getUint32(at + 14) >>> 8;
    if (type === 1) {
      const building = {
        x,
        z,
        w,
        d,
        height,
        color,
        roof,
        nameId: data.getUint16(at + 17),
        floors: data.getUint8(at + 19),
        wx: data.getInt8(at + 20),
        wy: data.getUint8(at + 21),
        margin: data.getUint8(at + 22) / 255,
        brightness: data.getUint8(at + 23),
        signColor: data.getUint32(at + 24) >>> 8,
        roofColor: data.getUint32(at + 26) & 0xffffff,
      };
      buildings.push(building);
      tile.buildings.push(building);
    } else if (type === 2 || type === 3) {
      const park = { x, z, w, d, pool: type === 3 };
      parks.push(park);
      if (park.pool) tile.pools.push(park);
    } else
      tile.props.push({
        x,
        z,
        type,
        height,
        color,
        roof,
        angle: (data.getUint8(at + 22) / 255) * 2 * Math.PI,
      });
  }
  const buildingCount = buildings.length;
  // The stadium site is marked by the sketch but its draw call is disabled.
  // Join its north gate, the museum and the fountain to existing street ends.
  lot(152, 153);
  lot(153, 153);
  lot(154, 152);
  lot(154, 153);
  // Connect the two otherwise separate street networks across open land.
  for (let i = 155; i < 178; i++) road(i, 154);
  for (let i = 108; i < 126; i++) road(i, 133);
  for (let j = 104; j < 120; j++) road(152, j, true);
  parks.push({ x: stadium.x, z: stadium.z - 54, w: 80, d: 40 });
  buildings.push({ ...museum, w: 31.2, d: 31, height: 15 }, { ...stadium, w: 84, d: 63, height: 16.8 });
  parks.push({ x: fountain.x, z: fountain.z, w: 86, d: 86 });
  // The GitHub version comments out river noise. This channel runs in a
  // vacant gap between the inner two rings, across eight real PDE spans.
  const water = [
    { x: X(136.5), z: Z(135), w: 2 * BLOCK, d: 15 * BLOCK },
    { x: X(144.5), z: Z(128.5), w: 14 * BLOCK, d: 2 * BLOCK },
  ];
  const roads = [...edges.values()];
  const crossings = [];
  const banks = [];
  // Leave actual bridge openings in the water collision surface.
  for (const area of water) {
    const northSouth = area.d > area.w;
    const mid = northSouth ? area.x : area.z;
    const width = northSouth ? area.w : area.d;
    let start = northSouth ? area.z - area.d / 2 : area.x - area.w / 2;
    const end = start + (northSouth ? area.d : area.w);
    const spans = bridges
      .filter((b) => b.vertical !== northSouth)
      .filter((b) => {
        const along = northSouth ? Z(b.j) : X(b.i);
        return (
          along > start &&
          along < end &&
          (northSouth ? X(b.i) < mid && X(b.end) > mid : Z(b.j) < mid && Z(b.end) > mid)
        );
      })
      .map((b) => (northSouth ? Z(b.j) : X(b.i)))
      .sort((a, b) => a - b);
    function addBank(stop) {
      const c = (start + stop) / 2,
        d = stop - start;
      banks.push(northSouth ? { x: mid, z: c, w: width, d } : { x: c, z: mid, w: d, d: width });
    }
    for (const c of spans) {
      addBank(c - ROAD_WIDTH / 2);
      crossings.push({ x: northSouth ? mid : c, z: northSouth ? c : mid, vertical: !northSouth, width });
      start = c + ROAD_WIDTH / 2;
    }
    addBank(end);
  }
  function business(kind, streetX, targetZ) {
    let best,
      score = Infinity;
    for (const b of buildings) {
      const dx = Math.abs(b.x - streetX) - b.w / 2;
      if (dx > 13 || dx < 7.7 || b.d < 12 || !b.floors) continue;
      const cost = Math.abs(b.z - targetZ) + dx * 3 + (kind === 3 ? Math.max(0, 34 - b.height) : 0);
      if (cost < score) {
        best = b;
        score = cost;
      }
    }
    best.kind = kind;
    return best;
  }
  // Fit the low, asymmetric hotel between the neighbours on the same block.
  // Change the shared record so the map, camera and collision box agree.
  const hotel = business(3, 52, -112);
  hotel.x += 1.25;
  hotel.d = 28.6;
  hotel.height = 12;
  hotel.floors = 2;
  // The double doors sit left of centre on the long, east-facing wall.
  hotel.entry = { x: hotel.x + hotel.w / 2 + 1.9, z: hotel.z + hotel.d * (278 / 1098) };
  const bakery = business(2, -52, -174);
  bakery.height = 8.5;
  const stops = [
    { name: 'Tower lift', ...LIFT_ENTRY },
    { name: 'Science Museum', x: museum.x, z: museum.z + 17.5 },
    { name: 'Yoyleball Stadium', x: stadium.x, z: stadium.z - 33 },
    { name: 'Evil Here Hotel', x: 52, z: hotel.entry.z },
    { name: 'Yoyle Fountain', x: fountain.x, z: fountain.z + 9 },
    { name: 'French Bakery', x: -52, z: bakery.z - 7 },
    { name: 'Yoyle River', x: X(147), z: Z(128.5) },
    { name: 'Supervan', ...PARKING },
  ];
  const plan = {
    bounds: BOUNDS,
    block: BLOCK,
    tiles,
    buildings,
    buildingCount,
    parks,
    water,
    banks,
    bridges,
    crossings,
    roads,
    stops,
    stadium,
    hotel,
    bakery,
    museum,
    fountain,
  };
  placeFlags(plan);
  plan.plazas = placePlazas(plan);
  stops.splice(stops.length - 1, 0, ...plan.plazas.map(plaza => plaza.stop));
  placeStreetPosts(plan, postSites, ROAD_WIDTH);
  plan.route = createYoyleRouter(plan);
  return plan;
}

// Fit the whole wind sweep once, after the landmark footprints are final.
// The widest flag spans 7.48 units, less than the street separating two lots.
function placeFlags({ tiles, bakery, hotel }) {
  const directions = [0, 1, -1, 2, -2, 3, -3, 4].map(n => n * Math.PI / 4);
  const boulevard = [bakery.z - bakery.d / 2 - 2.5, -169, -139, -108, -79, -35];
  const base = .21;
  for (const [key, tile] of tiles) {
    tile.flags = [];
    const obstacles = tile.buildings.map(b => {
      // The striped awning overhangs the west wall. Leave space for the hotel trim too.
      if (b === bakery) return { x: b.x - .8, z: b.z, w: b.w + 1.6, d: b.d };
      if (b === hotel) return { ...b, w: b.w + 2, d: b.d + 3 };
      return b;
    });
    function add(x, z, heading, height) {
      if (tile.pools.some(p => Math.abs(p.x - x) < p.w / 2 + base && Math.abs(p.z - z) < p.d / 2 + base)) return;
      const length = height * .44;
      const sway = length * .1;
      for (const turn of directions) {
        const angle = heading + turn;
        const dx = Math.cos(angle) * length, dz = -Math.sin(angle) * length;
        // The free edge can move sideways and draw up by 6% of the length.
        // All folds stay between this envelope and the fixed pole.
        const reach = Math.hypot(sway, .06 * length);
        const left = Math.min(-base, dx - reach), right = Math.max(base, dx + reach);
        const top = Math.min(-base, dz - reach), bottom = Math.max(base, dz + reach);
        const sweep = {
          x: x + (left + right) / 2, z: z + (top + bottom) / 2,
          w: right - left, d: bottom - top,
        };
        if (obstacles.some(b => Math.abs(b.x - sweep.x) < (b.w + sweep.w) / 2 + .12 &&
                                Math.abs(b.z - sweep.z) < (b.d + sweep.d) / 2 + .12)) continue;
        // Only the foot of the pole blocks movement. Cloth is overhead.
        tile.flags.push({ x, z, angle, height, length, sway, halfX: base, halfZ: base, rotation: 0 });
        obstacles.push(sweep);
        return;
      }
    }
    // The two rows on the approach to the tower supplement the sketch.
    for (const side of [-1, 1]) {
      const x = -BLOCK / 2 + side * 7.4;
      for (const z of boulevard) {
        if (key === Math.round(x / BLOCK) + 300 * Math.round(z / BLOCK))
          add(x, z, side < 0 ? Math.PI + .18 : -.18, 11);
      }
    }
    if (key !== 0) {
      for (const p of tile.props) {
        if (p.type === 5) add(p.x, p.z, p.angle, Math.min(17, p.height));
      }
    }
  }
}

// Each site is a park already next to a van bay in the pinned sketch. Local
// +Z faces the road. The walking route enters beside the van, clear of seats.
function placePlazas(plan) {
  const sites = [
    [-13, -15, 0, 'berry', 'Berry Square', 'Center'],
    [-32, -46, 1, 'clock', 'Chime Plaza', 'Middle ring'],
    [14, 15, 2, 'orbit', 'Orbit Court', 'Middle ring'],
    [-53, -43, 0, 'kite', 'Kite Plaza', 'Outer ring'],
    [36, 20, 2, 'lantern', 'Lantern Garden', 'Outer ring'],
  ];
  return sites.map(([i, j, turn, theme, name, district]) => {
    const key = i + 300 * j;
    const tile = plan.tiles.get(key);
    const park = plan.parks.find(p => !p.pool && Math.min(p.w, p.d) > 35 &&
      Math.round(p.x / BLOCK) === i && Math.round(p.z / BLOCK) === j);
    const angle = turn * Math.PI / 2;
    const c = Math.round(Math.cos(angle)), s = Math.round(Math.sin(angle));
    const world = (x, z) => ({ x: park.x + x*c + z*s, z: park.z - x*s + z*c });
    const objects = [], seats = [];
    function place(kind, x, z, width, depth, height, yaw = 0) {
      const rotation = angle + yaw;
      objects.push({ kind, u: x, v: z, yaw, ...world(x, z), rotation, height, halfX: width / 2, halfZ: depth / 2 });
      if (kind !== 'bench') return;
      for (const side of [-1, 1]) {
        const dx = side * 1.35;
        seats.push({ ...world(x + dx * Math.cos(yaw), z - dx * Math.sin(yaw)), yaw: rotation });
      }
    }
    place(theme, 0, -2, 5.5, 5.5, theme === 'clock' ? 15 : 10);
    place('sign', -7.7, 8, 7, 1, 3.5);
    for (const side of [-1, 1]) {
      for (const z of [-5, 2.1]) place('bench', side*10, z, 5.7, 1.32, 1.84, -side*Math.PI/2);
      place('bench', side*4.65, -10.4, 5.7, 1.32, 1.84);
      for (const z of [-12.7, 8.8]) place('lamp', side*12.6, z, 1.7, 1.7, 6.5);
    }
    tile.plaza = { x: park.x, z: park.z, name, district, theme, angle, objects, seats,
      stop: { ...world(7.8, 8), name, district } };
    return tile.plaza;
  });
}
