import { TURBO_LIMIT } from './van-turbo.js';

const rayCount = 68;

// Open the lens quickly, then settle more gently as thrust cuts out.
// A stationary van pushing into a wall shouldn't look like it's racing.
export function boostStrength(level, van, dt, visible) {
  if (!visible || !van.occupied || van.pink || van.sinking) return 0;
  const speed = Math.max(0, Math.min(van.speed, TURBO_LIMIT));
  const target = van.turbo.active ? Math.min(speed / 10, .7 + .3 * speed / TURBO_LIMIT) : 0;
  const next = target + (level - target) * Math.exp(-dt * (target > level ? 12 : 7));
  return next < .004 ? 0 : next;
}

// Scatter a fixed set of rays around the frame. Each one travels along
// the same line for its lifetime, with a fine trailing end toward the road.
function windRay(_, i) {
  const angle = (i + Math.random()) * Math.PI * 2 / rayCount;
  const x = Math.cos(angle), y = Math.sin(angle);
  const edge = Math.max(Math.abs(x), Math.abs(y));
  return {
    x: x / edge, y: y / edge, phase: Math.random(),
    rate: 1.5 + Math.random() * 1.7, start: .55 + Math.random() * .23,
    size: .09 + Math.random() * .24, width: .7 + Math.random() ** 2 * 2.6,
    tint: i % 4 ? '#ffffff' : '#a0edff',
  };
}

function paintWind(ctx, rays, w, h, level, dt) {
  ctx.clearRect(0, 0, w, h);
  const cx = w * .5, cy = h * .4;
  const scale = Math.min(w, h) / 780;
  for (const ray of rays) {
    const t = ray.phase = (ray.phase + dt * ray.rate * (.5 + .5 * level)) % 1;
    const dx = cx * ray.x, dy = (ray.y < 0 ? cy : h - cy) * ray.y;
    const length = ray.size * (.45 + level * .55);
    const end = ray.start + (1 + length - ray.start) * t;
    const start = Math.max(ray.start, end - length);
    const width = scale * ray.width * (.5 + t) / Math.hypot(dx, dy);
    const x = cx + dx * end, y = cy + dy * end;
    ctx.fillStyle = ray.tint;
    ctx.globalAlpha = level * Math.min(.76, t * 2.8, (1 - t) * 3);
    ctx.beginPath();
    ctx.moveTo(cx + dx * start, cy + dy * start);
    ctx.lineTo(x + dy * width, y - dx * width);
    ctx.lineTo(x - dy * width, y + dx * width);
    ctx.fill();
  }
}

export function createTurboView(camera) {
  const wind = document.createElement('canvas');
  wind.id = 'turbo-wind';
  wind.hidden = true;
  wind.setAttribute('aria-hidden', 'true');
  document.body.append(wind);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let ctx, rays, base = camera.fov, level = 0;

  function setLens(fov) {
    if (camera.fov === fov) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  function reset(fov = base) {
    base = fov;
    level = 0;
    wind.hidden = true;
    setLens(base);
  }

  function update(van, dt, visible) {
    if (!level && !van.turbo.active) return;
    level = boostStrength(level, van, dt, visible && !reduce.matches);
    // A wider lens leaves the player's orbit and wall clearance intact.
    setLens(base + 22 * level);
    if (wind.hidden !== (level < .05)) wind.hidden = level < .05;
    if (wind.hidden) return;
    const scale = Math.min(1, 1600 / innerWidth, 1000 / innerHeight);
    const w = Math.round(innerWidth * scale), h = Math.round(innerHeight * scale);
    if (wind.width !== w || wind.height !== h) {
      wind.width = w;
      wind.height = h;
    }
    rays ??= Array.from({ length: rayCount }, windRay);
    ctx ??= wind.getContext('2d');
    paintWind(ctx, rays, w, h, level, dt);
  }

  return { reset, update };
}
