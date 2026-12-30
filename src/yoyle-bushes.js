import { MathUtils, Matrix4 } from 'three';
import { vanRearAxle, vanWheelBase } from './supervan.js';
import { bushSize } from './yoyle-posts.js';

// Overlapping leaf clusters make a continuous crown. The seven berries
// belong to individual outer branches, so only the ones hit go down.
const branches = [];
for (const count of [1, 6, 12]) {
  const outer = count === 12;
  const radius = outer ? .72 : count === 1 ? 0 : .38;
  for (let i = 0; i < count; i++) {
    const a = i * 2 * Math.PI / count + (count === 6 ? .24 : 0);
    branches.push({
      dx: Math.cos(a) * radius * bushSize.width / 2,
      dz: Math.sin(a) * radius * bushSize.depth / 2,
      width: outer ? .85 : 1.04,
      height: (outer ? 1.18 : count === 1 ? 1.76 : 1.56) + .09 * Math.sin(i * 4),
      color: [0x397648, 0x366f41, 0x41814c][i % 3],
      berry: outer && [0, 2, 4, 5, 7, 9, 11].includes(i),
    });
  }
}

// The driving box includes mirrors. Use the narrower body with rounded
// bumpers for foliage, then add the deeper tracks of the actual tires.
function bushPressure(x, z, width, length) {
  const dx = Math.abs(x) - Math.min(width, 1.81) + .42;
  const dz = Math.abs(z) - length + .55;
  const inset = .42 - (Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(0, Math.max(dx, dz)));
  const panel = .82 * MathUtils.smoothstep(inset, -.28, .32);
  const pink = length < 4;
  const rear = vanRearAxle(pink);
  const axle = Math.min(Math.abs(z - rear), Math.abs(z - rear - vanWheelBase(pink)));
  const tread = 1 - MathUtils.smoothstep(Math.abs(Math.abs(x) - 1.55), .13, .47);
  return Math.max(panel, tread * (1 - MathUtils.smoothstep(axle, .29, .79)));
}

export function createBushField(nearby, addGlobe, getBatch) {
  // Reuse the contact records each time the city streams in a new district.
  // Only hit branches store state on the permanent plan.
  const slots = [];
  const distant = { bush: {} };
  let next = 0;
  const matrix = new Matrix4();

  function press({ first, index, x, z, berryY }, pressure) {
    const batch = getBatch();
    const branch = branches[index];
    const width = branch.width * (1 + .24 * pressure);
    const height = branch.height * (1 - .94 * pressure);
    matrix.makeScale(width, height, width);
    matrix.setPosition(x, .024 + height * .47, z);
    batch.setMatrixAt(first, matrix);
    if (berryY) {
      const size = .48 + .1 * pressure;
      matrix.makeScale(size, .55 - .46 * pressure, size);
      matrix.setPosition(x, berryY * (1 - pressure) + .17 * pressure, z);
      batch.setMatrixAt(first + 1, matrix);
    }
    batch.instanceMatrix.needsUpdate = true;
  }

  function plant(prop, local, random) {
    for (let index = 0; index < branches.length; index++) {
      const branch = branches[index];
      const x = prop.x + branch.dx, z = prop.z + branch.dz;
      const { height, width } = branch;
      const box = local ? (slots[next++] ??= { halfX: .26, halfZ: .26, rotation: 0, bush: {} }) : distant;
      const bush = box.bush;
      const pressure = prop.pressed?.[index] || 0;
      box.x = bush.x = x;
      box.z = bush.z = z;
      box.height = height;
      bush.prop = prop;
      bush.index = index;
      bush.flat = pressure > .7;
      addGlobe(x, .024 + height * .47, z, width, height, width, branch.color);
      bush.first = getBatch().count - 1;
      bush.berryY = 0;
      if (branch.berry && random) {
        bush.berryY = height * (.84 + random() * .22);
        addGlobe(x, bush.berryY, z, .48, .55, .48, 0x8122af);
      }
      if (pressure) press(bush, pressure);
      if (local) nearby.push(box);
    }
  }

  function flattenBush(bush, position, heading, width, length) {
    const dx = bush.x - position.x, dz = bush.z - position.z;
    const c = Math.cos(heading), s = Math.sin(heading);
    const pressure = bushPressure(dx*c - dz*s, dx*s + dz*c, width, length);
    const { prop, index } = bush;
    if (pressure <= (prop.pressed?.[index] || 0) + .001) return;
    prop.pressed ??= new Float32Array(branches.length);
    prop.pressed[index] = pressure;
    bush.flat = prop.pressed[index] > .7;
    press(bush, prop.pressed[index]);
  }

  return { plant, flattenBush, reset() { next = 0; } };
}
