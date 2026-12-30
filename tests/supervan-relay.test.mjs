import assert from 'node:assert/strict';
import test from 'node:test';
import { createSupervanRelay } from '../server/supervan-relay.mjs';
import { SIDE_REST } from '../src/van-corner.js';

const driver = { id: 'd', placeId: 'yoyle', x: 10, y: .5, z: 10 };
const van = { x: 9, z: 9, heading: 0, speed: 5, sinking: false };

function setup() {
  const guest = { id: 'g', placeId: 'city', x: 0, y: 0, z: -20 };
  const players = new Map([driver, guest].map(state => [state.id, { state, socket: [] }]));
  const rides = createSupervanRelay(players, (out, message) => out.push(message.van));
  const latest = place => rides.snapshots().find(v => v.placeId === place);
  return { guest, players, rides, latest };
}

test('independent city drivers release on place change, omission and last departure', () => {
  const { guest, players, rides, latest } = setup();
  rides.update(driver, van);
  rides.update(guest, { ...van, x: 0, z: -21 });
  assert.equal(latest('city').driverId, guest.id);
  assert.equal(latest('yoyle').driverId, driver.id);
  rides.update({ ...driver, placeId: 'city' });
  assert.equal(latest('yoyle').driverId, null);
  assert.equal(latest('yoyle').speed, 0);
  assert.equal(latest('city').driverId, guest.id);
  rides.update(guest);
  assert.equal(latest('city').driverId, null);
  players.delete(guest.id);
  rides.leave(guest.id);
  assert.equal(rides.snapshots().length, 2);
  players.delete(driver.id);
  rides.leave(driver.id);
  assert.deepEqual(rides.snapshots(), []);
});

test('relay accepts only finite, nearby outdoor poses and derives identity from the socket', () => {
  const { guest, rides } = setup();
  const send = (patch, where) => rides.update({ ...driver, ...where }, { ...van, ...patch }, 100);
  send({ x: 300 });
  send({ x: 5514 }, { x: 5512 });
  send({ z: '9' });
  send({ speed: Infinity });
  send({ heading: NaN });
  send({ sinking: 'false' });
  send({}, { insideHouseId: 'van-0' });
  send({}, { placeId: 'neighborhood' });
  send({}, { y: 162 });
  assert.deepEqual(rides.snapshots(), []);
  send({ speed: 300, placeId: 'city', driverId: guest.id, name: 'Guest' });
  const expected = [{ ...van, speed: 42, placeId: 'yoyle', driverId: driver.id }];
  assert.deepEqual(rides.snapshots(), expected);
  send({ x: 2000 }, { x: 2001 });
  rides.update({ ...driver, id: guest.id }, { ...van, parked: true }, 100);
  assert.deepEqual(rides.snapshots(), expected);
});

test('sinking allows independent swimming and safe recovery, with dry parking on disconnect', () => {
  const { rides, players, latest } = setup();
  const sinking = { ...van, z: 12, sinking: true };
  rides.update(driver, van);
  rides.update(driver, sinking);
  const swimmer = { ...driver, x: 45, y: -2 };
  rides.update(swimmer, { ...sinking, z: 17 });
  assert.equal(latest('yoyle').z, 17);
  rides.update(swimmer, { ...sinking, z: 450 });
  rides.update(swimmer, { ...van, x: 420, parked: true });
  assert.equal(latest('yoyle').z, 17);
  assert.equal(latest('yoyle').driverId, driver.id);
  rides.update(swimmer, { ...van, x: 74, parked: true });
  assert.deepEqual(latest('yoyle'), { ...van, placeId: 'yoyle', x: 74, driverId: null, speed: 0 });

  rides.update(driver, van);
  rides.update(driver, sinking);
  players.delete(driver.id);
  rides.leave(driver.id);
  assert.deepEqual(latest('yoyle'), { ...van, placeId: 'yoyle', driverId: null, speed: 0 });
});

test('the last valid update starts the ten-second timer and a stale driver cannot resume automatically', () => {
  const { rides, guest, latest } = setup();
  rides.update(driver, van, 0);
  rides.update(driver, { ...van, x: 11 }, 1400);
  rides.update(driver, { ...van, x: 800 }, 6100);
  rides.update(guest, undefined, 11399);
  assert.equal(latest('yoyle').driverId, driver.id);
  rides.update(guest, undefined, 11400);
  const parked = { ...van, placeId: 'yoyle', x: 11, speed: 0, driverId: null };
  assert.deepEqual(latest('yoyle'), parked);
  rides.update(driver, van, 11401);
  rides.update(driver, van, 11801);
  assert.deepEqual(latest('yoyle'), parked);
  rides.update(driver, undefined, 11900);
  rides.update(driver, van, 12000);
  assert.equal(latest('yoyle').driverId, driver.id);
});

test('timing out while sinking parks on dry land and frees the van for another driver', () => {
  const { rides, guest, latest } = setup();
  rides.update(driver, van, 0);
  rides.update(driver, { ...van, sinking: true, x: 13 }, 100);
  rides.update({ ...driver, x: 15 }, van, 10100);
  assert.deepEqual(latest('yoyle'), { ...van, placeId: 'yoyle', speed: 0, driverId: null, sinking: false });
  rides.update({ ...driver, id: guest.id }, van, 10150);
  assert.equal(latest('yoyle').driverId, guest.id);
});

test('the optional steering pose is bounded and resets on parking or disconnect', () => {
  const { rides, players, latest } = setup();
  for (const [steering, expected] of [[1, .8], [-3, -.8], [.52, .52], ['.2', undefined], [NaN, undefined]]) {
    rides.update(driver, { ...van, steering });
    assert.equal(latest('yoyle').steering, expected);
  }
  rides.update(driver, { ...van, steering: .5, parked: true });
  assert.equal(latest('yoyle').steering, undefined);
  rides.update(driver, { ...van, steering: .3 });
  players.delete(driver.id);
  rides.leave(driver.id);
  assert.equal(latest('yoyle').steering, undefined);
});

test('turbo permits only bounded high-speed Supervan travel and preserves ordinary speed checks', () => {
  const { rides, latest } = setup();
  const send = (x, speed, turbo, time) =>
    rides.update({ ...driver, x }, { ...van, x, speed, turbo }, time);
  send(0, 55, 'true', 0);
  assert.equal(latest('yoyle').speed, 42);
  send(60, 55, false, 1000);
  assert.equal(latest('yoyle').x, 0);
  send(60, 55, true, 1000);
  assert.equal(latest('yoyle').x, 60);
  assert.equal(latest('yoyle').speed, 55);
  send(137, 999, true, 2000);
  assert.equal(latest('yoyle').x, 60);
  send(115, 999, true, 2000);
  assert.equal(latest('yoyle').speed, 60);
  send(175, 40, false, 3000);
  assert.equal(latest('yoyle').x, 175);
  assert.equal(latest('yoyle').speed, 40);
  send(235, 40, true, 4000);
  assert.equal(latest('yoyle').x, 175);
  send(175, -900, true, 4000);
  assert.equal(latest('yoyle').speed, -10);
});

test('the relay bounds the two roll angles and only keeps a fully tipped pose on parking', () => {
  const { rides, latest } = setup();
  const read = () => latest('yoyle');
  rides.update(driver, { ...van, roll: '1', lean: Infinity });
  assert.deepEqual(read(), { ...van, placeId: 'yoyle', driverId: driver.id });
  rides.update(driver, { ...van, roll: -200, lean: 200 });
  assert.equal(read().roll, -SIDE_REST);
  assert.equal(read().lean, .12);
  rides.update(driver, { ...van, roll: .35, lean: -.08 }, 1000);
  assert.equal(read().roll, .35);
  assert.equal(read().lean, -.08);
  rides.expire(11000);
  assert.deepEqual(read(), { ...van, placeId: 'yoyle', driverId: null, speed: 0 });
  rides.update(driver);
  rides.update(driver, { ...van, roll: -1.22, lean: -.08 });
  rides.leave(driver.id);
  assert.deepEqual(read(), { ...van, placeId: 'yoyle', driverId: null, speed: 0, roll: -SIDE_REST });
});

test('a nearby helper can right the parked van once without claiming it or moving it across the map', () => {
  const { rides, latest, players, guest } = setup();
  const read = () => latest('yoyle');
  const helper = { ...driver, id: guest.id, y: 0 };
  const tipped = { ...van, speed: 0, roll: SIDE_REST };
  const push = { ...van, x: 9.04, speed: 0, parked: true, upright: true };
  rides.update(helper, push);
  assert.equal(read(), undefined);
  rides.update(driver, tipped);
  rides.update(helper, push);
  rides.update(driver, push);
  assert.equal(read().driverId, driver.id);
  assert.equal(read().roll, SIDE_REST);
  rides.update(driver, { ...tipped, parked: true });
  const parked = { ...tipped, placeId: 'yoyle', driverId: null };
  assert.deepEqual(read(), parked);
  for (const change of [{ x: 30 }, { y: 2 }, { y: NaN }, { insideHouseId: 'van-0' }, { placeId: 'city' }]) {
    rides.update({ ...helper, ...change }, push);
    assert.deepEqual(read(), parked);
  }
  for (const change of [{ x: 12 }, { z: Infinity }, { heading: 1 }, { sinking: true }, { speed: 8 },
    { parked: false }, { upright: false }, { roll: .2 }, { lean: .1 }]) {
    rides.update(helper, { ...push, ...change });
    assert.deepEqual(read(), parked);
  }
  rides.update(helper, van);
  assert.deepEqual(read(), parked);
  rides.update(helper, push);
  const recovered = { ...van, x: push.x, speed: 0, driverId: null, placeId: 'yoyle' };
  assert.deepEqual(read(), recovered);
  for (const client of players.values()) assert.deepEqual(client.socket.at(-1), recovered);
  rides.update(helper, { ...push, x: 10 });
  assert.deepEqual(read(), recovered);
  rides.update(driver, van);
  assert.equal(read().driverId, driver.id);
});

test('pool ejection and recovery cannot carry a corner roll to dry land', () => {
  const { rides, latest } = setup();
  rides.update(driver, van);
  rides.update(driver, { ...van, sinking: true, roll: 1, lean: .07 });
  assert.equal(latest('yoyle').roll, undefined);
  assert.equal(latest('yoyle').lean, undefined);
  rides.update(driver, { ...van, parked: true, roll: SIDE_REST });
  assert.deepEqual(latest('yoyle'), { ...van, speed: 0, driverId: null, placeId: 'yoyle' });
});
