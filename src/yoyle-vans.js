import { poolAt } from './pool-physics.js';
import { riverAt } from './river-physics.js';
import { supportVanAtEdge } from './van-edge.js';
import { atRearHatch } from './van-doors.js';
import { BLOCK } from './yoyle-plan.js';
import { vanContact, vanDoorZ, vanHalfLength } from './supervan.js';
import { createVanImpacts } from './van-impact.js';

// Pull into the grass beside a street. Keep intersections and both travel
// lanes free, as well as enough space to get to the driver's door.
export function parkingBays(plan) {
  const bays = [];
  for (const park of plan.parks) {
    if (park.pool !== false) continue;
    const i = Math.round(park.x / BLOCK), j = Math.round(park.z / BLOCK);
    const tile = plan.tiles.get(i + j * 300);
    const dx = park.x - i * BLOCK, dz = park.z - j * BLOCK;
    const east = (BLOCK - park.w)/2 - Math.abs(dx);
    const south = (BLOCK - park.d)/2 - Math.abs(dz);
    if (!tile || Math.min(east, south) > 11 || Math.min(park.w, park.d) < 13) continue;
    const horizontal = east < south;
    const sign = Math.sign(horizontal ? dx : dz);
    const van = {
      x: horizontal ? i * BLOCK + sign * (BLOCK / 2 - east - 6) : park.x,
      z: horizontal ? park.z : j * BLOCK + sign * (BLOCK / 2 - south - 6),
      rotation: horizontal ? sign * Math.PI / 2 : sign < 0 ? Math.PI : 0,
      halfX: 2.3, halfZ: vanHalfLength(true), height: 3.7, pink: true, id: 'freesmart-van',
    };
    if (tile.props.some(p => vanContact(van, van.rotation,
      { x: p.x, z: p.z, halfX: 1, halfZ: 1 }, 3.6, 5.5))) continue;
    van.cabinIndex = bays.length + 1;
    bays.push(van);
  }
  return bays;
}

// One full moving rig is shared by all vehicles. Nearby parked ones use
// lightweight versions. A swap leaves the old vehicle exactly where it was.
export function createFleet(group, plan) {
  const bays = parkingBays(plan);
  const visible = new Map();
  const waterAt = p => poolAt(plan, p) || riverAt(plan, p);
  function sync(bay) {
    const mesh = visible.get(bay);
    mesh.position.set(bay.x, bay.floating?.height ?? (bay.submerged ? -2.6 : .08), bay.z);
    if (!bay.floating && !bay.submerged) supportVanAtEdge(mesh, bay.rotation, bay.pink, waterAt);
    else mesh.rotation.set(bay.floating?.pitch ?? 0, bay.rotation, bay.floating?.roll ?? 0, 'YXZ');
  }
  const impacts = createVanImpacts(bays, sync);
  let current = null, centerX, centerZ;
  let supervan = null;
  // A client driving a pink van keeps the Supervan in a parked mesh.
  // It may move into view without the local player changing blocks.
  function followSupervan(pose) {
    if (!supervan) return;
    impacts.stop(supervan);
    supervan.x = pose.x;
    supervan.z = pose.z;
    supervan.rotation = pose.heading;
    supervan.submerged = pose.sinking;
    if (visible.has(supervan)) sync(supervan);
    if (current != null) {
      const near = Math.abs(centerX - pose.x) < 255 && Math.abs(centerZ - pose.z) < 255;
      if (near !== visible.has(supervan)) current = null;
    }
  }
  function update(x, z, paint, colliders) {
    if (!paint) return;
    centerX = x;
    centerZ = z;
    for (const bay of bays) {
      const nearby = Math.abs(x - bay.x) < 255 && Math.abs(z - bay.z) < 255;
      // Local building and pool colliders cover the surrounding 3 x 3 blocks.
      // Settle distant vehicles before they leave that collision region.
      if (Math.max(Math.abs(x - bay.x), Math.abs(z - bay.z)) > BLOCK * 1.5 - 6) impacts.stop(bay);
      const mesh = visible.get(bay);
      if (mesh && !nearby) {
        group.remove(mesh);
        visible.delete(bay);
      }
      if (!nearby) continue;
      if (!mesh) {
        const display = (bay.pink ? paint.parked : paint.parkedSupervan).clone();
        group.add(display);
        visible.set(bay, display);
        sync(bay);
      }
      colliders.push(bay);
    }
  }
  function atDoor(position, radius) {
    for (const bay of visible.keys()) {
      const cos = Math.cos(bay.rotation), sin = Math.sin(bay.rotation);
      const door = vanDoorZ(bay.pink);
      if (Math.hypot(position.x - bay.x - 2.72*cos - door*sin,
        position.z - bay.z + 2.72*sin - door*cos) < radius) return bay;
    }
  }
  function atRear(position) {
    for (const bay of visible.keys()) {
      if (!bay.floating && atRearHatch(position, bay)) return bay;
    }
  }
  function board(bay) {
    impacts.stop(bay);
    return visible.get(bay);
  }
  function swap(bay, van) {
    [bay.floating, van.floating] = [van.floating, bay.floating ?? null];
    [bay.cabinIndex, van.cabinIndex] = [van.cabinIndex ?? 0, bay.cabinIndex];
    const { x, z, rotation, pink } = bay;
    impacts.stop(bay);
    group.remove(visible.get(bay));
    visible.delete(bay);
    bay.x = van.root.position.x;
    bay.z = van.root.position.z;
    bay.rotation = van.heading;
    bay.pink = !!van.pink;
    bay.submerged = false;
    if (!bay.pink) supervan = bay;
    else if (!pink) supervan = null;
    bay.halfZ = vanHalfLength(bay.pink);
    bay.id = bay.pink ? 'freesmart-van' : 'freesmart-supervan';
    van.root.position.set(x,van.floating?.height ?? .08,z);
    if (!van.floating) supportVanAtEdge(van.root, rotation, pink, waterAt);
    else van.root.rotation.set(van.floating.pitch, rotation, van.floating.roll, 'YXZ');
    van.heading = rotation;
    van.pink = pink;
    van.paint.setPink(pink);
    current = null;
  }
  // Rebuild only on block changes, after asset loading or on a vehicle swap.
  function refresh(cell, paint) {
    if (!paint || current === cell) return false;
    current = cell;
    return true;
  }
  return {
    bays, atDoor, atRear, board, swap, update, refresh, followSupervan,
    get supervan() { return supervan; },
    meshFor: bay => visible.get(bay),
    impact: impacts.impact, step: impacts.step,
  };
}
