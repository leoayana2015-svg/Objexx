import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { art } from './yoyle-surfaces.js';

const pi = Math.PI, tau = 2 * pi;
const brass = 0xf1b84e, gold = 0xffe787, iron = 0x363447, cream = 0xffefd3;
const themes = {
  berry: [0x763c84, 0xec83ba],
  clock: [0x13585b, 0x60cfc3],
  orbit: [0x333e8f, 0x77d4ff],
  kite: [0xa42d4c, 0xff896c],
  lantern: [0x803643, 0xfda84d],
};

function paving(dark, accent) {
  return art(1024, 1024, ctx => {
    ctx.fillStyle = '#958496';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let row = 0; row < 32; row++) for (let col = 0; col < 32; col++) {
      ctx.fillStyle = ['#f0d6b9', '#ebcfb3', '#e9c7ad', '#f2d5c3'][(row * 3 + col * 7) % 4];
      ctx.fillRect(32*col + 1, 32*row + 1, 30, 30);
    }
    ctx.strokeStyle = dark;
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 1000, 1000);
    ctx.translate(512, 512);
    for (const [r, color, pen] of [[251, dark, 12], [232, accent, 18], [202, dark, 4], [125, dark, 4]]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, tau);
      ctx.lineWidth = pen;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    for (let i = 0; i < 32; i++) {
      ctx.rotate(tau / 32);
      ctx.fillStyle = i % 2 ? dark : '#fff1b1';
      ctx.beginPath();
      ctx.moveTo(-8, 230); ctx.lineTo(0, 246); ctx.lineTo(8, 230); ctx.lineTo(0, i % 2 ? 219 : 203);
      ctx.fill();
    }
    // Soft contact shadows under the centerpiece and facing seats.
    ctx.fillStyle = '#49334c49';
    ctx.beginPath(); ctx.ellipse(14, 20, 120, 116, 0, 0, tau); ctx.fill();
    for (const s of [-1, 1]) {
      ctx.fillRect(s*170-96, -320, 208, 51);
      for (const z of [-108, 149]) ctx.fillRect(s*366-17, z-87, 55, 204);
    }
  });
}

function sign(plaza, color) {
  return art(1024, 288, ctx => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1024, 288);
    ctx.fillStyle = ctx.strokeStyle = '#fee7a5';
    ctx.lineWidth = 5;
    ctx.strokeRect(11, 11, 1002, 266);
    ctx.textAlign = 'center';
    ctx.font = 'bold 41px Arial, sans-serif';
    ctx.fillText('Y O Y L E    •    ' + plaza.district.toUpperCase(), 512, 78);
    ctx.fillStyle = '#fff6d9';
    ctx.font = 'bold 115px Georgia, serif';
    ctx.fillText(plaza.name, 512, 207, 912);
    for (const x of [174, 850]) ctx.fillRect(x-85, 57, 170, 4);
  });
}

function clockFace() {
  return art(512, 512, ctx => {
    ctx.fillStyle = '#fff0c5';
    ctx.fillRect(0, 0, 512, 512);
    ctx.translate(256, 256);
    ctx.lineCap = 'round';
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = '#363447';
      ctx.fillRect(i%5 ? -3 : -7, -235, i%5 ? 6 : 14, i%5 ? 15 : 51);
      ctx.rotate(tau/60);
    }
    ctx.strokeStyle = '#26314b';
    ctx.lineWidth = 23;
    ctx.beginPath();
    ctx.moveTo(-119,-79); ctx.lineTo(0,0); ctx.lineTo(159,-91);
    ctx.stroke();
    ctx.fillStyle = '#c95c40';
    ctx.beginPath(); ctx.arc(0,0,20,0,tau); ctx.fill();
  });
}

// Build only when approaching a plaza. Its furniture and monument share a
// single static mesh. Keep each sign and the one rotating sculpture separate.
function build(plaza) {
  const group = new THREE.Group();
  group.name = plaza.name;
  group.position.set(plaza.x, 0, plaza.z);
  group.rotation.y = plaza.angle;
  const [dark, accent] = themes[plaza.theme];
  const css = n => '#' + n.toString(16).padStart(6, '0');
  const pieces = [];
  const transform = new THREE.Matrix4();
  const tint = new THREE.Color();
  function part(g, color, x, y, z) {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute('uv');
    g.translate(x,y,z).applyMatrix4(transform);
    const values = new Float32Array(g.attributes.position.count * 3);
    tint.setHex(color);
    for (let i = 0; i < values.length; i += 3) tint.toArray(values, i);
    g.setAttribute('color', new THREE.BufferAttribute(values, 3));
    pieces.push(g);
  }
  const box = (x,y,z,w,h,d,col) => part(new THREE.BoxGeometry(w,h,d),col,x,y,z);
  const drum = (x,y,z,r,h,col,top=r,n=16) => part(new THREE.CylinderGeometry(top,r,h,n),col,x,y,z);
  const orb = (x,y,z,r,col) => part(new THREE.IcosahedronGeometry(r,1),col,x,y,z);
  function plane(g, map, x, y, z, yaw = 0) {
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map }));
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    group.add(mesh);
    return mesh;
  }
  const floor = plane(new THREE.PlaneGeometry(28,28).rotateX(-pi/2), paving(css(dark),css(accent)), 0,.003,-2);
  // Like the city streets, finish the ground layers before the solid props.
  floor.renderOrder = -.5;
  floor.material.depthFunc = THREE.AlwaysDepth;

  function bench() {
    for (const x of [-2.43, 2.43]) {
      box(x,.44,0,.19,.88,1.16,iron);
      box(x,1.22,-.57,.15,1.12,.15,iron);
      box(x,1.05,.45,.13,.45,.13,iron);
      box(x,1.27,0,.18,.11,1.03,dark);
      orb(x,1.81,-.57,.115,brass);
    }
    for (let i = 0; i < 4; i++) box(0,.82,-.37+i*.27,5.62,.16,.24,i%2 ? 0xaf572f : 0xd77b3a);
    for (let i = 0; i < 3; i++) box(0,1.07+i*.29,-.54,5.62,.238,.165,i === 2 ? dark : 0xb65c36);
  }
  function lamp() {
    drum(0,.34,0,.75,.68,dark,.85,10);
    drum(0,.69,0,.87,.11,brass,.87,10);
    for (let i=0;i<10;i++) {
      const x=.57*Math.cos(tau*i/10), z=.57*Math.sin(tau*i/10);
      orb(x,.81,z,.23,0x44744d);
      orb(x,1,z,.14,i%2 ? accent : cream);
    }
    drum(0,3,0,.135,4.45,iron,.095,8);
    for (const y of [1.26,4.47,4.95]) drum(0,y,0,.2,.16,brass);
    drum(0,5.17,0,.27,.35,dark,.49,8);
    orb(0,5.75,0,.6,0xfff4ad);
    drum(0,6.33,0,.56,.41,dark,.09,8);
    orb(0,6.56,0,.14,brass);
  }
  function marker(u,v) {
    box(0,.37,0,7,.74,1,dark);
    for (const x of [-3.28,3.28]) {
      box(x,1.86,0,.2,2.98,.2,iron);
      orb(x,3.47,0,.18,brass);
    }
    box(0,2.28,0,6.5,1.95,.19,brass);
    const map = sign(plaza, css(dark));
    for (const side of [-1,1]) plane(new THREE.PlaneGeometry(6.4,1.84),map,u,2.28,v+side*.1,side<0?pi:0);
    for (let i=0;i<14;i++) orb(-3.1+i*.48,.82,.02,.23,i%2?accent:cream);
  }
  function monument() {
    drum(0,.31,0,2.73,.62,dark,2.73,12);
    drum(0,.64,0,2.76,.13,brass,2.76,12);
    drum(0,.78,0,2.51,.2,cream,2.38,12);
    if (plaza.theme === 'berry') {
      drum(0,.9,0,2.28,.06,0x4ad7ef,2.28,32);
      drum(0,2.13,0,.78,2.5,dark,.4);
      drum(0,3.28,0,.66,.6,brass,1.43);
      for (let i=0;i<8;i++) {
        const arc = new THREE.QuadraticBezierCurve3(new THREE.Vector3(.55,3.4,0),
          new THREE.Vector3(2,4,0),new THREE.Vector3(2.09,.9,0));
        part(new THREE.TubeGeometry(arc,12,.078,5).rotateY(i*pi/4),0x8fe6ff,0,0,0);
      }
      part(new THREE.IcosahedronGeometry(2.05,1).scale(1,1.18,1),0x963be5,0,5.61,0);
      for (const side of [-1,1]) {
        part(new THREE.IcosahedronGeometry(1,1).scale(1.42,.44,.71).rotateZ(side*.57),
          side>0 ? 0x8ade50 : 0x48a655,side,8.34,0);
      }
      orb(-.78,6.56,1.67,.35,0xeabbff);
      orb(-1.27,6.08,1.55,.16,0xeabbff);
    } else if (plaza.theme === 'clock') {
      box(0,4.22,0,2.67,6.7,2.67,dark);
      for (const x of [-1.33,1.33]) for (const z of [-1.33,1.33]) box(x,4.27,z,.23,6.5,.23,brass);
      box(0,9.22,0,3.7,3.7,3.7,dark);
      for (const y of [7.32,11.12]) box(0,y,0,4.24,.26,4.24,brass);
      const map = clockFace();
      for(let n=0;n<4;n++) {
        const a = n*pi/2;
        part(new THREE.CylinderGeometry(1.75,1.75,.2,32).rotateX(pi/2).rotateY(a),brass,1.85*Math.sin(a),9.22,1.85*Math.cos(a));
        plane(new THREE.CircleGeometry(1.57,40),map,1.97*Math.sin(a),9.22,-2+1.97*Math.cos(a),a);
      }
      part(new THREE.ConeGeometry(3.14,3,4).rotateY(pi/4),accent,0,12.72,0);
      orb(0,14.33,0,.36,brass);
    } else if (plaza.theme === 'orbit') {
      drum(0,2.89,0,1.7,4,dark,.4,8);
      drum(0,4.7,0,.69,.28,brass);
      orb(0,7.35,0,1.55,0xfcb434);
      const bands = new THREE.Group();
      bands.position.set(0,7.35,-2);
      group.add(bands);
      for(let i=0;i<3;i++) {
        const r=2.86+i*.5;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r,.083,8,52),new THREE.MeshLambertMaterial({color:i===0?accent:gold}));
        ring.rotation.set(.36+i*.8,i*1.21,0);
        const planet = new THREE.Mesh(new THREE.IcosahedronGeometry(.44,1),
          new THREE.MeshLambertMaterial({color:[0xea648d,0x67c5ff,0x60e5a0][i]}));
        planet.position.set(r*Math.cos(i*2),r*Math.sin(i*2),0);
        ring.add(planet);
        bands.add(ring);
      }
      group.userData.spin = t => { bands.rotation.y=t*.36; };
    } else if (plaza.theme === 'kite') {
      drum(0,4.25,0,.19,7.1,iron,.12);
      const sail = new THREE.Shape();
      sail.moveTo(0,0); sail.lineTo(3.25,0); sail.lineTo(0,3.25); sail.closePath();
      for(let i=0;i<4;i++) {
        const panel = new THREE.ExtrudeGeometry(sail,{depth:.24,bevelEnabled:false})
          .rotateZ(i*pi/2).scale(1,1.32,1).rotateZ(-.31);
        part(panel,[0xffc228,0xef315b,0x2876de,0x913ddd][i],0,8.34,0);
      }
      part(new THREE.BoxGeometry(.16,8.64,.34).rotateZ(-.31),cream,0,8.34,.12);
      part(new THREE.BoxGeometry(6.55,.16,.34).rotateZ(-.31),cream,0,8.34,.12);
      const tail = [];
      for (let i=0;i<5;i++) {
        const x=-1.3+Math.sin(.85*i)*.63, y=4.45-i*.74;
        tail.push(new THREE.Vector3(x,y,.03));
        for (const side of [-1,1]) part(new THREE.ConeGeometry(.35,.65,4).rotateZ(side*pi/2),i%2?gold:accent,x+side*.32,y,.03);
      }
      part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tail),18,.042,6),iron,0,0,0);
    } else {
      for(const x of [-1.9,1.9]) for (const z of [-1.9,1.9]) drum(x,4, z,.22,6.5,dark,.19);
      for(const [y,r] of [[7.45,4.35],[8.72,3.35]]) {
        part(new THREE.CylinderGeometry(1.4,r,1.35,4).rotateY(pi/4),dark,0,y,0);
        part(new THREE.CylinderGeometry(r,r,.15,4).rotateY(pi/4),brass,0,y-.67,0);
      }
      orb(0,9.71,0,.47,brass);
      drum(0,4,0,.62,5.5,iron);
      part(new THREE.SphereGeometry(1.58,20,14).scale(1,1.41,1),accent,0,4,0);
      for(let i=-4;i<=4;i++) drum(0,4+i*.45,0,1.6*Math.sqrt(1-(i*.2)**2),.059,0x9e3829);
      for(const y of [1.86,6.14]) drum(0,y,0,.81,.38,brass);
    }
  }
  for (const {kind,u,v,yaw} of plaza.objects) {
    transform.makeRotationY(yaw).setPosition(u,0,v);
    if (kind==='bench') bench();
    else if (kind==='lamp') lamp();
    else if (kind==='sign') marker(u,v);
    else monument();
  }
  if (plaza.theme === 'kite' || plaza.theme === 'lantern') {
    // Festoon the two side aisles above the benches.
    transform.identity();
    for (const x of [-12.6,12.6]) {
      const cord = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x,6.3,8.8),
        new THREE.Vector3(x,4.8,-1.95), new THREE.Vector3(x,6.3,-12.7));
      part(new THREE.TubeGeometry(cord,28,.04,5),iron,0,0,0);
      for (let i=1;i<14;i++) {
        const {y,z} = cord.getPoint(i/14);
        if (plaza.theme === 'kite') {
          part(new THREE.ConeGeometry(.69,1.17,4).rotateX(pi).scale(.09,1,1),
            [0x2876de,0xffc228,0xef315b,0x913ddd][i%4],x,y-.57,z);
        } else {
          orb(x,y-.48,z,.44,i%2 ? accent : 0xffce77);
          for (const dy of [.46,-.46]) drum(x,y-.48+dy,z,.18,.16,dark);
        }
      }
    }
  }
  group.add(new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshLambertMaterial({vertexColors:true})));
  return group;
}

export function createPlazas(group, plazas) {
  const sites = new Map();
  return ({x,z},time) => {
    for(const plaza of plazas) {
      const near = Math.abs(plaza.x-x)<760 && Math.abs(plaza.z-z)<760;
      let mesh = sites.get(plaza);
      if (!mesh && near) {
        mesh = build(plaza);
        sites.set(plaza,mesh);
        group.add(mesh);
      }
      if (mesh) mesh.visible = near;
      if (near) mesh.userData.spin?.(time);
    }
  };
}
