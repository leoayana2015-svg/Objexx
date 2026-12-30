import * as THREE from 'three';
import { dryCabin, waterlineUniforms } from './van-waterline.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RIVER_FLOOR_Y } from './river-physics.js';
import { WATER_Y } from './pool-physics.js';
import { createSpray } from './pool-water.js';
import { ROAD_WIDTH } from './yoyle-plan.js';
import { art } from './yoyle-surfaces.js';

function repeat(texture) {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// The two reaches meet at the elbow. Only the six outside edges are walls,
// so a diver rounding the bend never encounters a seam across the channel.
function channel(group, plan, random, showDiver) {
  const [north, east] = plan.water;
  const left = north.x - north.w / 2, innerX = north.x + north.w / 2;
  const top = north.z - north.d / 2, bottom = north.z + north.d / 2;
  const right = east.x + east.w / 2, innerZ = east.z + east.d / 2;
  const outline = [[left, top], [right, top], [right, innerZ],
    [innerX, innerZ], [innerX, bottom], [left, bottom]];
  function batch(name, parts, options) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial(options));
    mesh.name = name;
    group.add(mesh);
    return mesh;
  }

  const stone = art(512, 256, c => {
    c.fillStyle = '#2b4861';
    c.fillRect(0, 0, 512, 256);
    for (let j = 0; j < 8; j++) {
      for (let x = -(j % 2) * 32; x < 512; x += 64) {
        c.fillStyle = ['#6183a0', '#51748d', '#517c99', '#647589'][Math.floor(random() * 4)];
        c.fillRect(x + 1, j * 32 + 1, 62, 30);
      }
    }
    const shade = c.createLinearGradient(0, 0, 0, 256);
    shade.addColorStop(0, '#b799a7');
    shade.addColorStop(.12, '#89cce7aa');
    shade.addColorStop(1, '#06183fd9');
    c.fillStyle = shade;
    c.fillRect(0, 0, 512, 256);
  });
  batch('River embankments', outline.map(([x, z], i) => {
    const [u, v] = outline[(i + 1) % outline.length];
    const length = Math.hypot(u - x, v - z);
    const side = new THREE.PlaneGeometry(length, -RIVER_FLOOR_Y);
    const uv = side.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setX(j, uv.getX(j) * length / 16);
    return side.rotateY(Math.atan2(z - v, u - x)).translate((x + u) / 2, RIVER_FLOOR_Y / 2, (z + v) / 2);
  }), { map: repeat(stone) });

  const gravel = art(512, 512, c => {
    c.fillStyle = '#22588d';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1300; i++) {
      const x = random() * 512, z = random() * 512, r = 1 + random() * 5;
      c.fillStyle = i % 4 ? '#11346956' : '#75bfce77';
      c.beginPath();
      c.ellipse(x, z, r, r * .65, random(), 0, 2 * Math.PI);
      c.fill();
    }
  });
  batch('Yoyle riverbed', plan.water.map(({ x, z, w, d }) => {
    const bed = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, RIVER_FLOOR_Y, z);
    const uv = bed.attributes.uv, p = bed.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 19, p.getZ(i) / 19);
    return bed;
  }), { map: repeat(gravel) });
  // Narrow decks sit above the waterline, with room to dive underneath.
  const decks = batch('Bridge undersides', plan.crossings.map(({ x, z, vertical, width }) =>
    new THREE.BoxGeometry(vertical ? ROAD_WIDTH : width, .12, vertical ? width : ROAD_WIDTH)
      .translate(x, -.065, z)), { color: 0x504661 });
  showDiver(decks);
  return { outer: new THREE.Vector4(left, top, right, bottom), inner: new THREE.Vector2(innerX, innerZ) };
}

// Match the wave height sampled by the swimmer. Both reaches use world
// coordinates so the peaks travel continuously across the corner.
function currentMaterial(map, turn, banks, waterline) {
  return new THREE.ShaderMaterial({
    fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      ...waterline.uniforms,
      time: { value: 0 }, waves: { value: repeat(map) }, turn: { value: turn },
      outer: { value: banks.outer }, inner: { value: banks.inner },
      wake: { value: new THREE.Vector4(0, 0, 0, 0) },
      hull: { value: new THREE.Vector4(0, 0, 0, 0) }, bow: { value: new THREE.Vector2() },
      splash: { value: new THREE.Vector4(0, 0, 0, 0) },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      uniform float time;
      varying vec3 surface;
      void main() {
        surface = position;
        surface.y += .045 * sin(dot(position.xz, vec2(.27,.48)) + 1.6*time)
                   + .033 * sin(dot(position.xz, vec2(.53,-.25)) - 1.87*time);
        vec4 mvPosition = modelViewMatrix * vec4(surface,1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      ${waterlineUniforms}
      #include <fog_pars_fragment>
      uniform float time;
      uniform sampler2D waves;
      uniform vec2 turn, inner, bow;
      uniform vec4 outer, wake, hull, splash;
      varying vec3 surface;
      void main() {
        ${dryCabin}
        vec2 p = surface.xz;
        float blend = smoothstep(-100.,100.,(p.x-turn.x)-(p.y-turn.y));
        float a = sin(p.x*1.47+p.y*2.8+time*3.);
        float b = cos(p.x*2.75-p.y*1.12-time*3.6);
        vec2 ripple = vec2(a,b)*.075;
        vec3 north = texture2D(waves,(p+vec2(0.,time*2.65)+ripple)/32.).rgb;
        vec3 east = texture2D(waves,(p.yx-vec2(0.,time*2.65)+ripple)/32.).rgb;
        float grazing = 1.-abs(normalize(cameraPosition-surface).y);
        vec3 water = mix(north,east,blend);
        water += vec3(.012,.05,.08)*(a+b)*.25;
        water = mix(water,vec3(.23,.56,.79),.42*grazing*grazing);
        vec2 edge = min(p-outer.xy,outer.zw-p);
        float shore = min(min(edge.x,edge.y),max(inner.x-p.x,inner.y-p.y));
        float foam = .46*(1.-smoothstep(.04,.48,shore+.12*(a+b)));
        if (wake.w > 0.) {
          float r = length(p-wake.xy+ripple);
          foam += wake.w * (1.-smoothstep(wake.z,wake.z+1.1,r))
                  * smoothstep(.32,.95,sin(r*11.-time*8.)) * (.57+.17*(a+b));
        }
        if (hull.w > 0.) {
          vec2 q = p-hull.xy+ripple;
          float along = dot(q,bow);
          float r = length(vec2(dot(q,bow.yx*vec2(1.,-1.)),along*hull.z));
          foam += hull.w * (1.-smoothstep(2.35,3.65,r))
                  * smoothstep(.12,.98,sin(r*8.-time*6.)) * (.54+.21*(a+b));
        }
        if (splash.w > 0.) {
          float ring = abs(length(p-splash.xy+2.*ripple)-splash.z);
          foam += splash.w * (1.-smoothstep(.03,.35,ring)) * (.72+.18*(a+b));
        }
        water = mix(water,vec3(.83,.98,1.),clamp(foam,0.,1.));
        gl_FragColor = vec4(water,clamp(.48+.38*grazing+.46*foam,0.,.93));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

export function createRiverSurface(group, plan, map, random, waterline) {
  // The orbit camera stays above the deck when the swimmer dives. Fade
  // only the part crossing its sightline and only while beside a span.
  const diver = { value: new THREE.Vector4(0, 0, 0, 0) };
  function showDiver(deck) {
    deck.material.onBeforeCompile = shader => {
      shader.uniforms.diver = diver;
      shader.vertexShader = 'varying vec3 deckPosition;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n deckPosition = position;');
      shader.fragmentShader = 'varying vec3 deckPosition; uniform vec4 diver;\n' + shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>', `
          #include <clipping_planes_fragment>
          if (diver.w > 0.) {
            vec3 aim = normalize(diver.xyz - cameraPosition);
            float d = length(cross(aim, deckPosition - cameraPosition));
            float noise = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
            if (d < 1.7 + noise * 1.6) discard;
          }`);
    };
  }
  const banks = channel(group, plan, random, showDiver);
  const [north, east] = plan.water;
  const material = currentMaterial(map, new THREE.Vector2(north.x, east.z), banks, waterline);
  const spray = createSpray(group, waterline, 'River spray');
  const parts = plan.water.map(({ x, z, w, d }) =>
    new THREE.PlaneGeometry(w, d, w / 4, d / 4).rotateX(-Math.PI / 2).translate(x, WATER_Y, z));
  const river = new THREE.Mesh(mergeGeometries(parts), material);
  river.name = 'Yoyle River';
  group.add(river);
  const { time, wake, hull, bow, splash } = material.uniforms;
  function heightAt(pool, x, z) {
    return WATER_Y + .045 * Math.sin(x * .27 + z * .48 + 1.6 * time.value)
      + .033 * Math.sin(x * .53 - z * .25 - 1.87 * time.value);
  }
  function touch(state, position, velocity, entry, dt) {
    const { x, y, z } = position;
    const speed = Math.min(1, Math.hypot(velocity.x, velocity.z) / 7);
    wake.value.set(x, z, .48 + speed * .76, THREE.MathUtils.smoothstep(y, -2.6, -1.85));
    if (entry) {
      splash.value.set(x, z, .54, .94);
      spray.emit(position, 36, Math.min(1.35, .62 + Math.abs(state.vy) * .09));
    }
    state.stroke -= dt;
    if (state.stroke <= 0) {
      const deep = y < -2.4;
      if (deep || speed > .15) spray.emit(position, 4, deep ? .33 : .54, deep);
      state.stroke = .43 / (1 + speed * 2);
    }
    if (y < -2.4 && plan.crossings.some(c =>
      Math.abs(c.vertical ? x - c.x : z - c.z) < ROAD_WIDTH / 2 + 7 &&
      Math.abs(c.vertical ? z - c.z : x - c.x) < c.width / 2)) {
      diver.value.set(x, y + 1.24, z, .16);
    }
  }
  function vanSplash(state, position, entry) {
    const { x, y, z } = position;
    const { dx, dz, impact } = state;
    const floating = state.vx != null;
    const motion = floating ? Math.min(1, Math.abs(state.speed) / 7) : 0;
    bow.value.set(dx, dz);
    hull.value.set(x, z, floating ? .75 : .54,
      floating ? .28 + motion * .47 : THREE.MathUtils.smoothstep(y, RIVER_FLOOR_Y, -1));
    if (entry) splash.value.set(x, z, 2.25, floating ? .86 : 1.28);
    for (const side of [-2.15, 2.15]) {
      const point = { x: x + dz * side, y, z: z - dx * side };
      if (entry) spray.emit(point, floating ? 16 : 33, (floating ? .82 : 1.34) + .65 * impact);
      else if (floating && motion > .35) spray.emit(point, 3, .54);
      else if (!floating && y < -1.6) spray.emit(point, 4, .52, true);
    }
  }
  function update(dt) {
    time.value += dt;
    spray.update(dt);
    diver.value.w = Math.max(0, diver.value.w - dt);
    wake.value.w = Math.max(0, wake.value.w - 2.4 * dt);
    hull.value.w = Math.max(0, hull.value.w - .39 * dt);
    splash.value.z += dt * 4;
    splash.value.w = Math.max(0, splash.value.w - dt * .8);
  }
  return { heightAt, touch, vanSplash, update, showDiver };
}
