import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createSeatedRig } from './driver-pose.js';
import { installRecoveryCenter } from './van-recovery.js';
import { createCabinLights } from './van-lights.js';
import { cabinSize, cabinSeating } from './van-doors.js';
import { art } from './yoyle-surfaces.js';
import { createLiveGlass, createParkedGlass } from './van-windows.js';

export function createVanInteriors(parent) {
  const cabins = new Map();
  let active = null;
  return {
    get active() { return active; },
    enter(door, renderer, scene, player, exterior) {
      const pink = !!door.van.pink;
      if (!cabins.has(pink)) {
        const glass = pink ? createParkedGlass() : createLiveGlass();
        const cabin = { ...buildCabin(pink, glass.material), glass, pink };
        parent.add(cabin.room);
        cabins.set(pink, cabin);
      }
      active = cabins.get(pink);
      active.van = door.van;
      if (pink) active.glass.capture(renderer, scene, player, exterior, door.van);
      active.hatch = door.hatch;
      active.room.visible = true;
    },
    renderStreet(renderer, scene, camera, van) {
      if (active && !active.pink && van) active.glass.render(renderer, scene, camera, van);
    },
    leave() {
      active?.recovery?.reset();
      if (active) active.room.visible = false;
      active = null;
    },
  };
}

function buildCabin(pink, glass) {
  const room = new THREE.Group();
  room.name = pink ? 'FreeSmart Van interior' : 'FreeSmart Supervan interior';
  const { w, d, h } = cabinSize(pink);
  // A soft overhead fill keeps the ceiling and seat backs legible at every heading.
  room.add(new THREE.AmbientLight(0xffeedc, .63));
  const colliders = [];
  const { driver, chairs, seats } = cabinSeating(pink);
  const lights = pink ? null : createCabinLights(room);
  const solids = [], lamps = [];
  const black = 0x171521, shell = pink ? 0xffc8eb : 0x413e49;
  const trim = pink ? 0x884e77 : 0x25232e;
  const accent = pink ? 0xfb68bd : 0xffbf33;
  const top = h - .7;
  function part(geometry, color, x, y, z, turn = 0, lit = false) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.rotateY(turn).translate(x, y, z);
    const tint = new THREE.Color(color);
    const rgb = new Float32Array(g.attributes.position.count * 3);
    for (let n = 0; n < rgb.length; n += 3) tint.toArray(rgb, n);
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    (lit ? lamps : solids).push(g);
  }
  function box(x, y, z, a, b, c, color, r = 0, lit = false) {
    part(r ? new RoundedBoxGeometry(a, b, c, 2, r) : new THREE.BoxGeometry(a, b, c),
      color, x, y, z, 0, lit);
  }
  function block(x, z, width, depth) {
    colliders.push({ x, z, halfX: width / 2, halfZ: depth / 2, rotation: 0 });
  }
  function panel(x, y, z, width, height, angle, material) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    pane.position.set(x, y, z);
    pane.rotation.y = angle;
    room.add(pane);
  }
  function windowAt(x, y, z, width, height, angle) {
    part(new RoundedBoxGeometry(width + .26, height + .26, .12, 2, .06), black, x, y, z, angle);
    panel(x + .065 * Math.sin(angle), y, z + .065 * Math.cos(angle), width, height, angle, glass);
  }
  // The star panels, orange chair and multicolour switchboard follow the
  // side view in Well Rested. Keep a full walkable aisle between the seats.
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? .09 : .22;
    const a = i * Math.PI / 5;
    star[i ? 'lineTo' : 'moveTo'](r * Math.sin(a), r * Math.cos(a));
  }
  function badge(x, y, z, angle, bright = true) {
    lights.badge(x + .04*Math.sin(angle), y, z + .04*Math.cos(angle), angle, bright);
  }
  box(0, -.11, 0, 2*w, .22, 2*d, pink ? 0x71526d : 0xb5323a);
  box(0, h + .1, 0, 2*w, .2, 2*d, pink ? 0xffe7f1 : 0x36323e);
  box(0, h/2, -d-.1, 2*w, h, .2, shell);
  box(0, h/2, d+.1, 2*w, h, .2, shell);
  for (let z = -d + 1; z < d; z += 2) {
    box(0, .002, z, 2*w, .004, .025, trim);
    box(0, h-.025, z, 2*w, .05, .1, trim);
  }
  box(0, .012, 0, 2.02, .018, 2*d, pink ? 0xa96892 : 0x941f2d);
  for (const side of [-1, 1]) {
    const angle = -side * Math.PI/2;
    const edge = side*w;
    box(edge + side*.1, h/2, 0, .2, h, 2*d, shell);
    box(edge - side*.055, .18, 0, .11, .36, 2*d, trim);
    box(side*.96, .024, 0, .047, .008, 2*d, accent, 0, true);
    box(side*(w-.4), h-.22, 0, .82, .46, 2*d, trim, .21);
    for (const y of [.85, top]) {
      box(side*(w-.06), y, 0, .15, .38, 2*d, black);
      box(side*(w-.09), y, 0, .145, .31, 2*d, pink ? 0xb67398 : 0x675d69);
      for (let i = 0; i < 2*d-1; i++) {
        const bright = (i + (y < 1 ? 0 : 1)) % 3 !== 0;
        const light = pink ? 0xffe0f5 : y < 1 ? 0xff2847 : 0x56ff38;
        box(side*(w-.17), y, 1+i-d, .035, .14, .78, pink && bright ? light : trim, 0, pink && bright);
        lights?.strip(side, side*(w-.19), y, 1+i-d, i, light);
      }
    }
    const count = pink ? 2 : 4, span = 2*d/count;
    for (let j = 0; j < count; j++) {
      const z = -d + span*(j+.5);
      if (!pink && side === 1 && j === 3) continue; // recovery center
      if (!pink && side === 1 && j === 1) {
        // The big console is recessed between the windows.
        box(w-.2, 2.58, z-.26, .48, 3.02, span-.81, black, .14);
        const pads = [0xff164f,0x00caee,0xffdf00,0xa426f6, 0x48fa4a,0x4029ff,0xff2386,0xff790b,
          0x5e22ff,0x32ffcb,0xff0732,0xffe22d, 0xffa11f,0xf344fb,0x50ff30,0x2e8dff];
        pads.forEach((color, i) => {
          box(w-.45, 3.56 - Math.floor(i/4)*.65, z-.26 + (i%4-1.5)*.9 + (Math.floor(i/4)-1.5)*.10, .13, .54, .77, color, .055, true);
        });
        continue;
      }
      windowAt(side*(w-.025), (top+1.18)/2, z, span-.93, top-2.28, angle);
      if (!pink) {
        for (let k = 0; k < 5; k++) {
          badge(side*(w-.04), 1.54+k*.54, z-span/2+.035, angle, (k+j)%2 === 0);
          badge(side*(w-.04), 1.36, z+(k-2)*.85, angle, k%3 !== 1);
        }
      }
    }
    // The rear is a pair of split hatch doors, with stripe and grab handles.
    box(side*1.14, 1.86, d-.07, 2.27, 3.74, .18, trim, .08);
    box(side*1.14, 1.86, d-.17, 2.15, 3.51, .08, shell, .04);
    windowAt(side*1.14, 2.54, d-.21, 1.69, 1.45, Math.PI);
    box(side*1.14, .68, d-.22, 2.14, .13, .06, accent, 0, true);
    box(side*.28, 1.41, d-.32, .12, .61, .17, 0xd9dcea, .06);
  }
  const exit = art(384, 96, ctx => {
    ctx.fillStyle = '#144c39'; ctx.fillRect(0,0,384,96);
    ctx.fillStyle = '#abffcc'; ctx.font = 'bold 72px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('EXIT',192,75);
  });
  panel(0, h-.36, d-.14, 1.82, .455, Math.PI, new THREE.MeshBasicMaterial({ map: exit }));
  for (let z = -d + 2; z < d; z += 4) {
    box(0, h-.05, z, 2.6, .1, .59, trim, .05);
    box(0, h-.11, z, 2.38, .05, .41, 0xfff7e3, .025, true);
  }
  // Windshield, instrument binnacle, steering column and wheel.
  windowAt(0, (h+1.1)/2, -d+.04, 2*w-1.26, h-2.17, 0);
  box(0, .74, -d+.55, 2*w-.16, 1.5, 1.16, trim, .14);
  box(0, 1.5, -d+.68, 2*w-.21, .18, 1.32, shell, .085);
  box(0, .91, -d+1.14, 2*w-.49, .08, .09, accent, 0, true);
  block(0, -d+.68, 2*w, 1.36);
  const { x: driverX, z: seatZ } = driver;
  box(driverX, 1.64, -d+.89, 2.1, .46, .75, black, .19);
  for (let i=-4; i<5; i++) box(driverX+i*.185,1.7,-d+1.28,.12,.13,.06,i<3?0x6cfdae:0xff5b4b,0,true);
  // Align the seat with the same forward axis as the exterior driving rig.
  const driverSeat = new THREE.Group();
  driverSeat.position.set(driverX, 0, seatZ);
  driverSeat.rotation.y = Math.PI;
  room.add(driverSeat);
  const wheel = new THREE.Group();
  wheel.rotation.order = 'XYZ';
  wheel.rotation.x = .4;
  wheel.position.set(0, 1.73, 1.14);
  driverSeat.add(wheel);
  const rim = new THREE.MeshLambertMaterial({ color: black });
  const steel = new THREE.MeshLambertMaterial({ color: 0x888494 });
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.495, .065, 9, 40), rim));
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.BoxGeometry(.09,.49,.08).translate(0,-.245,0).rotateZ(2.094*i);
    wheel.add(new THREE.Mesh(spoke, steel));
  }
  wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.13,20).rotateX(Math.PI/2), rim));
  const shaft = new THREE.CylinderGeometry(.095,.095,1.43,12).rotateX(Math.PI/2).translate(0,0,.76);
  wheel.add(new THREE.Mesh(shaft, rim));
  const emblem = new THREE.ShapeGeometry(star).scale(.61,.61,1).rotateY(Math.PI).translate(0,0,-.072);
  wheel.add(new THREE.Mesh(emblem, new THREE.MeshBasicMaterial({ color: 0xfff58a })));
  for (const side of [-1, 1]) {
    box(driverX + side * .26, .13, seatZ - 1.26, .28, .23, .39, black, .04);
  }
  const upholstery = new THREE.MeshLambertMaterial({ vertexColors: true });
  function seat({ x, z, bench }, driving = false) {
    const color = driving ? accent : pink ? 0xffa6d4 : 0xd9d7d9;
    const width = pink ? 1.62 : bench ? 3.96 : 1.96;
    for (const offset of bench ? [-1, 1] : [0]) {
      box(x+offset,.12,z,1.29,.21,1.05,black,.1);
      box(x+offset,.39,z,.86,.6,.74,trim,.1);
    }
    box(x,.76,z,width,.34,1.42,black,.16);
    box(x,.81,z,width-.07,.3,1.37,color,.13);
    block(x, z + (driving ? .05 : -.13), width, driving ? 2.1 : 1.78);

    // Keep a single continuous cushion and backrest on each double bench.
    // Only the driver's back slides, with two brackets at the bottom.
    const sliding = driving && !pink;
    const first = solids.length;
    const bx = sliding ? 0 : x, bz = sliding ? 0 : z + .59;
    if (pink) {
      box(bx,1.64,bz,1.54,1.4,.3,black,.14);
      box(bx,1.64,bz,1.42,1.29,.31,color,.13);
      box(bx,1.95,bz+.16,.96,.065,.05,driving ? 0xffe48b : trim,.025);
    } else {
      // Curve the back towards the shoulders like the silver seats in 5d.
      function back(w, height, depth, tint) {
        const g = new RoundedBoxGeometry(w, height, depth, 4, .18);
        const vertices = g.getAttribute('position');
        for (let i = 0; i < vertices.count; i++) {
          const t = vertices.getY(i)/height + .5;
          vertices.setX(i, vertices.getX(i) * (1 - .36*t*t/w));
          vertices.setZ(i, vertices.getZ(i) + (sliding ? -1 : 1)*.10*t);
        }
        g.computeVertexNormals();
        part(g, tint, bx, 1.74, bz);
      }
      back(width-.01, 1.67, .34, black);
      back(width-.11, 1.56, .36, color);
      if (bench) {
        box(x,.96,z-.1,.025,.012,1.08,0x98949b);
        for (const side of [-1,1]) {
          const seam = new THREE.BoxGeometry(.023, 1.22, .012).rotateX(.064);
          part(seam, 0xaba7af, x, 1.74, bz+.05+side*.18);
        }
      }
    }
    if (sliding) {
      for (const side of [-1, 1]) box(side*.48,.8,-.12,.14,.3,.47,black,.06);
      const backrest = new THREE.Mesh(mergeGeometries(solids.splice(first)), upholstery);
      backrest.name = 'Driver backrest';
      backrest.rotation.y = Math.PI;
      backrest.position.z = -.59;
      driverSeat.add(backrest);
      return backrest;
    }
  }
  const backrest = seat(driver, true);
  const driverRig = pink ? null : createSeatedRig(driverSeat, wheel, .495, { backrest });
  for (const chair of chairs.slice(1)) seat(chair);
  if (!pink) {
    for (const side of [-1,1]) {
      for (let k = 0; k < 5; k++) badge(side*(w-.31), 1.83+.48*k, -d+.03, 0, k%2 === 0);
    }
  }
  const recovery = pink ? null : installRecoveryCenter({ room, box, block, panel, w });
  room.add(new THREE.Mesh(mergeGeometries(solids), upholstery));
  room.add(new THREE.Mesh(mergeGeometries(lamps), new THREE.MeshBasicMaterial({ vertexColors: true })));
  return {
    room, colliders, driverSeat, driverRig, recovery, updateLights: lights?.finish(),
    passengerRows: [{ x: 0, z: 0, seats }],
    bounds: { minX: -w+.12, maxX: w-.12, minZ: -d, maxZ: d-.29 },
  };
}
