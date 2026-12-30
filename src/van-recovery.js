import * as THREE from 'three';
import { art } from './yoyle-surfaces.js';

// In the Supervan, local +Z runs along the right wall toward the rear.
const panelZ = 6.60;
const crankZ = panelZ + .38;
const slotZ = panelZ - 1.43;
const tau = Math.PI * 2;
const ease = THREE.MathUtils.smoothstep;

export function atRecoveryPanel({ x, z }) {
  return x > .5 && z > panelZ - 1.6 && z < panelZ + .85;
}

// The wall lettering, speaker, keys and slot share one surface. Use
// separate geometry for the crank so its pedal travels through the cabin.
export function installRecoveryCenter({ room, box, block, panel, w }) {
  const face = w - .255;
  const ink = 0x141119;
  box(w-.11, 2.6, panelZ, .27, 3.14, 5.40, 0x2c2b30);
  block(w-.15, panelZ, .30, 5.40);
  const plate = art(1080, 628, c => {
    c.fillStyle = '#29282b';
    c.fillRect(0, 0, 1080, 628);
    c.fillStyle = '#fffefb';
    c.font = '147px "Comic Sans MS", cursive';
    c.fillText('Leg-powered', 31, 154, 980);
    c.fillText('Recovery', 31, 323, 679);
    c.fillText('Center', 31, 494, 475);
    c.fillStyle = '#131314';
    c.fillRect(104, 546, 362, 34);
    c.fillStyle = '#050507';
    c.fillRect(110, 551, 348, 22);
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
      if (i*i+j*j >= 29) continue;
      c.fillStyle = '#101015';
      c.beginPath();
      c.arc(802+i*10, 244+j*10, 4, 0, tau);
      c.fill();
    }
    c.textAlign = 'center';
    c.font = 'bold 36px sans-serif';
    for (let i = 0; i < 26; i++) {
      const x = 704 + (i % 8) * 40, y = 414 + Math.floor(i/8)*42;
      c.fillStyle = '#09090a';
      c.fillRect(x, y, 39, 41);
      c.fillStyle = '#4c4a50';
      c.fillRect(x+1, y, 36, 36);
      c.fillStyle = '#e9e9ee';
      c.fillText(String.fromCharCode(65 + i), x + 19, y + 31);
    }
    c.fillStyle = '#07cd32';
    c.beginPath();
    c.arc(985, 533, 46, 0, tau);
    c.fill();
    c.fillStyle = 'white';
    c.fillText('GO', 985, 546);
  });
  const material = map => new THREE.MeshBasicMaterial({ map });
  panel(face, 2.6, panelZ, 5.4, 3.14, -Math.PI/2, material(plate));
  const display = art(352, 72, () => {});
  panel(face-.009, 2.37, panelZ+1.62, 1.76, .36, -Math.PI/2, material(display));
  let last;
  function write(text) {
    if (last === text) return;
    last = text;
    const c = display.image.getContext('2d');
    c.fillStyle = '#08080b';
    c.fillRect(0, 0, 352, 72);
    c.textAlign = 'center';
    c.fillStyle = '#49ff32';
    c.font = 'bold 54px monospace';
    c.fillText(text, 176, 55, 320);
    c.fillStyle = '#06061566';
    for (let y=0; y<72; y+=5) c.fillRect(0, y, 352, 2);
    display.needsUpdate = true;
  }
  write('ENTER NAME');

  const hinge = new THREE.Group();
  hinge.name = 'Leg-powered recovery center';
  hinge.position.set(face, 1.62, crankZ);
  hinge.rotation.y = -Math.PI/2;
  room.add(hinge);
  const crank = new THREE.Group();
  hinge.add(crank);
  const paint = new THREE.MeshLambertMaterial({ color: 0xc2358a });
  const dark = new THREE.MeshLambertMaterial({ color: ink });
  const pin = new THREE.MeshLambertMaterial({ color: 0xfc80be });
  const axis = new THREE.Vector3(0, 1, 0);
  function bar(a, b, radius, material) {
    const delta = b.clone().sub(a);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), 16), material);
    rod.position.lerpVectors(a, b, .5);
    rod.quaternion.setFromUnitVectors(axis, delta.normalize());
    crank.add(rod);
  }
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  bar(v(0,0,0), v(0,0,.11), .21, dark);
  bar(v(0,0,.06), v(0,0,.78), .125, paint);
  bar(v(0,0,.66), v(-.55,-.58,.66), .125, paint);
  bar(v(-.55,-.58,.53), v(-.55,-.58,1.38), .13, paint);
  bar(v(-.55,-.58,1.38), v(-.55,-.58,1.4), .104, pin);
  block(face-.68, crankZ-.25, 1.4, .92);

  // There's no health system. Run a repeatable local recovery of the
  // current avatar, without changing anyone else's character or location.
  let actor, elapsed = 0;
  function reset() {
    if (actor) {
      actor.pivot.scale.setScalar(1);
      actor.pivot.position.set(0,0,0);
      actor.pivot.rotation.set(0,0,0);
      actor.pivot.visible = false;
    }
    actor = null;
    elapsed = crank.rotation.z = 0;
    write('ENTER NAME');
  }
  function start(player) {
    actor = player;
    actor.velocity.set(0,0,0);
    actor.root.rotation.y = -Math.PI/2;
    actor.jumpQueued = false;
    update(0);
  }
  function update(dt) {
    if (!actor) return;
    elapsed += dt;
    const name = actor.characterId.toUpperCase();
    const { pivot, root } = actor;
    actor.jumpQueued = false;
    if (elapsed < 2) {
      const phase = ease(elapsed, .24, 2);
      write(elapsed < .51 ? name.slice(0, 1 + Math.floor(elapsed*6)) : 'GO ' + name);
      // Ride the end of the offset crank through two revolutions. The
      // character's shoes stay above the bar as the spindle turns.
      const a = crank.rotation.z = 2*tau*phase;
      const x = -.55*Math.cos(a) + .58*Math.sin(a);
      const y = -.55*Math.sin(a) - .58*Math.cos(a);
      root.position.set(face-1.06, 0, crankZ+x);
      pivot.position.y = 1.75 + y;
      pivot.rotation.z = .14*Math.sin(a);
      pivot.scale.setScalar(.79);
    } else if (elapsed < 3.32) {
      write('RECOVERED');
      const t = ease(elapsed, 2, 2.98);
      const hop = Math.max(0, (elapsed-3)/.32);
      root.position.set(face - .18 - 2.30*t, 0, slotZ);
      pivot.rotation.z = 0;
      pivot.rotation.x = (1-t)*1.48;
      pivot.position.y = 1.32*(1-t) + .49*Math.sin(Math.PI*t) + .13*Math.sin(hop*Math.PI);
      pivot.scale.setScalar(.03 + .97*t);
    } else reset();
  }
  function frame(camera) {
    camera.position.set(face - 6.08, 2.66, panelZ - 1.12);
    camera.lookAt(face, 2.18, panelZ);
    actor.pivot.visible = true;
  }
  return { start, update, frame, reset, get busy() { return !!actor; } };
}
