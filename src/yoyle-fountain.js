import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createWaveField, FLOOR_Y } from './pool-physics.js';
import { createSpray } from './pool-water.js';

const tau = 2 * Math.PI;

// Revolved stonework, from the outside edge across the lip and down to
// the floor. The outer pool is open below ground, even under the column.
function stonework(group, basin) {
  const pieces = [];
  function add(shape, color) {
    const tint = new THREE.Color(color);
    const colors = new Float32Array(shape.attributes.position.count*3);
    for (let i=0; i<colors.length; i+=3) tint.toArray(colors,i);
    shape.setAttribute('color', new THREE.BufferAttribute(colors,3));
    pieces.push(shape);
  }
  const mint = 0x64cdc1, dark = 0x328e89, pale = 0x94e7d6;
  const lathe = (color, ...points) =>
    add(new THREE.LatheGeometry(points.map(([r,y]) => new THREE.Vector2(r,y)), 72), color);
  const r = basin.radius, h = basin.lip;
  lathe(mint, [r+.92,-.08],[r+.92,.04],[r+.36,.1],[r+.34,h-.16],
    [r+basin.rim,h-.12],[r+basin.rim,h],[r+.38,h+.05],[r,h+.05],[r-.035,h],[r-.035,h-.11],
    [r,h-.17],[r,FLOOR_Y],[0,FLOOR_Y]);
  lathe(dark,[r+.37,.08],[r+.37,.16],[r+.34,.17]);
  lathe(pale,[r+.45,h-.08],[r+.45,h],[r+.4,h+.046],[r,h+.06]);
  // Mouldings on the plinth, neck and bowl share one profile. Use
  // rounded transitions so the light travels across them as you orbit.
  const deep = 0x369c9c, edge = 0x83e1d2, c = basin.core;
  lathe(mint, [c,FLOOR_Y-.05],[c,1.97],[c-.03,2.02],[c-.1,2.07],
    [1.72,2.07],[1.65,2.12],[1.55,2.23],[1.53,2.35]);
  lathe(deep,[c+.013,1.84],[c+.013,1.97],[c-.022,2.01]);
  lathe(edge,[c-.07,1.97],[c+.026,2],[c+.039,2.06],[c-.012,2.12],
    [1.79,2.12],[1.68,2.15],[1.61,2.2]);
  lathe(mint,[1.48,2.19],[1.61,2.21],[1.67,2.28],[1.67,2.36],[1.58,2.43],[1.38,2.46]);

  // Cut twelve broad, rounded flutes into one tapered shaft. Fading the
  // cuts at either end leaves solid stone where the collars meet it.
  const rows = [[2.38,0],[2.49,.12],[2.65,.83],[2.8,1],[4.9,1],[6.94,1],[7.1,.72],[7.25,0]];
  const segments = 12*12;
  const shaft = new THREE.LatheGeometry(rows.map(([y]) =>
    new THREE.Vector2(1.51-.054*(y-2.38),y)),segments);
  add(shaft, mint);
  const { position, color } = shaft.attributes;
  const tint = new THREE.Color(), recess = new THREE.Color(deep);
  for (let j=0; j<=segments; j++) {
    const a = tau*j/segments;
    const groove = Math.sqrt(Math.max(0, .44-.56*Math.cos(12*a)));
    rows.forEach(([,weight],k) => {
      const i = j*rows.length+k;
      const cut = groove*weight;
      position.setX(i,position.getX(i)-.119*cut*Math.sin(a));
      position.setZ(i,position.getZ(i)-.119*cut*Math.cos(a));
      tint.set(edge).lerp(recess, .52*cut+.29*(1-weight));
      color.setXYZ(i,tint.r,tint.g,tint.b);
    });
  }
  shaft.computeVertexNormals();
  lathe(deep,[1.23,7.17],[1.3,7.21],[1.34,7.27],[1.36,7.46]);
  lathe(edge,[1.24,7.13],[1.38,7.17],[1.4,7.23],[1.39,7.3],[1.3,7.32]);
  lathe(mint,[1.29,7.33],[1.36,7.41],[1.4,7.56],[1.5,7.68],[1.69,7.76],
    [1.96,7.85],[2.29,8.01],[2.52,8.19],[2.71,8.4],[2.84,8.64],
    [2.9,8.9],[2.91,9.02],[2.69,9.02],[2.62,8.79],[0,8.73]);
  lathe(deep,[2.86,8.77],[2.93,8.81],[2.96,8.89],[2.93,8.96]);
  lathe(edge,[2.9,8.91],[2.99,8.94],[3.02,9.01],[2.99,9.08],
    [2.91,9.11],[2.72,9.11],[2.66,9.07],[2.65,8.93]);
  lathe(mint,[.56,8.7],[.57,9.05],[.53,9.14],[.43,9.22],[.39,11.62],
    [.43,11.78],[.55,11.87],[.84,11.92],[1.12,12.02],[1.32,12.14],
    [1.43,12.3],[1.49,12.48],[1.34,12.53],[1.22,12.38],[0,12.32]);
  lathe(edge,[1.44,12.41],[1.53,12.46],[1.55,12.54],[1.51,12.6],[1.32,12.6],[1.28,12.49]);

  // Long strands tuck behind the capital and catch again on the plinth.
  // Give each leaf a pointed tip and a fold down its center.
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute('position', new THREE.Float32BufferAttribute([
    0,0,0, -.13,-.13,.04, -.105,-.31,.065, 0,-.5,.15,
    .105,-.31,.065, .13,-.13,.04, 0,-.21,.12,
  ],3));
  leaf.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);
  leaf.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(14),2));
  leaf.computeVertexNormals();
  for (const [turn, length, sign] of [[-1.11,1,1],[1.25,.73,-1],[3.32,.93,1]]) {
    const points = [];
    function point(r,y,a) {
      const angle = turn+sign*a;
      points.push(new THREE.Vector3(r*Math.sin(angle),y,r*Math.cos(angle)));
    }
    point(2.32,8.95,-.18);
    point(2.74,9.19,-.09);
    point(3.05,9.13,.03);
    point(3.04,8.78,.14);
    point(2.88,8.32,.25);
    point(2.32,7.85,.4);
    point(1.58,7.48,.43);
    for (let i=0;i<=20;i++) {
      const t = i/20;
      const a = .38 + t*.72 - .47*Math.sin(t*8.4);
      point(1.38+.32*t+.33*Math.max(0,(t-.85)/.15),7.15-length*5.01*t,a);
    }
    const vine = new THREE.CatmullRomCurve3(points);
    add(new THREE.TubeGeometry(vine, 76, .053, 7, false),0x285728);
    for (let i=0; i<20; i++) {
      const p = vine.getPointAt((i+.45)/20), side = i%2 ? 1 : -1;
      const a = Math.atan2(p.x,p.z);
      const size = .84+.36*Math.sin(i*2.83)**2;
      add(leaf.clone().scale(size,size,size).rotateZ(side*(.64+.29*Math.cos(i*1.52)))
        .rotateY(a).translate(p.x,p.y,p.z),[0x42731f,0x22652c,0x479339][i%3]);
    }
  }
  const stone = new THREE.Mesh(mergeGeometries(pieces),new THREE.MeshLambertMaterial({
    vertexColors:true, side:THREE.DoubleSide,
  }));
  stone.name = 'Turquoise basins and vines';
  group.add(stone);
}

// Iridescent bands move with the wave slopes. Leave a clearer patch above
// a submerged swimmer so steering remains legible through the pale oil.
function oilMaterial() {
  return new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, fog:true, side:THREE.DoubleSide,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      time:{value:0}, wake:{value:new THREE.Vector4()},
    },
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 local, slope;
      void main() {
        local = position;
        slope = normal;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform vec4 wake;
      uniform float time;
      varying vec3 local, slope;
      void main() {
        vec2 p = local.xz;
        vec3 n = normalize(slope);
        float swirl = sin(p.y*1.25 + time*.9) + .5*sin(dot(p,vec2(.82,.38)) - time);
        float film = sin(dot(p,vec2(1.1,.66)) + swirl*.53 + 3.8*n.x + 2.2*n.z - time*.48);
        vec3 tint = mix(vec3(.673,.416,.99), vec3(.99,.844,.596), smoothstep(-.05,.64,film));
        float wakeDist = length(p-wake.xy);
        float ring = smoothstep(.79,.96,sin(18.*wakeDist - time*7. + swirl)) *
          smoothstep(.35,.67,wakeDist) * (1.-smoothstep(.8,1.95,wakeDist))*wake.z;
        float glint = smoothstep(.08,.31,length(n.xz)) + .19*smoothstep(.91,.995,film) + ring;
        tint = mix(tint,vec3(1.,.984,.961),clamp(glint,0.,1.));
        float clear = (1.-smoothstep(1.3,3.3,wakeDist))*wake.w;
        gl_FragColor = vec4(tint, .90 - .59*clear);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
}

export function createFountain(parent, basin, waterline) {
  const group = new THREE.Group();
  group.name = 'Yoyle Fountain';
  group.position.set(basin.x,0,basin.z);
  parent.add(group);
  stonework(group, basin);
  const field = createWaveField(basin);
  const oil = oilMaterial(), wake = oil.uniforms.wake.value;
  const surface = new THREE.RingGeometry(basin.core-.01, basin.radius+.01, 112, 29).rotateX(-Math.PI/2);
  const mesh = new THREE.Mesh(surface,oil);
  mesh.name = 'Yoyle Oil';
  mesh.position.y = basin.surface;
  group.add(mesh);
  for (const [y,inner,outer] of [[9.01,.53,2.72],[12.5,0,1.34]]) {
    const tier = new THREE.Mesh(new THREE.RingGeometry(inner,outer,64).rotateX(-Math.PI/2),oil);
    tier.position.y = y;
    group.add(tier);
  }
  const spray = createSpray(parent,waterline,'Oil splashes',basin.surface,0xfde5ff);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1,9,6),
    new THREE.MeshPhongMaterial({color:0xf2cffc,shininess:70}),18);
  const matrix = new THREE.Matrix4();
  group.add(drops);
  let time = 0;

  function heightAt(_, x, z) {
    const u=x-basin.x, v=z-basin.z;
    return basin.surface + .036*Math.sin(u*1.7+time*1.9+v*.72) +
      .025*Math.cos(v*2.13-u*.64-time*1.47) + field.sample(x,z);
  }
  function update(dt, position) {
    time += dt;
    oil.uniforms.time.value = time;
    if (Math.hypot(position.x-basin.x,position.z-basin.z) > 96) return;
    wake.z = Math.max(0,wake.z-dt*2);
    wake.w = Math.max(0,wake.w-dt*2);
    spray.update(dt);
    for (let i=0;i<drops.count;i++) {
      const a = Math.floor(i/3)*tau/6;
      const t = (time*.85+i*.33+.063*Math.floor(i/3)) % 1;
      const r = 3.02+t*.56;
      const u = Math.sin(a)*r, v = Math.cos(a)*r;
      const s = i%3 === 0 ? .097 : .064;
      drops.setMatrixAt(i,matrix.makeScale(s,s*(1+t*2.4),s).setPosition(u,9.05-(9.05-basin.surface)*t*t,v));
      if (t < dt*.85) field.disturb(basin.x+3.58*Math.sin(a),basin.z+3.58*Math.cos(a),.86,2.6);
    }
    drops.instanceMatrix.needsUpdate = true;
    field.advance(dt);
    const p = surface.attributes.position;
    for (let i=0;i<p.count;i++)
      p.setY(i,heightAt(basin,p.getX(i)+basin.x,p.getZ(i)+basin.z)-basin.surface);
    p.needsUpdate = true;
    surface.computeVertexNormals();
  }
  function touch(state,p,velocity,entry,dt) {
    const speed = Math.hypot(velocity.x,velocity.z);
    const deep = p.y < -1.7;
    wake.set(p.x-basin.x,p.z-basin.z,deep ? 0 : 1,deep ? 1 : .33);
    state.stroke -= dt;
    if (!entry && state.stroke>0) return;
    state.stroke = .35 - Math.min(.19,.037*speed);
    if (!deep) field.disturb(p.x,p.z,entry ? 2.2 : 1.2,entry ? 11 : .8+speed*.86);
    if (entry || speed>.5 || deep) spray.emit(p,entry ? 30 : 4,entry ? 1.1 : .42,deep);
  }
  update(0,basin);
  return { heightAt, update, touch };
}
