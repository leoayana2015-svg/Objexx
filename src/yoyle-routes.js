// Route between real street junctions. Only the two short walks between a
// marker and the curb are allowed to leave the street network.
const distance = ([x, z], [tx, tz]) => Math.abs(tx - x) + Math.abs(tz - z);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function overlaps(box, [x, z], [tx, tz]) {
  return Math.min(x, tx) < box.right && Math.max(x, tx) > box.left &&
    Math.min(z, tz) < box.bottom && Math.max(z, tz) > box.top;
}

function aligned(a, b, c) {
  return (a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1]);
}

function simplify(points) {
  const result = [];
  for (const p of points) {
    const a = result.at(-2), b = result.at(-1);
    if (b && !distance(b, p)) continue;
    if (a && aligned(a, b, p)) result.pop();
    result.push(p);
  }
  return result;
}

// Usually the closest curb is a straight walk. For courtyards and alleys,
// search just the local lines through obstacle corners and street endpoints.
// Using actual coordinates instead of pixels keeps narrow passages passable.
function walkToStreet(start, edges, boxes, limits) {
  const nearby = box => box.right >= limits.minX && box.left <= limits.maxX &&
    box.bottom >= limits.minZ && box.top <= limits.maxZ;
  const streets = edges.filter(nearby);
  if (!streets.length) return null;
  const walls = boxes.filter(nearby);
  const xs = new Set([start[0]]), zs = new Set([start[1]]);
  for (const { left, right, top, bottom } of [...walls, ...streets]) {
    xs.add(left).add(right);
    zs.add(top).add(bottom);
  }
  const cols = [...xs].filter(x => x >= limits.minX && x <= limits.maxX).sort((a, b) => a - b);
  const rows = [...zs].filter(z => z >= limits.minZ && z <= limits.maxZ).sort((a, b) => a - b);
  const frontier = [{ p: start, i: cols.indexOf(start[0]), j: rows.indexOf(start[1]), cost: 0 }];
  const visited = new Set();
  while (frontier.length) {
    frontier.sort((a, b) => b.cost - a.cost);
    const current = frontier.pop();
    const { p, i, j, cost } = current;
    const key = j * cols.length + i;
    if (visited.has(key)) continue;
    visited.add(key);
    const street = streets.find(s =>
      p[0] >= s.left && p[0] <= s.right && p[1] >= s.top && p[1] <= s.bottom
    );
    if (street) {
      const path = [];
      for (let step = current; step; step = step.previous) path.push(step.p);
      return { street, path: path.reverse(), curb: p };
    }
    for (const [u, v] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (u < 0 || v < 0 || u >= cols.length || v >= rows.length) continue;
      if (visited.has(v * cols.length + u)) continue;
      const q = [cols[u], rows[v]];
      if (!walls.some(box => overlaps(box, p, q))) {
        frontier.push({ p: q, i: u, j: v, cost: cost + distance(p, q), previous: current });
      }
    }
  }
  return null;
}

export function createYoyleRouter(plan) {
  const { block, bounds } = plan;
  // Keep obstacle tests local even on maps with tens of thousands of buildings.
  const cells = new Map();
  function eachCell(left, top, right, bottom, visit) {
    for (let i = Math.floor(left / block); i <= Math.floor(right / block); i++) {
      for (let j = Math.floor(top / block); j <= Math.floor(bottom / block); j++) {
        visit(i + ',' + j);
      }
    }
  }
  function addWall({ x, z, w, d }, water) {
    const dx = w / 2 + 0.5, dz = d / 2 + 0.5;
    const box = { left: x - dx, right: x + dx, top: z - dz, bottom: z + dz, water };
    eachCell(box.left, box.top, box.right, box.bottom, key => {
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(box);
    });
  }
  for (const building of plan.buildings) addWall(building, false);
  for (const water of plan.water) addWall(water, true);
  for (const park of plan.parks ?? []) {
    if (park.pool) addWall(park, false);
  }

  const nodes = new Map();
  function junction(x, z) {
    const key = x + ',' + z;
    if (!nodes.has(key)) nodes.set(key, { p: [x, z], links: [] });
    return nodes.get(key);
  }
  const streets = [];
  for (const { x1, z1, x2, z2 } of plan.roads) {
    const left = Math.min(x1, x2), right = Math.max(x1, x2);
    const top = Math.min(z1, z2), bottom = Math.max(z1, z2);
    // A road across water is a bridge. Never carry a road through a building.
    let blocked = false;
    eachCell(left, top, right, bottom, key => {
      if (cells.get(key)?.some(box => !box.water && overlaps(box, [x1, z1], [x2, z2]))) blocked = true;
    });
    if (blocked) continue;
    const a = junction(x1, z1), b = junction(x2, z2);
    a.links.push(b);
    b.links.push(a);
    streets.push({ a, b, left, top, right, bottom });
  }

  function approach(x, z) {
    const start = [x, z];
    let nearest = Infinity, street, curb;
    for (const s of streets) {
      const u = clamp(x, s.left, s.right), v = clamp(z, s.top, s.bottom);
      const d = Math.abs(x - u) + Math.abs(z - v);
      if (d < nearest) {
        nearest = d;
        street = s;
        curb = [u, v];
        if (!d) return { street, path: [start], curb };
      }
    }
    if (!street) return null;
    const r = nearest + block;
    const limits = {
      minX: Math.max(bounds.minX, x - r), maxX: Math.min(bounds.maxX, x + r),
      minZ: Math.max(bounds.minZ, z - r), maxZ: Math.min(bounds.maxZ, z + r),
    };
    const local = new Set();
    eachCell(limits.minX, limits.minZ, limits.maxX, limits.maxZ, key => {
      for (const box of cells.get(key) ?? []) local.add(box);
    });
    // A pin can mark the center of its own building, or a lane on a bridge.
    const walls = [...local].filter(box => box.water || !overlaps(box, start, start));
    if (x === curb[0] || z === curb[1]) {
      const blocked = walls.some(box => {
        if (box.water && nearest <= block * .075 && overlaps(box, curb, curb)) return false;
        return overlaps(box, start, curb);
      });
      if (!blocked) return { street, path: [start, curb], curb };
    } else {
      // Outside the street grid the closest point may be a corner.
      for (const turn of [[x, curb[1]], [curb[0], z]]) {
        if (!walls.some(box => overlaps(box, start, turn) || overlaps(box, turn, curb))) {
          return { street, path: [start, turn, curb], curb };
        }
      }
    }
    // Try the current block first. Expand at dead ends and missing streets.
    const left = street.left + block * Math.floor((x - street.left) / block);
    const top = street.top + block * Math.floor((z - street.top) / block);
    const here = {
      minX: Math.max(left, bounds.minX), maxX: Math.min(left + block, bounds.maxX),
      minZ: Math.max(top, bounds.minZ), maxZ: Math.min(top + block, bounds.maxZ),
    };
    return walkToStreet(start, streets, walls, here) ?? walkToStreet(start, streets, walls, limits);
  }

  // Flood out from both ends of the selected street once per destination.
  // All junctions are one block apart. A moving player can reuse the distances.
  let destination;
  function selectDestination(tx, tz) {
    destination = approach(tx, tz);
    if (!destination) return;
    for (const node of nodes.values()) node.cost = Infinity;
    const { street, curb } = destination;
    const queue = [street.a, street.b];
    for (const node of queue) node.cost = distance(node.p, curb);
    queue.sort((a, b) => a.cost - b.cost);
    for (let i = 0; i < queue.length; i++) {
      const node = queue[i];
      for (const next of node.links) {
        const cost = node.cost + distance(node.p, next.p);
        if (cost < next.cost) {
          next.cost = cost;
          next.toward = node;
          queue.push(next);
        }
      }
    }
    street.a.toward = street.b.toward = null;
  }

  return (x, z, tx, tz) => {
    if (x === tx && z === tz) return [[x, z]];
    const pin = destination?.path[0];
    if (!pin || pin[0] !== tx || pin[1] !== tz) selectDestination(tx, tz);
    if (!destination) return [];
    const from = approach(x, z);
    if (!from) return [];
    const points = from.path;
    if (from.street !== destination.street) {
      const { a, b } = from.street;
      if (!Number.isFinite(a.cost)) return [];
      let node = a.cost + distance(a.p, from.curb) <= b.cost + distance(b.p, from.curb) ? a : b;
      while (node) {
        // At equal cost stay on the current road instead of zigzagging.
        const previous = points.at(-1);
        const straight = node.toward && distance(previous, node.p) > 0 && node.links.find(link =>
          link.cost + distance(node.p, link.p) === node.cost && aligned(previous, node.p, link.p)
        );
        points.push(node.p);
        node = straight || node.toward;
      }
    }
    return simplify([...points, ...destination.path.slice().reverse()]);
  };
}
