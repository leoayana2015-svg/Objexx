import './yoyle-guide.css';
import { hitMarker, mapPosition, remainingMiles, riverApproach, rotate, routeLength, waypointRoute } from './yoyle-waypoints.js';
import { nearestPinkVan, parkingPin, plazaWalk, refreshParkingPin } from './yoyle-parking.js';

const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function project({ x, z, yaw, w, h, scale }) {
  return (u, v) => {
    const [dx, dz] = rotate(u - x, v - z, yaw);
    return [w / 2 + dx * scale, h / 2 + dz * scale];
  };
}

function rotatedSize(w, h, yaw) {
  const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
  return [w * c + h * s, w * s + h * c];
}

function distanceLabel(distance, block) {
  const count = Math.round(distance / block * 10) / 10;
  if (count === 0.5) return '½ block';
  return count < 0.1 ? 'Here' : `${count} ${count === 1 ? 'block' : 'blocks'}`;
}

// Index the individual buildings once, without duplicating their geometry.
// At city scale we draw the entire plan, at street scale just nearby cells.
function footprintIndex(buildings, cell) {
  const tiles = new Map();
  let pad = 0;
  for (const b of buildings) {
    const key = Math.floor(b.x / cell) + ',' + Math.floor(b.z / cell);
    if (!tiles.has(key)) tiles.set(key, []);
    tiles.get(key).push(b);
    pad = Math.max(pad, b.w / 2, b.d / 2);
  }
  return (l, t, r, b, draw) => {
    const west = Math.floor((l - pad) / cell);
    const east = Math.floor((r + pad) / cell);
    const north = Math.floor((t - pad) / cell);
    const south = Math.floor((b + pad) / cell);
    if ((east - west + 1) * (south - north + 1) > tiles.size) {
      buildings.forEach(draw);
      return;
    }
    for (let x = west; x <= east; x++) {
      for (let z = north; z <= south; z++) tiles.get(x + ',' + z)?.forEach(draw);
    }
  };
}

function drawStreets(ctx, plan, footprints, view) {
  const { x, z, scale, w, h, yaw } = view;
  const { bounds, block, water, parks, roads } = plan;
  const [width, height] = rotatedSize(w / scale, h / scale, yaw);
  const l = x - width / 2, r = x + width / 2;
  const t = z - height / 2, b = z + height / 2;
  const detail = scale * block;
  const visible = item => item.x + item.w / 2 >= l && item.x - item.w / 2 <= r &&
    item.z + item.d / 2 >= t && item.z - item.d / 2 <= b;

  ctx.fillStyle = '#d5e2c5';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(yaw);
  ctx.scale(scale, scale);
  ctx.translate(-x, -z);
  ctx.fillStyle = '#f3eedc';
  ctx.fillRect(bounds.minX, bounds.minZ, bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ);

  for (const p of parks) {
    if (!visible(p)) continue;
    ctx.fillStyle = '#afd49a';
    ctx.fillRect(p.x - p.w / 2, p.z - p.d / 2, p.w, p.d);
    if (p.pool) {
      ctx.fillStyle = '#83cbe6';
      ctx.fillRect(p.x - p.w / 2, p.z - p.d / 2, p.w, p.d);
    }
  }
  ctx.fillStyle = '#85cbe8';
  for (const item of water) {
    if (visible(item)) ctx.fillRect(item.x - item.w / 2, item.z - item.d / 2, item.w, item.d);
  }

  // The yellow avenues use the same centerlines as the intersections and bridges.
  const streets = new Path2D();
  const avenues = new Path2D();
  for (const road of roads) {
    const { x1, z1, x2, z2 } = road;
    if (Math.max(x1, x2) < l - 8 || Math.min(x1, x2) > r + 8 ||
        Math.max(z1, z2) < t - 8 || Math.min(z1, z2) > b + 8) continue;
    const axis = x1 === x2 ? x1 : z1;
    const major = Math.abs((axis + block / 2) % (block * 5)) < 0.01;
    if (!major && detail < 7) continue;
    const path = major ? avenues : streets;
    path.moveTo(x1, z1);
    path.lineTo(x2, z2);
  }
  function stroke(path, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
  ctx.lineCap = 'round';
  if (detail >= 16) {
    stroke(streets, 15 + 1.4 / scale, '#c7bea9');
    stroke(avenues, 16 + 1.8 / scale, '#c49653');
  }
  stroke(streets, Math.max(15, 1 / scale), '#fffef9');
  stroke(avenues, Math.max(16, 1.15 / scale), '#ffcf6a');
  if (detail > 110) {
    ctx.setLineDash([3, 3]);
    stroke(avenues, 1 / scale, '#fffef0');
    stroke(streets, 1 / scale, '#c6beb2');
    ctx.setLineDash([]);
  }

  ctx.strokeStyle = '#a39689';
  ctx.lineWidth = 0.75 / scale;
  footprints(l, t, r, b, item => {
    if (!visible(item)) return;
    const left = item.x - item.w / 2;
    const top = item.z - item.d / 2;
    if (detail > 26) {
      ctx.fillStyle = '#6f573d2c';
      ctx.fillRect(left + 1, top + 1.5, item.w, item.d);
    }
    ctx.fillStyle = item.height > 40 ? '#b29487' : item.height > 20 ? '#c6ad9a' : '#d6c6b3';
    ctx.fillRect(left, top, item.w, item.d);
    if (detail >= 44) ctx.strokeRect(left, top, item.w, item.d);
  });
  ctx.restore();
}

function traceRoute(ctx, route, point) {
  if (route.length < 2) return;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [x, z] of route) ctx.lineTo(...point(x, z));
  for (const [width, color] of [[9, '#fffef4'], [6, '#104fba'], [3, '#529bff']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}

// Numbered labels move only as far as needed when two landmarks share a block.
// The underlying positions and route endpoints stay in world coordinates.
function drawPins(ctx, view, stops, selected, player, point, waypoint, bays, detail) {
  const local = detail >= 24;
  const { w, h } = view;
  const [px, py] = point(player.x, player.z);
  const occupied = [[px - 16, py - 16, 32, 32], [w - 51, 0, 51, 64], [0, h - 31, 132, 31]];
  const hits = [];
  const room = (x, y, width, height) => x > 1 && y > 1 && x + width < w && y + height < h &&
    occupied.every(([a, b, sw, sh]) => x >= a + sw || y >= b + sh || x + width <= a || y + height <= b);
  const markers = stops.map((stop, i) => ({ ...stop, i }));
  if (waypoint) markers.push({ ...waypoint, i: stops.length });
  if (selected >= 0) markers.unshift(...markers.splice(selected, 1));
  for (const stop of markers) {
    if (stop.i === stops.length - 1 && player.driving) continue;
    const [u, v] = point(stop.x, stop.z);
    if (u < 0 || v < 0 || u > w || v > h) continue;
    // At city scale use a small dot, so a large numbered symbol doesn't
    // cover several blocks of unrelated streets and water.
    const radius = stop.i === selected ? 10.4 : clamp(detail * 1.6, 3, 10.4);
    const size = radius + 1.6;
    const offset = [[0, 0], [0, -30], [30, 0], [-30, 0], [0, 30], [-25, -24], [25, -24], [-25, 24], [25, 24]]
      .find(([a, b]) => room(u + a - size, v + b - size, size * 2, size * 2));
    // On the overview even a small label offset can put a different
    // landmark on the other side of the river. Keep only anchored pins.
    if (!offset || (!local && stop.i !== selected && (offset[0] || offset[1]))) continue;
    const x = u + offset[0];
    const y = v + offset[1];
    const color = stop.i === selected ? '#be351e' : stop.district ? '#187363' : '#314c69';
    if (offset[0] || offset[1]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.lineWidth = 1;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(u, v, 2.5, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    if (radius >= 10) ctx.fillText(stop.i === stops.length ? '◆' : stop.i + 1, x, y + 4.4);
    occupied.push([x - size, y - size, size * 2, size * 2]);
    hits.push({ ...stop, x, y, radius: radius + 1 });
  }
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.font = 'bold 13px Arial, sans-serif';
  for (const pin of hits) {
    if (!local && pin.i !== selected) continue;
    const width = ctx.measureText(pin.name).width + 6;
    const candidates = [[15, -10], [-width - 15, -10], [-width / 2, -32], [-width / 2, 13]];
    if (pin.i === selected) candidates.push([15, 5], [-width - 15, 5], [15, -25], [-width - 15, -25]);
    const offset = candidates.find(([dx, dy]) => room(pin.x + dx, pin.y + dy, width, 20));
    if (!offset) continue;
    const x = pin.x + offset[0];
    const y = pin.y + offset[1];
    occupied.push([x, y, width, 20]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#fffef7';
    ctx.strokeText(pin.name, x + 3, y + 14);
    ctx.fillStyle = pin.i === selected ? '#a42916' : '#223a54';
    ctx.fillText(pin.name, x + 3, y + 14);
  }
  // Reserve the numbered landmarks and their labels first. Hundreds of
  // parking icons would cover the whole-city map, so show them locally.
  if (bays) {
    for (const bay of bays) {
      if (bay.submerged || bay === waypoint?.bay) continue;
      const [u, v] = point(bay.x, bay.z);
      if (u < 0 || v < 0 || u > w || v > h) continue;
      const offset = [[0,0],[0,26],[0,-26],[30,0],[-30,0],[-25,24],[25,24],[-25,-24],[25,-24]]
        .find(([a,b]) => room(u + a - 14, v + b - 11, 28, 22));
      if (!offset) continue;
      const x = u + offset[0], y = v + offset[1];
      if (x !== u || y !== v) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(u, v);
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#713859';
        ctx.stroke();
      }
      drawVan(ctx, x, y, bay.pink);
      occupied.push([x-14, y-11, 28, 22]);
      hits.push({ x, y, bay, name: bay.pink ? 'FreeSmart Van' : 'Supervan' });
    }
  }
  drawPlayer(ctx, px, py, player.yaw - view.yaw);
  return hits;
}

// Shared by the toolbar and the clickable parking symbols.
function drawVan(ctx, x, y, pink) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, 5);
  ctx.lineTo(-11, 0);
  ctx.lineTo(-7, -2);
  ctx.lineTo(-4, -7);
  ctx.lineTo(10, -7);
  ctx.lineTo(11, 5);
  ctx.closePath();
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = pink ? '#ff9fda' : '#9363e3';
  ctx.fill();
  ctx.strokeStyle = '#421c44';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fillRect(-3, -5.5, 4, 4);
  ctx.fillStyle = '#372640';
  ctx.fillRect(2, -5.5, 6, 4);
  if (!pink) {
    ctx.fillStyle = '#ec472b';
    ctx.fillRect(-10, .5, 12, 3);
  }
  for (const wheel of [-6, 6]) {
    ctx.beginPath();
    ctx.arc(wheel, 5, 3, 0, Math.PI*2);
    ctx.fillStyle = '#2b2336';
    ctx.fill();
    ctx.strokeStyle = 'white';
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, px, py, yaw, size = 1) {
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(size, size);
  ctx.rotate(-yaw);
  ctx.fillStyle = '#206dd32c';
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, 2 * Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(11, 11);
  ctx.lineTo(0, 6);
  ctx.lineTo(-11, 11);
  ctx.closePath();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.fillStyle = '#0060df';
  ctx.fill();
  ctx.restore();
}

function drawScale(ctx, view, block) {
  const length = view.scale * block;
  const units = [0.25, 0.5, 1, 2, 5, 10, 20, 50, 100].filter(n => n * length <= 102).at(-1) || 0.25;
  const w = length * units;
  ctx.save();
  ctx.translate(15, view.h - 12);
  ctx.fillStyle = '#ffffffdf';
  ctx.fillRect(-6, -20, Math.max(w + 12, 75), 26);
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, -6);
  ctx.strokeStyle = '#253744';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#253744';
  ctx.textAlign = 'left';
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillText(units + (units === 1 ? ' block' : ' blocks'), 0, -8);
  ctx.restore();
}

// A parked-van pin is .73 units outside the door prompt's centre. Finish
// the walk inside its 3.1-unit interaction radius so F works on arrival.
function arrivalRadius(player, target) {
  return player.driving ? 7 : target.bay ? 2.25 : 5;
}

// The router includes a short link to the centre of the road. A driver
// already in a lane should see the upcoming turn, not a turn into that link.
function nextStep(player, route, target, block) {
  const range = Math.hypot(target.x - player.x, target.z - player.z);
  const arrival = arrivalRadius(player, target);
  if (range < arrival) return ['arrived', 'You have arrived'];
  if (route.length < 2) return ['missing', 'No road route'];

  let i = 1;
  while (i < route.length - 1 &&
      Math.hypot(route[i][0] - player.x, route[i][1] - player.z) <= block * .075) i++;
  const [x, z] = route[i];
  const dx = x - route[i - 1][0], dz = z - route[i - 1][1];
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
  const alignment = (fx * dx + fz * dz) / Math.hypot(dx, dz);
  const turn = cross => cross > 0 ? 'right' : 'left';
  if (alignment < -.7) return ['back', 'Turn around'];
  if (alignment < .7) {
    const side = turn(fx * dz - fz * dx);
    return [side, 'Turn ' + side];
  }
  const distance = Math.hypot(x - player.x, z - player.z);
  // If the next junction already counts as arrival, skip a tiny curb turn.
  if (target.shore && i === route.length - 1 && !player.driving) return ['straight', 'Swim to pin'];
  if (i === route.length - 1 || Math.hypot(x - target.x, z - target.z) < arrival) {
    return ['straight', distance < 13 ? 'Just ahead' : 'Ahead · ' + distanceLabel(distance, block)];
  }
  const [nx, nz] = route[i + 1];
  const side = turn(dx * (nz - z) - dz * (nx - x));
  return [side, 'Turn ' + side + (distance < (player.driving ? 17 : 12) ? ' now' :
    ' in ' + distanceLabel(distance, block))];
}

// Show the destination if it fits, otherwise mark where the route leaves
// the frame. Following the first visible leg also works across river bends.
function drawRouteEnd(ctx, route, point, w, h) {
  let [x, y] = point(...route[0]);
  for (let i = 1; i < route.length; i++) {
    const [u, v] = point(...route[i]);
    if (u < 10 || u > w - 10 || v < 10 || v > h - 10) {
      // Intersect the outgoing segment with the border, including turns
      // between the cardinal directions, so the arrow stays on the route.
      const tx = u < 10 ? (10 - x) / (u - x) : u > w - 10 ? (w - 10 - x) / (u - x) : 1;
      const ty = v < 10 ? (10 - y) / (v - y) : v > h - 10 ? (h - 10 - y) / (v - y) : 1;
      const fraction = Math.min(tx, ty);
      ctx.save();
      const tip = [x + fraction * (u - x), y + fraction * (v - y)];
      ctx.translate(...tip);
      ctx.rotate(Math.atan2(v - y, u - x));
      ctx.beginPath();
      ctx.moveTo(-6, -7);
      ctx.lineTo(5, 0);
      ctx.lineTo(-6, 7);
      for (const [color, width] of [['#fff', 7], ['#104fba', 4]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      }
      ctx.restore();
      return tip;
    }
    x = u;
    y = v;
  }
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#be351e';
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  return [x, y];
}

export function createYoyleGuide(plan, fleet, onTeleport) {
  const { bounds, block } = plan;
  const stops = plan.stops.map(stop => ({ ...stop }));
  const waypointIndex = stops.length;
  const footprints = footprintIndex(plan.buildings, block * 8);
  const host = document.createElement('div');
  host.className = 'yg-host';
  host.hidden = true;
  host.innerHTML = `
    <button type="button" class="yg-button" aria-controls="yg-guide" aria-expanded="false">Map [V]</button>
    <aside class="yg-mini" aria-label="Navigation" hidden>
      <header title="Drag to move the minimap">
        <strong></strong>
        <button type="button" class="yg-cancel" aria-label="Stop navigation" title="Stop navigation">×</button>
      </header>
      <button type="button" class="yg-expand" aria-label="Open street map" aria-describedby="yg-miles" title="Open street map [V]">
        <canvas aria-label="Route map facing the camera direction"></canvas>
        <span aria-hidden="true">N</span>
        <b id="yg-miles" title="Distance remaining" hidden></b>
      </button>
      <div class="yg-next" role="status">
        <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path/></svg>
        <strong></strong>
      </div>
    </aside>
    <div class="yg-overlay" id="yg-guide" role="dialog" aria-label="Yoyle City street map" hidden>
      <section class="yg-sheet">
        <header class="game-menu-header">
          <svg width="22" height="20" viewBox="0 0 22 20" aria-hidden="true">
            <path d="M1 4L7 1L15 4L21 1V16L15 19L7 16L1 19Z" fill="#fff7c9" stroke="#163c6f"/>
            <path d="M7 1L15 4V19L7 16Z" fill="#a3cba2"/><path d="M2 14L7 7L14 11L20 6" fill="none" stroke="#ce5937" stroke-width="2"/>
          </svg>
          <h2>Yoyle City Street Map</h2>
          <button class="yg-close menu-small-button" type="button">Close</button>
        </header>
        <nav class="yg-tools" aria-label="Map controls">
          <button type="button" data-zoom="-1" aria-label="Zoom out">−</button>
          <button type="button" data-zoom="1" aria-label="Zoom in">+</button>
          <button type="button" data-view="player">My location</button>
          <button type="button" data-view="city">Whole city</button>
          <button type="button" class="yg-find-van"><canvas width="56" height="40"></canvas><strong></strong></button>
          <span>Click to pin · Shift-click over a stop · Drag to pan · Scroll to zoom</span>
          <div class="yg-pad-help">
            <b>D-pad</b> · <b>A</b> Route · <b>RT</b> Teleport · <b>X</b> Clear · <b>B</b> Close
            <br><b>Stick</b> Pan · <b>R3</b> Pin · <b>L3</b> Van · <b>LB/RB</b> Zoom · <b>Y</b> Center
          </div>
        </nav>
        <div class="yg-content">
          <div class="yg-viewport">
            <canvas class="yg-map" tabindex="-1" aria-label="Street map of Yoyle City. Click a location to set a waypoint."></canvas>
            <button type="button" class="yg-north" aria-pressed="false" title="Toggle north up" aria-label="Lock north up">
              N
              <svg viewBox="0 0 36 36" aria-hidden="true">
                <path d="M18 3L29 32L18 25L7 32Z" stroke="#1e3141" stroke-width="1.5" fill="#f6fafc"/>
                <path d="M18 3L18 25L7 32Z" fill="#b33123" stroke="#1e3141"/>
              </svg>
            </button>
            <svg class="yg-crosshair" viewBox="0 0 28 28" aria-hidden="true">
              <path d="M14 1v8m0 10v8M1 14h8m10 0h8" stroke="white" stroke-width="5"/>
              <path d="M14 1v8m0 10v8M1 14h8m10 0h8" stroke="#9c2c17" stroke-width="2"/>
            </svg>
          </div>
          <aside class="yg-index">
            <h3>Directions</h3>
            <div class="yg-status">
              <span role="status" id="yg-directions"></span>
              <button class="yg-teleport" type="button" aria-describedby="yg-directions" aria-keyshortcuts="T" hidden>Teleport [T]</button>
              <button class="yg-clear" type="button" hidden>Clear</button>
            </div>
            <div class="yg-stops"></div>
            <div class="yg-key">
              <span><i class="yg-you"></i>You</span><span><i class="yg-route"></i>Route</span>
              <span><i class="yg-house"></i>Building</span><span><i class="yg-avenue"></i>Avenue</span>
              <span><i class="yg-park"></i>Park</span><span><i class="yg-water"></i>Water</span>
            </div>
          </aside>
        </div>
        <footer><span>Original Processing sketch by carykh</span><span class="yg-coords"></span></footer>
      </section>
    </div>`;
  document.body.append(host);
  const find = selector => host.querySelector(selector);
  const canvas = find('.yg-map');
  const ctx = canvas.getContext('2d', { alpha: false });
  const overlay = find('.yg-overlay');
  const button = find('.yg-button');
  const status = find('.yg-status span');
  const clear = find('.yg-clear');
  const teleport = find('.yg-teleport');
  const compass = find('.yg-north');
  const finder = find('.yg-find-van');
  finder.hidden = !fleet;
  const finderIcon = finder.querySelector('canvas').getContext('2d');
  finderIcon.scale(2, 2);
  function showFinder(pink) {
    const text = pink ? 'Nearest pink van' : 'Find Supervan';
    finder.title = text;
    finder.setAttribute('aria-label', text);
    finder.querySelector('strong').textContent = text;
    finderIcon.clearRect(0, 0, 28, 20);
    drawVan(finderIcon, 14, 10, pink);
  }
  showFinder(true);
  const mini = find('.yg-mini');
  const miniCanvas = mini.querySelector('canvas');
  const miniCtx = miniCanvas.getContext('2d', { alpha: false });
  const miniName = mini.querySelector('header strong');
  const miles = mini.querySelector('#yg-miles');
  const cue = mini.querySelector('.yg-next strong');
  const arrow = mini.querySelector('path');
  const icons = {
    left: 'M18 21V11Q18 7 14 7H4M10 1L4 7L10 13',
    right: 'M6 21V11Q6 7 10 7H20M14 1L20 7L14 13',
    straight: 'M12 21V3M5 10L12 3L19 10',
    back: 'M19 21V9A7 7 0 0 0 5 9V18M1 13L5 18L10 13',
    arrived: 'M3 12L10 19L21 5',
    missing: 'M6 6L18 18M6 18L18 6',
  };
  const entries = stops.map(({ name, district }, index) => {
    const element = document.createElement('button');
    element.type = 'button';
    element.dataset.stop = index;
    element.setAttribute('aria-pressed', 'false');
    element.innerHTML = `<b>${index + 1}</b><span></span>`;
    element.querySelector('span').textContent = name;
    if (district) {
      element.classList.add('yg-plaza');
      const label = document.createElement('small');
      label.textContent = district + ' · Plaza';
      element.querySelector('span').append(label);
    }
    find('.yg-stops').append(element);
    return element;
  });

  const view = { x: 0, z: 0, w: 0, h: 0, scale: 0, yaw: 0 };
  const player = { x: 0, z: 0, yaw: 0, cameraYaw: 0, driving: false };
  let northUp = false;
  let waypoint;
  let selected = -1;
  let controller = false;
  let route = [];
  let hits = [];
  let dirty = false;
  function minScale() {
    const [sw, sh] = rotatedSize(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ, view.yaw);
    return Math.max(.0001, Math.min((view.w - 30) / sw, (view.h - 30) / sh));
  }
  const localScale = () => Math.max(minScale(), Math.min(view.w / 7, view.h / 8) / block);

  function aimedVan() {
    const pin = hitMarker(hits, view.w / 2, view.h / 2);
    return pin?.bay ? pin : null;
  }
  function render() {
    dirty = false;
    if (overlay.hidden) return;
    view.x = clamp(view.x, bounds.minX, bounds.maxX);
    view.z = clamp(view.z, bounds.minZ, bounds.maxZ);
    ctx.setTransform(canvas.width / view.w, 0, 0, canvas.height / view.h, 0, 0);
    const point = project(view);
    compass.style.setProperty('--north', view.yaw + 'rad');
    drawStreets(ctx, plan, footprints, view);
    traceRoute(ctx, route, point);
    const detail = view.scale * block;
    hits = drawPins(ctx, view, stops, selected, player, point, waypoint, detail >= 24 ? fleet?.bays : null, detail);
    const onVan = controller && aimedVan();
    const location = waypoint ?? player;
    find('.yg-coords').textContent = onVan ? 'R3 · ' + onVan.name :
      `${waypoint ? 'Pin ' : ''}X ${Math.round(location.x)}   Z ${Math.round(location.z)}`;
    drawScale(ctx, view, block);
    find('[data-zoom="-1"]').disabled = view.scale <= minScale();
    find('[data-zoom="1"]').disabled = view.scale >= 6;
  }
  function invalidate() {
    if (!dirty && !overlay.hidden) {
      dirty = true;
      requestAnimationFrame(render);
    }
  }
  function center(city = false) {
    view.x = city ? (bounds.minX + bounds.maxX) / 2 : player.x;
    view.z = city ? (bounds.minZ + bounds.maxZ) / 2 : player.z;
    view.scale = city ? minScale() : localScale();
    invalidate();
  }
  function zoom(factor, dx = 0, dy = 0) {
    const next = clamp(view.scale * factor, minScale(), 6);
    const [x, z] = rotate(dx, dy, -view.yaw);
    view.x += x * (1 / view.scale - 1 / next);
    view.z += z * (1 / view.scale - 1 / next);
    view.scale = next;
    invalidate();
  }
  function resize() {
    if (overlay.hidden) return;
    const ratio = Math.min(window.devicePixelRatio, 2);
    view.w = canvas.clientWidth;
    view.h = canvas.clientHeight;
    canvas.width = Math.round(view.w * ratio);
    canvas.height = Math.round(view.h * ratio);
    view.scale = Math.max(view.scale, minScale());
    invalidate();
  }
  new ResizeObserver(() => {
    if (overlay.hidden || (view.w === canvas.clientWidth && view.h === canvas.clientHeight)) return;
    resize();
    if (selected >= 0) directions(true);
  }).observe(canvas);

  function routeTo(target) {
    const walk = target.bay && plazaWalk(plan, fleet.bays, player, target, stops.at(-1));
    route = walk || waypointRoute(plan, player, target);
    return !!walk;
  }

  let directionsDirty = false, nextDirections = 0;
  function directions(fit = false) {
    directionsDirty = false;
    nextDirections = performance.now() + 100;
    const target = waypoint ?? stops[selected];
    clear.hidden = teleport.hidden = !target;
    teleport.textContent = 'Teleport' + (player.driving ? ' on foot' : '') + (controller ? ' [RT]' : ' [T]');
    route = [];
    if (target) {
      const dx = target.x - player.x;
      const dz = target.z - player.z;
      const acrossPlaza = routeTo(target);
      const heading = directionsLabel(dx, dz);
      const length = routeLength(route);
      const arrival = arrivalRadius(player, target);
      status.textContent = Math.hypot(dx, dz) < arrival ? 'You are here.' :
        acrossPlaza ? heading + ' · Walk across the plaza' :
        target.shore && route.length > 1 ? `${heading} · ${distanceLabel(length, block)} · Swim to pin` :
        route.length > 1 ? `${heading} · ${distanceLabel(length, block)} by road` : 'No street route found.';
      if (waypoint) status.textContent = '◆ ' + waypoint.name + ' · ' + status.textContent;
      if (fit) {
        const points = [[player.x, player.z], [target.x, target.z], ...route].map(([x, z]) => rotate(x, z, view.yaw));
        const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
        const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
        const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
        [view.x, view.z] = rotate(cx, cz, -view.yaw);
        const sx = (view.w - Math.min(96, view.w * .4)) / Math.max(1, Math.max(...xs) - Math.min(...xs));
        const sz = (view.h - Math.min(96, view.h * .4)) / Math.max(1, Math.max(...zs) - Math.min(...zs));
        view.scale = clamp(Math.min(sx, sz), minScale(), 3.3);
      }
    } else {
      status.textContent = controller ? 'Choose a stop or press R3 to set a waypoint.' : 'Choose a stop or tap the map to set a waypoint.';
      if (controller && player.driving) status.textContent += ' Teleport leaves your van here.';
    }
    invalidate();
  }

  let miniDirty = false;
  let nextPaint = 0;
  let nextRoute = 0;

  function renderMini(force = false) {
    const target = waypoint ?? stops[selected];
    if (target && miniName.textContent !== target.name) miniName.textContent = target.name;
    const hidden = !target || !overlay.hidden || host.hidden;
    if (mini.hidden !== hidden) mini.hidden = hidden;
    if (hidden) {
      miniDirty = false;
      return;
    }

    const now = performance.now();
    if (!force && (!miniDirty || now < nextPaint)) return;
    const w = miniCanvas.clientWidth, h = miniCanvas.clientHeight;
    if (!w || !h) return;
    nextPaint = now + 45;
    miniDirty = false;
    // Route from the current street again after deviating. The router
    // caches junction distances across calls for the same destination.
    // A moving van changes the endpoint even when the walker stands still.
    const end = route.at(-1);
    const gap = end ? Math.max(Math.hypot(player.x - route[0][0], player.z - route[0][1]),
      Math.hypot(target.x - end[0], target.z - end[1])) : Infinity;
    if (force || (route.length && gap > 9) || (gap > .7 && now >= nextRoute)) {
      routeTo(target);
      nextRoute = now + 150;
    } else if (gap > .7) miniDirty = true;

    const ratio = Math.min(window.devicePixelRatio, 2);
    const width = Math.round(w * ratio), height = Math.round(h * ratio);
    if (miniCanvas.width !== width || miniCanvas.height !== height) {
      miniCanvas.width = width;
      miniCanvas.height = height;
    }
    miniCtx.setTransform(width / w, 0, 0, height / h, 0, 0);
    const scale = w / (block * (player.driving ? 3.5 : 2.5));
    const yaw = northUp ? 0 : player.cameraYaw;
    const miniView = { x: player.x, z: player.z, w, h, yaw, scale };
    const point = project(miniView);
    mini.style.setProperty('--north', yaw + 'rad');
    drawStreets(miniCtx, plan, footprints, miniView);
    if (route.length > 1) {
      traceRoute(miniCtx, route, point);
      const [x, y] = drawRouteEnd(miniCtx, route, point, w, h);
      // Leave the arrow or destination dot visible as the map rotates.
      miles.classList.toggle('yg-below', x > w - 76 && y < 34);
    }
    drawPlayer(miniCtx, w / 2, h / 2, player.yaw - yaw, .78);
    const [icon, text] = nextStep(player, route, target, block);
    const remaining = remainingMiles(route, block, icon === 'arrived');
    if (miles.textContent !== remaining) {
      miles.hidden = !remaining;
      miles.textContent = remaining;
    }
    if (cue.textContent !== text) {
      cue.textContent = text;
      arrow.setAttribute('d', icons[icon]);
    }
  }
  new ResizeObserver(() => renderMini(true)).observe(miniCanvas);

  function select(i, pin) {
    selected = selected === i && !pin ? -1 : i;
    waypoint = pin;
    entries.forEach((entry, n) => entry.setAttribute('aria-pressed', String(n === selected)));
    if (selected < 0) center();
    directions(true);
    if (controller && !overlay.hidden && selected >= 0) focusStop(selected);
    renderMini(true);
  }

  function teleportToSelection() {
    if (host.hidden || overlay.hidden || selected < 0) return;
    if (refreshParkingPin(waypoint) === null) return select(-1);
    const target = waypoint ?? stops[selected];
    const error = onTeleport(target, selected === stops.length - 1);
    if (error) {
      status.textContent = error;
      return;
    }
    select(-1);
    setOpen(false);
  }
  teleport.addEventListener('click', teleportToSelection);

  function findVan() {
    if (!fleet || finder.disabled) return;
    const pin = fleet.supervan ? parkingPin(fleet.supervan) : nearestPinkVan(fleet.bays, player, plan.route);
    if (pin) select(waypointIndex, pin);
    else status.textContent = 'No van reachable by road.';
  }
  finder.addEventListener('click', findVan);

  function placeWaypoint(x, z) {
    // Keep tiny coordinate noise from producing a second turn on a street.
    x = clamp(Math.round(x * 100) / 100, bounds.minX + 1, bounds.maxX - 1);
    z = clamp(Math.round(z * 100) / 100, bounds.minZ + 1, bounds.maxZ - 1);
    // Keep the actual water pin. Only the road leg ends on dry ground.
    const shore = riverApproach(plan, { x, z });
    if (shore) return select(waypointIndex, { name: 'Waypoint', x, z, shore });
    // A building still needs a reachable wall. The closest edge can
    // face a gap too narrow to walk through.
    const obstacles = [];
    footprints(x - block, z - block, x + block, z + block, b => obstacles.push(b));
    const wall = (u, v) => obstacles.find(b =>
      Math.abs(u - b.x) < b.w / 2 + .6 && Math.abs(v - b.z) < b.d / 2 + .6);
    const hit = wall(x, z);
    if (hit) {
      const edges = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => {
        let u = x, v = z;
        for (let box = hit; box; box = wall(u, v)) {
          if (dx) u = box.x + dx * (box.w / 2 + .75);
          if (dz) v = box.z + dz * (box.d / 2 + .75);
        }
        return { x: u, z: v, distance: Math.abs(u - x) + Math.abs(v - z) };
      });
      ({ x, z } = edges.sort((a, b) => a.distance - b.distance)[0]);
    }
    select(waypointIndex, { name: 'Waypoint', x, z });
  }

  function setOpen(open) {
    overlay.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) {
      view.yaw = northUp ? 0 : player.cameraYaw;
      resize();
      center();
      directions(selected >= 0);
      if (controller) focusStop(Math.max(0, selected));
      else find('.yg-close').focus({ preventScroll: true });
    } else if (host.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    renderMini(true);
  }
  function toggle() {
    if (!host.hidden) setOpen(overlay.hidden);
  }
  function focusStop(index) {
    // A custom pin has no row. Focusing the first row here would make
    // A silently replace a saved waypoint with the Tower lift.
    if (index === waypointIndex) return canvas.focus({ preventScroll: true });
    const entry = entries[index];
    entry.focus({ preventScroll: true });
    entry.scrollIntoView({ block: 'nearest' });
  }
  function handleController(pressed, x, z, dt) {
    if (pressed('b') || pressed('view') || pressed('menu')) return setOpen(false);
    if (pressed('leftStick') && fleet && !finder.disabled) {
      findVan();
      return setOpen(false);
    }
    if (pressed('rightStick')) {
      const pin = aimedVan();
      if (pin) select(waypointIndex, parkingPin(pin.bay));
      else placeWaypoint(view.x, view.z);
      return setOpen(false);
    }
    // Browsing the list leaves the active route alone until A confirms it.
    const current = entries.indexOf(document.activeElement);
    const count = entries.length - Number(player.driving);
    const step = pressed('dpadDown') || pressed('dpadRight') ? 1 :
      pressed('dpadUp') || pressed('dpadLeft') ? -1 : 0;
    if (pressed('rightTrigger')) {
      // A custom pin keeps focus on the canvas. Only a deliberately
      // highlighted list entry replaces it when the player travels.
      if (current >= 0 && current < count && current !== selected) select(current);
      return teleportToSelection();
    }
    if (step) {
      const vertical = pressed('dpadDown') || pressed('dpadUp');
      if (current < 0) focusStop(step < 0 ? count - 1 : 0);
      else if (vertical && entries[0].offsetTop === entries[1].offsetTop) {
        // The narrow map lists two stops per row. Stay in the same column.
        const column = current % 2;
        const rows = Math.ceil((count - column) / 2);
        const row = (Math.floor(current / 2) + step + rows) % rows;
        focusStop(row * 2 + column);
      } else focusStop((current + step + count) % count);
    } else if (pressed('a') && current < 0 && waypoint) {
      setOpen(false);
    } else if (pressed('a') && current >= 0 && current < count) {
      if (current !== selected) select(current);
      setOpen(false);
    } else if (pressed('x') && selected >= 0) {
      select(selected);
    } else if (pressed('y')) {
      center();
    } else if (pressed('leftBumper') || pressed('rightBumper')) {
      zoom(pressed('rightBumper') ? 1.6 : 1 / 1.6);
    } else if (x || z) {
      const travel = 380 * dt / view.scale;
      const [dx, dz] = rotate(x, z, -view.yaw);
      view.x += dx * travel;
      view.z += dz * travel;
      invalidate();
    }
  }
  function setVisible(visible, connected = false) {
    if (controller !== connected) {
      controller = connected;
      host.classList.toggle('yg-controller', controller);
      button.textContent = controller ? 'Map [View]' : 'Map [V]';
      if (!overlay.hidden) {
        if (controller) focusStop(Math.max(0, selected));
        directions();
      }
    }
    const hidden = !visible;
    if (hidden && !overlay.hidden) setOpen(false);
    if (host.hidden !== hidden) {
      host.hidden = hidden;
      renderMini(true);
    }
  }
  // Other players can drive the Supervan across a stationary open map.
  // Check drawn positions at the relay cadence, without forcing a redraw
  // or a new road search on every animation frame.
  let nextScan = 0;
  const fleetPositions = new Map();
  function parkingMoved() {
    if (!fleet || overlay.hidden || view.scale * block < 24 || performance.now() < nextScan) return false;
    nextScan = performance.now() + 100;
    let moved = false;
    for (const bay of fleet.bays) {
      const previous = fleetPositions.get(bay);
      if (previous && previous.x === bay.x && previous.z === bay.z && previous.submerged === bay.submerged) continue;
      fleetPositions.set(bay, { x: bay.x, z: bay.z, submerged: bay.submerged });
      moved = true;
    }
    return moved;
  }
  function update(position, yaw, driving, van, cameraYaw = yaw, pink = false) {
    const last = stops.at(-1);
    const vanName = pink ? 'FreeSmart Van' : 'Supervan';
    if (last.name !== vanName) {
      last.name = vanName;
      entries.at(-1).querySelector('span').textContent = vanName;
      showFinder(!pink);
    }
    if (parkingMoved()) invalidate();
    const pinMoved = refreshParkingPin(waypoint);
    if (pinMoved === null) select(selected);
    const submerged = !!fleet?.supervan?.submerged;
    if (finder.disabled !== submerged) finder.disabled = submerged;
    if (driving && van) {
      position = van;
      if (selected === stops.length - 1) select(selected);
    }
    const vanMoved = van && (last.x !== van.x || last.z !== van.z);
    const moved = pinMoved || player.x !== position.x || player.z !== position.z || player.driving !== driving ||
      (vanMoved && selected === stops.length - 1);
    const changed = moved || vanMoved || player.yaw !== yaw || player.cameraYaw !== cameraYaw;
    // Moving endpoints invalidate the cached street search. Throttle
    // recalculation but always include the final position once stopped.
    if (!overlay.hidden && moved && selected >= 0) directionsDirty = true;
    const reroute = directionsDirty && !overlay.hidden && performance.now() >= nextDirections;
    if (!changed && !reroute) {
      if (miniDirty) renderMini();
      return;
    }
    player.x = position.x;
    player.z = position.z;
    player.yaw = yaw;
    player.cameraYaw = cameraYaw;
    if (player.driving !== driving) entries.at(-1).hidden = driving;
    player.driving = driving;
    if (van) {
      last.x = van.x;
      last.z = van.z;
    }
    if (overlay.hidden) {
      if (selected >= 0 && !host.hidden) {
        miniDirty = true;
        renderMini();
      }
      return;
    }
    if (reroute) directions();
    invalidate();
  }
  button.addEventListener('click', toggle);
  // Keep the window inside the game even after a viewport or UI size change.
  let moving = null;
  let dragged = false;
  function moveMini(x, y) {
    mini.style.bottom = 'auto';
    mini.style.left = clamp(x, 4, innerWidth - mini.offsetWidth - 4) + 'px';
    mini.style.top = clamp(y, 4, innerHeight - mini.offsetHeight - 4) + 'px';
  }
  function keepVisible() {
    if (mini.style.top && mini.offsetWidth) moveMini(mini.offsetLeft, mini.offsetTop);
  }
  window.addEventListener('resize', keepVisible);
  new ResizeObserver(keepVisible).observe(mini);
  mini.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest('.yg-cancel')) return;
    dragged = false;
    moving = { x: event.clientX, y: event.clientY, left: mini.offsetLeft, top: mini.offsetTop };
    event.target.setPointerCapture(event.pointerId);
  });
  mini.addEventListener('pointermove', event => {
    if (!moving || !event.isPrimary) return;
    const dx = event.clientX - moving.x, dy = event.clientY - moving.y;
    if (!dragged && Math.hypot(dx, dy) < 4) return;
    dragged = true;
    moveMini(moving.left + dx, moving.top + dy);
  });
  mini.addEventListener('lostpointercapture', () => { moving = null; });
  find('.yg-expand').addEventListener('click', event => {
    if (!dragged || event.detail === 0) toggle();
  });
  find('.yg-cancel').addEventListener('click', () => select(selected));
  clear.addEventListener('click', () => select(selected));
  compass.addEventListener('click', () => {
    northUp = !northUp;
    compass.setAttribute('aria-pressed', String(northUp));
    view.yaw = northUp ? 0 : player.cameraYaw;
    view.scale = Math.max(minScale(), view.scale);
    invalidate();
  });
  find('.yg-close').addEventListener('click', toggle);
  overlay.addEventListener('click', event => {
    if (event.target === overlay) return setOpen(false);
    const control = event.target.closest('button');
    if (!control) return;
    const { stop, view: target, zoom: delta } = control.dataset;
    if (stop !== undefined) select(Number(stop));
    if (target) center(target === 'city');
    if (delta) zoom(1.6 ** Number(delta));
  });
  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return [(event.clientX - rect.left) * view.w / rect.width,
      (event.clientY - rect.top) * view.h / rect.height];
  }
  function hit(event) {
    return event.shiftKey ? null : hitMarker(hits, ...canvasPoint(event));
  }
  let drag = null;
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    // Capture what was under the pointer before a moving player or
    // newly parked van can shift the labels during this click.
    const [x, y] = canvasPoint(event);
    drag = { x, y, cx: view.x, cz: view.z, moved: false, pin: hit(event), target: mapPosition(view, x, y) };
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || !event.isPrimary) {
      const pin = hit(event);
      canvas.classList.toggle('yg-hit', !!pin);
      canvas.title = pin ? 'Directions to ' + pin.name : '';
      return;
    }
    const [u, v] = canvasPoint(event);
    const dx = u - drag.x;
    const dy = v - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    const [x, z] = rotate(dx, dy, -view.yaw);
    view.x = drag.cx - x / view.scale;
    view.z = drag.cz - z / view.scale;
    invalidate();
  });
  canvas.addEventListener('pointerup', event => {
    if (!drag || !event.isPrimary) return;
    if (!drag.moved) {
      const { pin, target } = drag;
      if (pin?.bay) select(waypointIndex, parkingPin(pin.bay));
      else if (pin) select(pin.i);
      else placeWaypoint(...target);
    }
    drag = null;
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    const [x, y] = canvasPoint(event);
    zoom(Math.exp(-clamp(event.deltaY, -200, 200) * 0.003), x - view.w / 2, y - view.h / 2);
  }, { passive: false });
  return { update, setVisible, toggle, handleController, teleportToSelection, isOpen: () => !overlay.hidden };
}

function directionsLabel(dx, dz) {
  return directions[(Math.round(Math.atan2(dx, -dz) * 4 / Math.PI) + 8) % 8];
}
