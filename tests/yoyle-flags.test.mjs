import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BLOCK, readYoylePlan } from '../src/yoyle-plan.js';
import { parkingBays } from '../src/yoyle-vans.js';
import { vanContact } from '../src/supervan.js';

const bytes = readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url));
const plan = readYoylePlan(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const flags = [...plan.tiles.values()].flatMap(tile => tile.flags);

test('flag bases leave both lanes, intersections, pool decks and parking clear', () => {
  const bays = parkingBays(plan);
  for (const flag of flags) {
    const { x, z, halfX, halfZ } = flag;
    const i = Math.round(x / BLOCK), j = Math.round(z / BLOCK);
    assert.ok(BLOCK / 2 - Math.abs(x - i * BLOCK) >= 6.3 + halfX);
    assert.ok(BLOCK / 2 - Math.abs(z - j * BLOCK) >= 6.3 + halfZ);
    for (const pool of plan.tiles.get(i + j * 300).pools) {
      assert.ok(Math.abs(x - pool.x) >= pool.w / 2 + halfX || Math.abs(z - pool.z) >= pool.d / 2 + halfZ);
    }
    assert.ok(!bays.some(bay => vanContact(bay, bay.rotation, flag, 3.6, 5.5)));
  }
});

test('both rows of flags survive along the tower approach, clear of the bakery entrance', () => {
  const street = flags.filter(f => Math.abs(f.x + 52) < 8 && f.z > -205 && f.z < 0);
  assert.equal(street.length, 12);
  assert.ok(street.every(f => Math.abs(f.z - plan.bakery.z) > plan.bakery.d / 2));
});

test('flutter extremes stay outside the building fronts and the bakery awning', () => {
  assert.ok(flags.length > 5000);
  for (const tile of plan.tiles.values()) {
    for (const { x, z, angle, length, sway } of tile.flags) {
      const c = Math.cos(angle), s = Math.sin(angle);
      for (const b of tile.buildings) {
        const west = b.x - b.w / 2 - (b === plan.bakery ? 1.6 : 0);
        const east = b.x + b.w / 2;
        for (const u of [0, .5, 1]) for (const fold of [.94, .99]) for (const wind of [-sway, sway]) {
          const px = x + u * (length * fold * c + wind * s);
          const pz = z + u * (-length * fold * s + wind * c);
          assert.ok(px < west || px > east || Math.abs(pz - b.z) > b.d / 2,
            'Flag at ' + x + ', ' + z + ' intersects a building');
        }
      }
    }
  }
});
