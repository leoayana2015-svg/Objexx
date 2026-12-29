import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { art } from './yoyle-surfaces.js';
import { axleInset } from './supervan.js';

const pinkColors = {
  Paint: 0xffc3f9, Paint_2: 0xffc3f9, Paint_3: 0xffffff, Window: 0x18141a,
  Bumper: 0xc5c1c6, 'Material.002': 0xc7c4ca, Taillight: 0xef4078,
  Light: 0xfffbf7, 'Light.001': 0xede6eb,
};

const logoWidth = 3.83, logoHeight = 1.27;
const logoCenter = new THREE.Vector3(1.75, 1.29, -.16);

// Project onto the curved side panels in body coordinates. The opposite
// flank has its own projection so the lettering stays readable on both sides.
function project(model, name, center, width, height, depth = .26) {
  const surface = model.getObjectByName(name).clone();
  surface.position.copy(model.position);
  surface.updateMatrixWorld();
  return [-1, 1].map(side => {
    const panel = new DecalGeometry(
      surface,
      center.clone().setX(side * center.x),
      new THREE.Euler(0, side * Math.PI / 2, 0),
      new THREE.Vector3(width, height, depth),
    );
    return panel.translate(side * .006, 0, 0);
  });
}

// The same glyphs as the model, rearranged for the short van's three lines.
// Source rectangles in the 768 × 256 projection below isolate The, FreeSmart
// and the VAN end of SUPERVAN without relying on an installed browser font.
function vanLettering(badge) {
  return art(768, 256, c => {
    c.imageSmoothingQuality = 'high';
    c.drawImage(badge, 13, 40, 110, 55, 136, 0, 146, 73);
    c.drawImage(badge, 143, 46, 320, 68, 56, 57, 656, 139);
    c.drawImage(badge, 462, 126, 296, 116, 408, 183, 174, 68);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#bf439f';
    c.fillRect(0, 0, 768, 256);
  });
}

// The Supervan's two original 3D badges have over 56,000 triangles.
// Share the original lettering between parked copies and distant views.
function supervanLettering(model) {
  const text = model.getObjectByName('Text.003_Text');
  const pos = text.geometry.attributes.position;
  const offset = model.position;
  return art(768, 256, c => {
    c.fillStyle = '#261485';
    c.translate(384, 128);
    c.scale(768 / logoWidth, 256 / logoHeight);
    // Batch the outward-facing triangles so the canvas doesn't have to
    // resolve the entire mesh as a single self-intersecting path.
    c.beginPath();
    for (let i = 0; i < pos.count; i += 3) {
      if (i % 768 === 0) {
        c.fill();
        c.beginPath();
      }
      if (pos.getX(i) + offset.x < 0 || text.geometry.attributes.normal.getX(i) < .5) continue;
      for (let j = i; j < i + 3; j++) {
        const x = logoCenter.z - pos.getZ(j) - offset.z;
        const y = logoCenter.y - pos.getY(j) - offset.y;
        if (j === i) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
    }
    c.fill();
  });
}

function decal(geometry, map) {
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    map, alphaTest: .32, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }));
}

// Shorten the metal between the arches. Higher up, take the length out
// of the rear windows instead so the windshield and driver still fit.
const inset = axleInset(true);
function compactShape(geometry, offset) {
  const copy = geometry.clone();
  const pos = copy.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const height = THREE.MathUtils.clamp((pos.getY(i) + offset.y - .55) / 1.45, 0, 1);
    const front = 1.8 - 1.15 * height;
    const fraction = THREE.MathUtils.clamp((front - pos.getZ(i) - offset.z) / 3.75, 0, 1);
    pos.setZ(i, pos.getZ(i) + 2 * inset * fraction);
  }
  copy.computeBoundingSphere();
  copy.computeBoundingBox();
  return copy;
}

function tinted(geometry, color) {
  geometry.deleteAttribute('uv');
  const tint = new THREE.Color(color);
  const count = geometry.attributes.position.count;
  const rgb = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  for (let i = 0; i < count; i++) rgb.setXYZ(i, tint.r, tint.g, tint.b);
  return geometry.setAttribute('color', rgb);
}

// Two draws per parked van. Opaque windows hide the missing cabin furniture,
// and three concentric cylinders replace each high-detail tread and hub.
function parkedBody(model, wheelRigs, glass) {
  const pink = Boolean(glass);
  const parts = [];
  for (const part of model.children) {
    const { name, color, emissive } = part.material;
    if (!/^(Paint(_[23])?|Window|Bumper|Carborn|Mirror|Dark|Light(\.001)?|Taillight)$/.test(name)) continue;
    const paint = pink ? pinkColors[name] : undefined;
    const tint = paint ? new THREE.Color(paint) : color.clone().add(emissive);
    if (name === 'Window') tint.setHex(0x191823);
    if (pink && (name === 'Paint' || name === 'Paint_2')) tint.multiplyScalar(1.29);
    const body = part.geometry.clone().translate(...model.position.toArray());
    if (pink) body.translate(0, 0, -inset);
    parts.push(tinted(body, tint));
  }
  if (glass) parts.push(tinted(glass.geometry.clone().translate(0, 0, -inset), glass.material.color));
  for (const { steeringPivot } of wheelRigs) {
    const { x, y, z } = steeringPivot.position;
    for (const [radius, width, sides, color] of [
      [.576, .46, 22, 0x171419], [.32, .49, 18, pink ? 0xc9c6ca : 0x949398], [.105, .51, 6, 0x29282a],
    ]) {
      const disc = new THREE.CylinderGeometry(radius, radius, width, sides);
      disc.rotateZ(Math.PI / 2).translate(x, y, z);
      parts.push(tinted(disc.toNonIndexed(), color));
    }
  }
  return new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
}

// The treads account for 88,800 triangles. At driving distances use the
// same sidewall, shoulder and tread dimensions without the individual grooves.
// Keep each mesh in its original pivot so steering and rolling stay continuous.
function tireDetails(wheelRigs) {
  const profile = [
    [.3284,-.2498], [.5314,-.2498], [.565,-.216], [.579,-.18],
    [.579,.18], [.565,.216], [.5314,.2498], [.3284,.2498],
  ].map(([r, x]) => new THREE.Vector2(r, x));
  return wheelRigs.map(({ rollPivot }) => {
    const mesh = rollPivot.children.find(part => part.material.name === 'Tire');
    const original = mesh.geometry;
    original.computeBoundingBox();
    const center = original.boundingBox.getCenter(new THREE.Vector3());
    const simple = new THREE.LatheGeometry(profile, 32).rotateZ(-Math.PI / 2);
    simple.translate(center.x, center.y, center.z);
    return { mesh, original, simple };
  });
}

// The imported hatch has only an exterior skin. Follow its original contours
// and window cutouts on the inside too, so the road can only show through glass.
function rearDoorLining(model) {
  const parts = [];
  function trim(x, y, z, w, h, d, color) {
    parts.push(tinted(new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z), color));
  }
  const glass = model.getObjectByName('Plane.006_Window').material.clone();
  glass.side = THREE.DoubleSide;
  glass.forceSinglePass = true;
  glass.depthWrite = false;
  for (const [name, side] of [['Plane.006', 1], ['Plane.007', -1]]) {
    model.getObjectByName(name + '_Window').material = glass;
    for (const [surface, color] of [['Paint', 0x655964], ['Carborn', 0x211f2b]]) {
      const lining = model.getObjectByName(name + '_' + surface).geometry.clone();
      lining.translate(model.position.x, model.position.y, model.position.z + .03);
      parts.push(tinted(lining, color));
    }
    trim(side * .73, 1.99, -4.34, 1.38, .28, .10, 0x433846);
    trim(side * .28, 1.96, -4.27, .31, .061, .07, 0xcabccb);
  }
  trim(0, 2.2, -4.26, .08, 2.50, .08, 0x25212a);
  trim(0, .94, -4.27, 3.18, .36, .14, 0x272431);
  const lining = new THREE.Mesh(mergeGeometries(parts),
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  lining.name = 'Rear hatch lining';
  return lining;
}

export function createVanPaint(model, { cabin, wheelRigs }) {
  const panels = mergeGeometries(['Plane_Paint', 'Plane_Paint_2'].flatMap(name =>
    project(model, name, logoCenter, logoWidth, logoHeight)));
  // On the smaller van the two rear panes read as one dark window, leaving
  // the windshield and both front side windows clear for the driver.
  const center = new THREE.Vector3(1.62, 2.71, -1.68);
  const glass = new THREE.Mesh(mergeGeometries([
    ...project(model, 'Plane_Window', center, 4.99, 1.43, .72),
    ...project(model, 'Plane_Paint', center, .49, 1.415, .72),
    ...project(model, 'Plane_Carborn', center, .49, 1.415, .72),
  ]), new THREE.MeshLambertMaterial({ color: 0x191823 }));
  glass.geometry = compactShape(glass.geometry, new THREE.Vector3());
  const parked = new THREE.Group();
  const parkedSupervan = new THREE.Group();
  const letteringMap = supervanLettering(model);
  const flatBadge = decal(panels, letteringMap);
  parkedSupervan.add(parkedBody(model, wheelRigs), flatBadge.clone());

  // Only the changing body panels need a second geometry. Keep the tires
  // circular by translating entire wheel assemblies at their steering pivots.
  const shapes = [];
  const backSeats = model.getObjectByName('Plane.017_Seats');
  for (const part of model.children) {
    if (/^(Text|Plane\.017_(Front_Seats|Seats)|Steer|Gas)/.test(part.name)) continue;
    const original = part.geometry;
    original.computeBoundingBox();
    if (original.boundingBox.min.z + model.position.z >= 1.86) continue;
    shapes.push({ part, original, short: compactShape(original, model.position) });
  }
  const axles = wheelRigs.map(({ steeringPivot, front }) => ({
    pivot: steeringPivot, z: steeringPivot.position.z, shift: front ? -inset : inset,
  }));
  const lining = rearDoorLining(model);
  cabin.add(lining);
  function fitBody(short) {
    // Rear panels move forward by the full amount removed between axles.
    lining.position.z = short ? 2 * inset : 0;
    for (const shape of shapes) shape.part.geometry = short ? shape.short : shape.original;
    for (const axle of axles) axle.pivot.position.z = axle.z + (short ? axle.shift : 0);
    cabin.position.z = short ? -inset : 0;
    backSeats.visible = !short;
  }
  fitBody(true);
  const badgeCenter = new THREE.Vector3(1.75, 1.43, inset - .06);
  const lettering = mergeGeometries(['Plane_Paint', 'Plane_Paint_2'].flatMap(name =>
    project(model, name, badgeCenter, 2.86, 1.02)));
  const pinkBadge = decal(lettering, vanLettering(letteringMap.image));
  const parkedBadge = pinkBadge.clone();
  parkedBadge.position.z = -inset;
  parked.add(parkedBody(model, wheelRigs, glass), parkedBadge);

  const finishes = [];
  const materials = new Map();
  function register(mesh) {
    if (!mesh.isMesh) return;
    const original = mesh.material;
    const color = pinkColors[original.name];
    if (!color) return;
    if (!materials.has(original)) {
      const paint = original.clone();
      paint.color.setHex(color);
      paint.specular.setScalar(.09);
      paint.shininess = 32;
      if (original.name === 'Window') paint.opacity = .38;
      if (original.name === 'Paint' || original.name === 'Paint_2') {
        paint.emissive.copy(paint.color).multiplyScalar(.18);
      }
      if (original.emissive.getHex()) {
        paint.emissive.copy(paint.color).multiplyScalar(.54);
      }
      materials.set(original, paint);
    }
    finishes.push({ mesh, original, pink: materials.get(original) });
  }
  model.traverse(register);
  for (const { rollPivot } of wheelRigs) rollPivot.traverse(register);
  const badge = model.getObjectByName('Text.003_Text');
  cabin.add(pinkBadge, glass, flatBadge);
  const tires = tireDetails(wheelRigs);
  let distant = false;
  function updateDetail(distance) {
    // Switch back a little closer to avoid flicker on bumps.
    if (distant ? distance > 12 : distance < 14) return;
    distant = !distant;
    for (const { mesh, original, simple } of tires) mesh.geometry = distant ? simple : original;
    badge.visible = !pinkBadge.visible && !distant;
    flatBadge.visible = !pinkBadge.visible && distant;
  }
  function setPink(isPink) {
    fitBody(isPink);
    badge.visible = !isPink && !distant;
    flatBadge.visible = !isPink && distant;
    pinkBadge.visible = glass.visible = isPink;
    for (const { mesh, original, pink } of finishes) mesh.material = isPink ? pink : original;
  }
  setPink(false);
  return { setPink, updateDetail, parked, parkedSupervan };
}
