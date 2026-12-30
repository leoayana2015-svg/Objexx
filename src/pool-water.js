import * as THREE from 'three';
import { dryCabin, waterlineUniforms } from './van-waterline.js';
import { WATER_Y, createWaveField } from './pool-physics.js';

// The water is a separate, translucent surface. The tiled walls, lane markings,
// ladder rungs and submerged part of a swimmer remain visible through it.
function waterMaterial(waterline) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      ...waterline.uniforms,
      time: { value: 0 },
      swimmer: { value: new THREE.Vector3() },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      uniform float time;
      varying vec3 surface, waveNormal;
      varying float crest;
      varying vec2 rim;
      void main() {
        rim = uv;
        vec4 p = vec4(position,1.);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          crest = 0.;
        #else
          crest = position.y;
        #endif
        p = modelMatrix * p;
        float a = dot(p.xz,vec2(1.46,.75)) + 1.9*time;
        float b = dot(p.xz,vec2(-.81,1.93)) - 2.5*time;
        p.y += .021*sin(a) + .015*sin(b);
        waveNormal = normalize(normal + vec3(-.031*cos(a)+.012*cos(b),0.,-.016*cos(a)-.029*cos(b)));
        surface = p.xyz;
        vec4 mvPosition = viewMatrix * p;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      ${waterlineUniforms}
      #include <fog_pars_fragment>
      uniform vec3 swimmer;
      uniform float time;
      varying vec3 surface, waveNormal;
      varying float crest;
      varying vec2 rim;
      void main() {
        ${dryCabin}
        vec3 view = normalize(cameraPosition - surface);
        vec2 p = surface.xz;
        float u = sin(2.1*p.x + 3.2*p.y + time*1.7 + sin(p.y*2.4-time));
        float v = cos(3.7*p.x - 2.5*p.y - 2.1*time + sin(3.8*p.x + time));
        vec3 n = normalize(waveNormal + vec3(.048*u,0.,.041*v));
        float fresnel = pow(1.-clamp(dot(n,view),0.,1.),3.);
        vec3 reflected = reflect(-view,n);
        float glint = pow(max(0.,dot(reflected,normalize(vec3(-.4,.75,-.62)))),110.);
        float lines = smoothstep(1.64,1.98,u+v) * .45;
        vec2 edge = min(rim,1.-rim);
        float border = 1.-smoothstep(.001,.008,min(edge.x,edge.y));
        // Small broken wavelets hug the body. Broad wakes use the simulated
        // height and normal, including the waves returning from the walls.
        float r = length(p-swimmer.xy) + .05*(u+v);
        float ripple = smoothstep(.43,.61,r)*(1.-smoothstep(.61,1.63,r));
        float fringe = ripple * smoothstep(.45,.94,sin(15.*r-time*7.))*swimmer.z;
        float foam = smoothstep(.018,.105,abs(crest))*.62 + smoothstep(.14,.39,length(n.xz))*.54;
        foam += fringe * .95 + border*.59;
        float glitter = clamp(glint+lines+foam,0.,1.);
        vec3 blue = mix(vec3(.015,.40,.76), vec3(.09,.86,.97),.48 + .20*(u+v));
        vec3 tint = mix(blue,vec3(.58,.84,.98),.16+.84*fresnel);
        tint = mix(tint,vec3(.91,1.,1.),glitter);
        gl_FragColor = vec4(tint,clamp(.46 + .32*fresnel + .55*glitter,0.,.95));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
}

// Entry and stroke spray use a bounded set of ballistic droplets. Submerged
// strokes release small rising bubbles instead of disturbing the whole surface.
export function createSpray(group, waterline, name = 'Pool spray', level = WATER_Y, tint = 0xd7faff) {
  const count = 96;
  const drops = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshBasicMaterial({ color: tint }),
    count,
  );
  drops.name = name;
  drops.count = 0;
  drops.frustumCulled = false;
  group.add(drops);
  const particles = [];
  const pose = new THREE.Matrix4();

  function emit(position, amount, scale, submerged = false) {
    for (let i = 0; i < amount && particles.length < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const x = Math.cos(angle),
        z = Math.sin(angle);
      const speed = (0.65 + Math.random() * 2.6) * scale;
      particles.push({
        x: position.x + 0.54 * x,
        y: submerged ? position.y + 1.2 : level + 0.04,
        z: position.z + 0.54 * z,
        vx: x * speed,
        vz: z * speed,
        vy: submerged ? 1.2 + Math.random() : scale * (2 + Math.random() * 5.4),
        size: (0.046 + Math.random() * 0.089) * Math.min(1, scale + 0.25),
        submerged,
      });
    }
  }
  function update(dt) {
    drops.count = 0;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (!p.submerged) p.vy -= 18.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if ((p.submerged ? p.y >= level : p.y <= level) || waterline.blocksSpray(p)) {
        particles.splice(i, 1);
        continue;
      }
      pose.makeScale(p.size, p.size * (1 + Math.abs(p.vy) * 0.14), p.size).setPosition(p.x, p.y, p.z);
      drops.setMatrixAt(drops.count++, pose);
    }
    if (drops.count) drops.instanceMatrix.needsUpdate = true;
  }
  return { emit, update };
}

export function createPoolWater(group, pools, waterline) {
  const material = waterMaterial(waterline);
  const surface = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    material,
    pools.length,
  );
  surface.name = 'Yoyle pool water';
  const matrix = new THREE.Matrix4();
  function place(pool, index) {
    surface.setMatrixAt(
      index,
      matrix.makeScale(pool.w * 0.8, 1, pool.d * 0.8).setPosition(pool.x, WATER_Y, pool.z),
    );
  }
  pools.forEach(place);
  const spray = createSpray(group, waterline);
  const swimmer = material.uniforms.swimmer.value;
  group.add(surface);
  let active = null;
  let time = 0;

  // Replace one still pool with a fine wave mesh while it has a swimmer or a wake.
  function activate(pool) {
    if (active?.pool === pool) return;
    if (active) {
      place(active.pool, active.index);
      group.remove(active.mesh);
      active.mesh.geometry.dispose();
      active = null;
    }
    if (pool) {
      const field = createWaveField(pool);
      const index = pools.indexOf(pool);
      surface.setMatrixAt(index, matrix.makeScale(0, 0, 0));
      const geometry = new THREE.PlaneGeometry(pool.w * 0.8, pool.d * 0.8, field.cols, field.rows).rotateX(
        -Math.PI / 2,
      );
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = 'Interactive pool surface';
      mesh.position.set(pool.x, WATER_Y, pool.z);
      group.add(mesh);
      active = { field, pool, index, mesh, lastTouch: time };
    }
    surface.instanceMatrix.needsUpdate = true;
  }

  function vanSplash(state, position, entry) {
    const { pool, dx, dz, impact } = state;
    // A swimmer may already have moved on to a second pool.
    if (!entry && active?.pool !== pool) return;
    activate(pool);
    active.lastTouch = time;
    for (const side of [-1, 1]) {
      const x = position.x + dz * 2.1 * side;
      const z = position.z - dx * 2.1 * side;
      if (entry) {
        active.field.disturb(x, z, 4, 13 + 8 * impact);
        spray.emit({ x, z }, 36, 1.35 + 0.65 * impact);
      } else {
        const wake = state.vx == null ? 4.5 * Math.exp(-state.time * .6) : .38 + Math.min(3, Math.abs(state.speed) * .3);
        active.field.disturb(x, z, 2.6, wake);
        if (position.y < -1.6) spray.emit({ x, z, y: position.y }, 4, 0.57, true);
      }
    }
  }

  function heightAt(pool, x, z) {
    return WATER_Y + (active?.pool === pool ? active.field.sample(x, z) : 0);
  }
  function touch(state, position, velocity, entry, dt) {
    activate(state.pool);
    active.lastTouch = time;
    swimmer.set(position.x, position.z, THREE.MathUtils.smoothstep(position.y, -2.6, -1.85));
    const speed = Math.hypot(velocity.x, velocity.z);
    const { field } = active;
    if (entry) {
      const intensity = Math.min(1.35, 0.64 + Math.abs(state.vy) * 0.09);
      field.disturb(position.x, position.z, 2.45, 9 * intensity);
      spray.emit(position, 40, intensity);
    }
    state.stroke -= dt;
    if (state.stroke <= 0) {
      const deep = position.y < -2.4;
      const side = state.left ? 1 : -1;
      state.left = !state.left;
      const x = position.x + (side * 0.66 * velocity.z) / Math.max(1, speed);
      const z = position.z - (side * 0.66 * velocity.x) / Math.max(1, speed);
      if (!deep) field.disturb(x, z, 1.55, 0.9 + Math.min(speed, 7) * 0.62);
      if (deep || speed > 1) spray.emit({ x, y: position.y, z }, deep ? 3 : 5, deep ? 0.32 : 0.53, deep);
      state.stroke = 0.45 / (1 + 0.32 * speed);
    }
  }

  function update(dt) {
    time += dt;
    material.uniforms.time.value = time;
    spray.update(dt);
    if (!active) return;
    if (time - active.lastTouch > 0.04) swimmer.z = Math.max(0, swimmer.z - dt * 4);
    if (time - active.lastTouch > 5) return activate(null);
    const { field, mesh } = active;
    field.advance(dt);
    const pos = mesh.geometry.attributes.position;
    for (let i = 0; i < field.height.length; i++) pos.setY(i, field.height[i]);
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }
  return { heightAt, touch, vanSplash, update };
}
