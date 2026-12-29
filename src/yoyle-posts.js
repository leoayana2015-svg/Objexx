// The pinned YC02 file contains 7,816 signals, 12,570 lamps and 20,480
// telephone poles. The city totals below include additional sidewalk sites.
export const postStyles = {
  6: { total: 14532, width: .17, height: 4.9, color: 0x3c3946 },
  7: { total: 22792, width: .12, height: 4.9, color: 0x69586b },
  8: { total: 36714, width: .21, height: 8.4, color: 0x684339 },
};

export const bushSize = { width: 2.6, height: 1.95, depth: 2.4 };
export const treeScale = height => Math.max(.75, Math.min(1.7, height / 8));
export const isYoyleBush = (type, roof) => type === 4 && roof >= 10 && roof < 13;

// YC02 stores the side of the lot (north, south, west, east).
export const postSides = [[0, -1], [0, 1], [-1, 0], [1, 0]];

function addPost(tile, posts, reserved, x, z, type, roof, added) {
  const style = postStyles[type];
  const half = style.width / 2;
  const inside = b => Math.abs(x - b.x) < b.w / 2 + half && Math.abs(z - b.z) < b.d / 2 + half;
  if (tile.pools.some(inside) || reserved.some(inside)) return false;

  // Leave room overhead for the signal visor, lamp arm or crossbeam. The
  // collision footprint below stays exactly as narrow as the visible shaft.
  const xSide = roof >= 2;
  const side = type === 8 ? 1.2 : type === 7 ? .34 : .66;
  const depth = type === 8 ? half : type === 7 ? .34 : .43;
  const hw = xSide ? depth : side, hd = xSide ? side : depth;
  for (const b of tile.buildings) {
    if (Math.abs(x - b.x) < b.w / 2 + hw && Math.abs(z - b.z) < b.d / 2 + hd) return false;
  }

  // Preserve the gap around a trunk or crushable bush even after it moves.
  for (const p of tile.props) {
    if (p.type !== 4) continue;
    const radius = isYoyleBush(p.type, p.roof) ? bushSize.width / 2 : .18 * treeScale(p.height);
    if (Math.abs(x - p.x) < half + radius && Math.abs(z - p.z) < half + radius) return false;
  }
  for (const f of tile.flags) {
    const gap = 1.1 + f.halfX + half;
    if (Math.abs(x - f.x) < gap && Math.abs(z - f.z) < gap) return false;
    if (f.height - f.length * .82 > style.height + 1) continue;
    const dx = f.length * Math.cos(f.angle), dz = -f.length * Math.sin(f.angle);
    if (Math.abs(x - f.x - dx/2) < Math.abs(dx/2) + f.sway + hw &&
        Math.abs(z - f.z - dz/2) < Math.abs(dz/2) + f.sway + hd) return false;
  }
  for (const p of posts) {
    // Spread additions out and prevent two crossarms from interlocking.
    const gap = added ? 6 : type === 8 && p.type === 8 ? 2.45 : 1.1 + p.halfX + half;
    if (Math.abs(x - p.x) < gap && Math.abs(z - p.z) < gap) return false;
  }
  // North–south wires pass above the east–west wires at a junction,
  // even at the lowest point of a one-unit sag.
  const height = type === 8 && xSide ? 9.6 : style.height;
  posts.push({ x, z, type, roof, height, halfX: half, halfZ: half, rotation: 0, added });
  return true;
}

export function streetPosts(key, tile, hotel, sites = tile.props, reserved = []) {
  if (tile.posts) return tile.posts;
  const posts = [];
  if (key === 0) return posts; // Open tower plaza.
  for (const { x, z, type, roof } of sites) {
    if (!postStyles[type]) continue;
    if (Math.abs(x - hotel.x) < hotel.w / 2 + 3 && Math.abs(z - hotel.z) < hotel.d / 2 + 3) continue;
    addPost(tile, posts, reserved, x, z, type, roof, false);
  }
  return posts;
}

export function placeStreetPosts(plan, sites, roadWidth) {
  const { block, hotel, bakery } = plan;
  const exclusions = new Map();
  function reserve({ x, z, w, d }, pad) {
    const key = Math.round(x / block) + 300 * Math.round(z / block);
    if (!exclusions.has(key)) exclusions.set(key, []);
    exclusions.get(key).push({ x, z, w: w + 2 * pad, d: d + 2 * pad });
  }
  reserve(bakery, 3);
  reserve(hotel, 3);
  // Park fronts can sit up to 11 units from the street center. Keep the
  // four units back to the sidewalk clear for walking to a parked van.
  for (const park of plan.parks) if (park.pool === false) {
    reserve(park, Math.min(park.w, park.d) >= 13 ? 4 : 0);
  }
  const blocks = [];
  const remaining = { 6: postStyles[6].total, 7: postStyles[7].total, 8: postStyles[8].total };
  for (const [key, tile] of plan.tiles) {
    const reserved = exclusions.get(key) ?? [];
    tile.posts = streetPosts(key, tile, hotel, sites.get(key), reserved);
    if (!key) continue;
    for (const p of tile.posts) remaining[p.type]--;
    const j = Math.round(key / 300);
    const x = (key - j * 300) * block, z = j * block;
    blocks.push({ x, z, tile, reserved, order: Math.imul(key, 2654435761) >>> 0 });
  }
  // Rotate the first side and interleave districts so a partial final
  // sweep doesn't favor the north end of town. Each tile has four roads.
  blocks.sort((a, b) => a.order - b.order);
  const edge = (block - roadWidth) / 2 + .36;
  function fill(type, offsets) {
    for (const along of offsets) for (let pass = 0; pass < 4; pass++) {
      for (const { x, z, tile, reserved, order } of blocks) {
        const roof = ((order >>> 16) + pass + type) % 4;
        const [u, v] = postSides[roof];
        const px = x + u * edge + v * along, pz = z + v * edge - u * along;
        if (addPost(tile, tile.posts, reserved, px, pz, type, roof, true) && --remaining[type] === 0) return;
      }
    }
    throw new Error('No clear sidewalk for street post type ' + type);
  }
  // Put signals nearest the intersections, then alternate lamps and poles.
  fill(6, [39, -39, 31]);
  fill(7, [-18, 18, 0, -31]);
  fill(8, [0, 28, -29, 10, -9, 20, -20]);
}
