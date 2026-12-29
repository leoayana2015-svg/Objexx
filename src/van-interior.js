import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cabinSize } from './van-doors.js';
import { art } from './yoyle-surfaces.js';

// Photograph the street once, from inside the actual parked van. The glass
// looks up that panorama by view direction, independent of the cabin's size.
function streetGlass() {
  const target = new THREE.WebGLCubeRenderTarget(384);
  const probe = new THREE.CubeCamera(.2, 1200, target);
  const material = new THREE.ShaderMaterial({
    uniforms: { street: { value: target.texture }, heading: { value: 0 } },
    vertexShader: `
      varying vec3 ray;
      varying vec2 pane;
      void main() {
        ray = (modelMatrix * vec4(position, 1.)).xyz - cameraPosition;
        pane = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform samplerCube street;
      uniform float heading;
      varying vec3 ray;
      varying vec2 pane;
      void main() {
        float s = sin(heading), c = cos(heading);
        vec3 outside = textureCube(street, vec3(c*ray.x+s*ray.z, ray.y, c*ray.z-s*ray.x)).rgb;
        float u = pane.x - .35*pane.y;
        float shine = step(.12,u)-step(.16,u)+step(.18,u)-step(.19,u);
        vec3 glass = mix(outside, vec3(1.,.88,.47), .14+.18*shine);
        gl_FragColor = vec4(glass,1.);
        #include <colorspace_fragment>
      }`,
  });
  function capture(renderer, scene, player, vehicle, van) {
    const p = van.root?.position ?? van;
    const heading = van.heading ?? van.rotation;
    material.uniforms.heading.value = heading + Math.PI;
    probe.position.set(p.x, 2.25, p.z);
    const showPlayer = player.visible, showVehicle = vehicle.visible;
    player.visible = vehicle.visible = false;
    try {
      probe.update(renderer, scene);
    } finally {
      player.visible = showPlayer;
      vehicle.visible = showVehicle;
    }
  }
  return { material, capture };
}

export function createVanInteriors(parent) {
  const glass = streetGlass();
  const cabins = new Map();
  let active = null;
  return {
    get active() { return active; },
    enter(door, renderer, scene, player, exterior) {
      glass.capture(renderer, scene, player, exterior, door.van);
      const pink = !!door.van.pink;
      if (!cabins.has(pink)) {
        const cabin = buildCabin(pink, glass.material);
        parent.add(cabin.room);
        cabins.set(pink, cabin);
      }
      active = cabins.get(pink);
      active.hatch = door.hatch;
      active.room.visible = true;
    },
    leave() {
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
    part(new THREE.ShapeGeometry(star), bright ? 0xfffc86 : 0x887b43, x, y, z, angle, true);
  }
  box(0, -.11, 0, 2*w, .22, 2*d, pink ? 0x71526d : 0x4d4453);
  box(0, h + .1, 0, 2*w, .2, 2*d, pink ? 0xffe7f1 : 0x36323e);
  box(0, h/2, -d-.1, 2*w, h, .2, shell);
  box(0, h/2, d+.1, 2*w, h, .2, shell);
  for (let z = -d + 1; z < d; z += 2) {
    box(0, .002, z, 2*w, .004, .025, trim);
    box(0, h-.025, z, 2*w, .05, .1, trim);
  }
  box(0, .012, 0, 2.02, .018, 2*d, pink ? 0xa96892 : 0x292934);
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
        box(side*(w-.17), y, 1+i-d, .035, .14, .78, bright ? light : trim, 0, bright);
      }
    }
    const count = pink ? 2 : 4, span = 2*d/count;
    for (let j = 0; j < count; j++) {
      const z = -d + span*(j+.5);
      if (!pink && side === 1 && j === 2) {
        // The big console is recessed between the windows.
        box(w-.2, 2.58, z, .48, 3.02, span-.7, black, .14);
        const pads = [0xff164f,0x00caee,0xffdf00,0xa426f6, 0x48fa4a,0x4029ff,0xff2386,0xff790b,
          0x5e22ff,0x32ffcb,0xff0732,0xffe22d, 0xffa11f,0xf344fb,0x50ff30,0x2e8dff];
        pads.forEach((color, i) => {
          box(w-.45, 3.56 - Math.floor(i/4)*.65, z + (i%4-1.5)*.9, .13, .54, .77, color, .055, true);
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
  const driverX = pink ? -1.72 : -2.43;
  const seatZ = -d + 3.45;
  box(driverX, 1.64, -d+.89, 2.1, .46, .75, black, .19);
  for (let i=-4; i<5; i++) box(driverX+i*.185,1.7,-d+1.28,.12,.13,.06,i<3?0x6cfdae:0xff5b4b,0,true);
  part(new THREE.CylinderGeometry(.095,.095,1.25,12).rotateX(1.03),black,driverX,1.62,-d+1.6);
  part(new THREE.TorusGeometry(.59,.084,9,40).rotateX(-.48),black,driverX,1.94,-d+2.12);
  for (let i=0;i<3;i++) {
    part(new THREE.BoxGeometry(.105,.57,.09).translate(0,-.28,0).rotateZ(2.094*i).rotateX(-.48),
      0x888494,driverX,1.94,-d+2.12);
  }
  part(new THREE.CylinderGeometry(.19,.19,.15,20).rotateX(1.09),trim,driverX,1.94,-d+2.12);
  badge(driverX,2.01,-d+2.23,0);
  function seat(x, z, driver = false) {
    const color = driver ? accent : pink ? 0xffa6d4 : 0x83818c;
    box(x,.12,z,1.56,.21,1.27,black,.1);
    box(x,.51,z,.98,.93,.85,trim,.1);
    box(x,1,z,1.84,.49,1.71,black,.22);
    box(x,1.05,z,1.74,.45,1.64,color,.21);
    box(x,1.99,z+.68,1.85,2.52,.54,black,.24);
    box(x,2.03,z+.69,1.76,2.36,.57,color,.25);
    box(x,2.68,z+.97,1.17,.075,.05,driver?0xffe48b:trim,.025);
    block(x,z,1.85,1.92);
  }
  seat(driverX, seatZ, true);
  seat(-driverX, seatZ);
  if (!pink) {
    for (const side of [-1,1]) {
      seat(side*2.85, -.99);
      seat(side*2.85, 4.73);
      for (let k = 0; k < 5; k++) badge(side*(w-.31), 1.83+.48*k, -d+.03, 0, k%2 === 0);
    }
  }
  room.add(new THREE.Mesh(mergeGeometries(solids), new THREE.MeshLambertMaterial({ vertexColors: true })));
  room.add(new THREE.Mesh(mergeGeometries(lamps), new THREE.MeshBasicMaterial({ vertexColors: true })));
  return { room, colliders, bounds: { minX: -w+.12, maxX: w-.12, minZ: -d, maxZ: d-.29 } };
}
