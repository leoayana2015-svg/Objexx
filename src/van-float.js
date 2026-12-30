import { pinkWheelReach, vanEdgePose } from './van-edge.js';
import { flowAt, riverAt } from './river-physics.js';
import { poolEdge, WATER_Y } from './pool-physics.js';

export function floatVan(pool, heading, speed, edge = null) {
  const dx = Math.sin(heading), dz = Math.cos(heading);
  const impact = Math.min(1, Math.abs(speed)/32);
  return { pool, dx, dz, impact, heading, time: 0, vx: dx*speed, vz: dz*speed,
    height: edge?.height ?? .08, vy: -1.3 - impact*2, pitch: edge?.pitch ?? 0, roll: edge?.roll ?? 0,
    pitchRate: speed*.042, rollRate: 0,
    yawRate: 0, wake: 0, speed };
}

// The wheel wells flood first, then the body displaces enough water to
// support the van. Water resistance acts on velocity relative to the stream.
export function stepFloat(f, p, throttle, steering, dt, surface = WATER_Y) {
  f.time += dt;
  if (f.pool.river) f.pool = riverAt(f.pool.plan, p) ?? f.pool;
  const stream = flowAt(f.pool, p);
  const u = f.vx-stream.x, v = f.vz-stream.z;
  const forward = f.dx*u + f.dz*v;
  const lateral = f.dz*u - f.dx*v;
  const drag = .84 + .122*Math.hypot(u,v);
  const acceleration = throttle*10.8 - forward*drag;
  f.vx += (acceleration*f.dx - lateral*(drag+1.4)*f.dz)*dt;
  f.vz += (acceleration*f.dz + lateral*(drag+1.4)*f.dx)*dt;
  const yaw = -steering * Math.sign(forward || throttle || 1) * Math.min(1.28, .47+.19*Math.abs(forward));
  f.yawRate += (yaw-f.yawRate) * (1-Math.exp(-3*dt));
  f.heading += f.yawRate*dt;
  f.dx = Math.sin(f.heading);
  f.dz = Math.cos(f.heading);
  p.x += f.vx*dt;
  p.z += f.vz*dt;

  const edge = poolEdge(f.pool, p);
  const out = edge.x*f.vx + edge.z*f.vz;
  // Powered wheels can pull the short van up the lip. An unattended van
  // should wash against the bank and stay afloat rather than driving out.
  const leaving = out > 0 && throttle*(edge.x*f.dx+edge.z*f.dz) > .32 && f.time > .36;
  if (!leaving && edge.distance < 2.98) {
    const force = (2.98-edge.distance)*15 + Math.max(0,out)*5;
    f.vx -= force*edge.x*dt;
    f.vz -= force*edge.z*dt;
    if (edge.distance < .08) {
      p.x -= edge.x*(.08-edge.distance);
      p.z -= edge.z*(.08-edge.distance);
      if (out > 0) {
        f.vx -= edge.x*out*1.24;
        f.vz -= edge.z*out*1.24;
      }
    }
  }
  f.speed = f.dx*f.vx + f.dz*f.vz;
  const bob = .066*Math.sin(f.time*3.4 + p.x*.27) + .047*Math.sin(f.time*2.1+p.z*.34);
  const shore = leaving ? Math.max(0, 1-edge.distance/3) : 0;
  const target = surface - 1.04 + bob;
  f.vy += ((target+(.08-target)*shore - f.height)*19 - f.vy*4.5)*dt;
  f.height += f.vy*dt;
  const trim = -.009*throttle + .024*Math.sin(f.time*2.5) - shore*.16*Math.sign(f.speed);
  f.pitchRate += ((trim-f.pitch)*22 - 5*f.pitchRate)*dt;
  f.pitch += f.pitchRate*dt;
  const heel = .039*Math.sin(f.time*2.1) + .014*f.yawRate*f.speed;
  f.rollRate += ((heel-f.roll)*17 - 4*f.rollRate)*dt;
  f.roll += f.rollRate*dt;
  if (edge.distance < 3) {
    // The deck keeps supporting a tire until the last axle is clear.
    // Ease back into buoyancy over the remaining distance to open water.
    // Use the same support in either direction, even if the driver stops.
    const contact = vanEdgePose(p, f.heading, true, at =>
      f.pool.river ? riverAt(f.pool.plan, at) : f.pool);
    const grip = edge.distance <= pinkWheelReach ? 1 :
      1 - Math.exp(-12 * dt * (3 - edge.distance) / (edge.distance - pinkWheelReach));
    f.height += ((contact?.height ?? .08) - f.height) * grip;
    f.pitch += ((contact?.pitch ?? 0) - f.pitch) * grip;
    f.roll += ((contact?.roll ?? 0) - f.roll) * grip;
  }
  return leaving && edge.distance <= 0;
}
