import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { art } from './yoyle-surfaces.js';

// The two banks of stars trade places. A dark gap travels along each strip
// every half second. Fade the edges of the pulse without dimming the room.
export function lampLevel(star, bank, seconds, reduced) {
  if (reduced) return bank === 0 ? .12 : 1;
  const period = star ? 1.9 : 1.5;
  const phase = seconds / period + bank / (star ? 2 : 3);
  const wave = .5 - .5 * Math.cos(2 * Math.PI * phase);
  const threshold = star ? .5 : .25;
  return .07 + .93 * THREE.MathUtils.smoothstep(wave, threshold - .21, threshold + .21);
}

function lampTexture(star) {
  return art(128, 128, ctx => {
    ctx.fillStyle = ctx.shadowColor = 'white';
    ctx.shadowBlur = star ? 17 : 14;
    ctx.translate(64, 64);
    if (star) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = i * Math.PI / 5;
        const r = i % 2 ? 13 : 32;
        ctx.lineTo(Math.sin(angle)*r, -Math.cos(angle)*r);
      }
      ctx.closePath();
    } else {
      ctx.beginPath();
      ctx.roundRect(-39, -7, 78, 14, 2);
    }
    ctx.fill();
    ctx.fill();
  });
}

export function createCabinLights(room) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rows = [[], [], []], stars = [[], []];
  function place(bank, x, y, z, angle, width, tint) {
    const g = new THREE.PlaneGeometry(width, width).rotateY(angle).translate(x, y, z);
    const color = new THREE.Color(tint);
    const rgb = new Float32Array(12);
    for (let i = 0; i < 12; i += 3) color.toArray(rgb, i);
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    bank.push(g);
  }
  const batches = [];
  function merge(groups, star) {
    const map = lampTexture(star);
    groups.forEach((geometries, bank) => {
      const material = new THREE.MeshBasicMaterial({
        map, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
      mesh.name = (star ? 'Window stars ' : 'Light strips ') + bank;
      room.add(mesh);
      batches.push({ material, star, bank });
    });
  }
  function update(seconds) {
    for (const { material, star, bank } of batches) {
      material.opacity = lampLevel(star, bank, seconds, reduced.matches);
    }
  }
  return {
    badge(x, y, z, angle, bright) {
      place(stars[+bright], x, y, z, angle, .91, 0xfffb80);
    },
    strip(side, x, y, z, index, color) {
      const bank = y < 1 ? (4 - index % 3) % 3 : (index + 1) % 3;
      place(rows[bank], x, y, z, -side*Math.PI/2, 1.28, color);
    },
    finish() {
      merge(stars, true);
      merge(rows, false);
      update(0);
      return update;
    },
  };
}
