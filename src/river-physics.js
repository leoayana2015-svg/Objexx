// Keep the bridge decks dry. Only a swimmer already below the deck can
// move from one reach to the next underneath it. All rectangles come
// directly from the street plan, including the inside corner of the bend.
const channels = new WeakMap();
const contains = (a, p, pad = 0) =>
  Math.abs(p.x - a.x) < a.w*.4 - pad && Math.abs(p.z - a.z) < a.d*.4 - pad;

function channel(plan) {
  if (channels.has(plan)) return channels.get(plan);
  const [north, east] = plan.water;
  function stretch({x,z,w,d}, vertical, deep = false) {
    // Swimmer and sink physics use the inner 80% of a pool rectangle.
    return { x, z, w: w/.8, d: d/.8, river: true, vertical, deep, plan };
  }
  const open = plan.banks.map(a => stretch(a, a.x === north.x));
  const bed = [stretch(north, true, true), stretch(east, false, true)];
  // Extend the east arm through the full square elbow. Both directions
  // can cross the join without an invisible edge or a climb prompt.
  for (const arm of [open.find(a => !a.vertical), bed[1]]) {
    arm.x -= north.w/2;
    arm.w += north.w/.8;
  }
  const result = { open, bed, turnX: north.x, turnZ: east.z, radius: north.w/2 };
  channels.set(plan, result);
  return result;
}

export function riverAt(plan, p, deep = false, pad = 0) {
  if (!plan?.banks?.length || !plan.water?.length) return;
  const { open, bed, turnX, turnZ } = channel(plan);
  const reaches = deep ? bed : open;
  // In the overlapping elbow, choose the arm farther from its inner bank.
  if (p.x-turnX > p.z-turnZ) {
    const east = reaches.find(a => !a.vertical && contains(a, p, pad));
    if (east) return east;
  }
  return reaches.find(a => contains(a, p, pad));
}

export function flowAt(pool, p) {
  if (!pool.river) return { x: 0, z: 0 };
  const { turnZ, turnX, radius } = channel(pool.plan);
  const t = Math.max(0, Math.min(1, .5 + (p.x-turnX - (p.z-turnZ))/(2*radius)));
  return { x: 2.65 * Math.sin(t*Math.PI/2), z: -2.65 * Math.cos(t*Math.PI/2) };
}

export function driftSwimmer(state, p, dt) {
  const { plan } = state.pool;
  const flow = flowAt(state.pool, p);
  p.x += flow.x * dt;
  p.z += flow.z * dt;
  const surfacing = state.pool.deep && !state.diving;
  const covered = surfacing && !riverAt(plan, p, false, 1);
  const deep = covered || (state.y < -2.96 && state.diving);
  state.pool = riverAt(plan, p, deep) ?? state.pool;
  // Keep a diver under the deck until the current carries them clear.
  if (covered) state.diving = true;
}
