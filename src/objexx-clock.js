import * as THREE from 'three';

const tau = Math.PI * 2;

// Read local civil time on every update. Returning from a suspended tab,
// midnight and changes of time zone all need the same calculation.
export function clockAngles(now) {
  const second = now.getSeconds() + now.getMilliseconds() / 1000;
  const minute = now.getMinutes() + second / 60;
  const hour = now.getHours() % 12 + minute / 60;
  return [hour * tau / 12, minute * tau / 60, second * tau / 60];
}

function clockDial() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.translate(256, 256);
  const ring = (radius, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, tau);
    ctx.fill();
  };
  const blue = '#152f48', gold = '#c68b31', cream = '#fff7d8';
  ring(257, blue);
  ring(246, gold);
  ring(240, cream);
  ring(232, blue);
  ring(229, cream);
  ring(138, gold);
  ring(135, cream);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = blue;
  ctx.font = 'bold 54px Georgia, serif';
  for (let n = 0; n < 60; n++) {
    const angle = n * tau / 60;
    ctx.save();
    ctx.rotate(angle);
    if (n % 5) ctx.fillRect(-2, -228, 4, 12);
    else ctx.fillRect(-5, -228, 10, 24);
    ctx.restore();
    if (!(n % 5)) ctx.fillText(String(n / 5 || 12), 172 * Math.sin(angle), -172 * Math.cos(angle) + 3);
  }
  ctx.fillStyle = '#a76a28';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('OBJEXX', 0, -79);
  const dial = new THREE.CanvasTexture(canvas);
  dial.colorSpace = THREE.SRGBColorSpace;
  dial.anisotropy = 4;
  return dial;
}

function pointer(length, width, tail) {
  const path = new THREE.Shape();
  path.moveTo(-width * .56, -tail);
  path.lineTo(-width, length * .79);
  path.lineTo(0, length);
  path.lineTo(width, length * .79);
  path.lineTo(width * .56, -tail);
  path.closePath();
  return new THREE.ShapeGeometry(path);
}

// Every face uses local +Y for twelve and +X for three. Rotate that local
// coordinate frame to face each street before placing the hands in it.
export function createTownClock(parent, x, y, z, dial = clockDial()) {
  const matrix = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const frames = Array.from({ length: 4 }, (_, i) => {
    const yaw = i * tau / 4;
    return new THREE.Matrix4().makeRotationY(yaw).setPosition(
      x + 3.96 * Math.sin(yaw), y, z + 3.96 * Math.cos(yaw));
  });

  function batch(name, geometry, material) {
    const mesh = new THREE.InstancedMesh(geometry, material, 4);
    mesh.name = 'Town clock • ' + name;
    frames.forEach((frame, face) => mesh.setMatrixAt(face, frame));
    parent.add(mesh);
    return mesh;
  }
  batch('dial', new THREE.CircleGeometry(2.47, 64), new THREE.MeshBasicMaterial({ map: dial }));
  batch('brass bezel', new THREE.TorusGeometry(2.5, .135, 8, 64),
    new THREE.MeshLambertMaterial({ color: 0xffbf45 }));
  batch('pin', new THREE.CylinderGeometry(.14, .14, .29, 16).rotateX(Math.PI/2).translate(0, 0, .15),
    new THREE.MeshBasicMaterial({ color: 0xd29229 }));

  const ink = new THREE.MeshBasicMaterial({ color: 0x152437 });
  const hands = [
    batch('hour', pointer(1.28, .145, .21), ink),
    batch('minute', pointer(1.96, .09, .27), ink),
    batch('second', pointer(2.16, .037, .44), new THREE.MeshBasicMaterial({ color: 0xcc3225 })),
  ];
  function update(now) {
    const angles = clockAngles(now);
    hands.forEach((hand, i) => {
      local.makeRotationZ(-angles[i]).setPosition(0, 0, .065 + i * .057);
      frames.forEach((frame, face) => hand.setMatrixAt(face, matrix.multiplyMatrices(frame, local)));
      hand.instanceMatrix.needsUpdate = true;
    });
  }
  update(new Date());
  return update;
}
