import * as THREE from 'three';

// One small batch for all live sparks. Even a chain of hits has a fixed
// particle budget, and the batch stays hidden between crashes.
export function createShortCircuit(group) {
  const capacity = 96;
  const sparks = [];
  const streaks = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    capacity,
  );
  streaks.name = 'Streetlight sparks';
  streaks.frustumCulled = false;
  streaks.visible = false;
  streaks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(streaks);

  const transform = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const tint = new THREE.Color();

  function strike(post) {
    for (let i = 0; i < 32; i++) {
      const angle = Math.random() * 2 * Math.PI;
      const speed = 3 + Math.random() * 10;
      const flash = i < 10;
      sparks.push({
        x: post.x, y: i % 3 ? post.height - .24 : .36, z: post.z,
        vx: Math.cos(angle) * speed, vy: Math.random() * 13 - 5, vz: Math.sin(angle) * speed,
        time: 0, life: flash ? .11 : .22 + .3 * Math.random(), flash,
      });
    }
    if (sparks.length > capacity) sparks.splice(0, sparks.length - capacity);
    step(0);
  }

  function step(dt) {
    if (!sparks.length) return;
    let count = 0;
    for (const spark of sparks) {
      const { x, y, z, vx, vy, vz, life, flash } = spark;
      const t = spark.time += dt;
      const height = y + t * (vy - 11.5 * t);
      if (t >= life || height < .04) continue;
      const fade = 1 - t / life;
      direction.set(vx, vy - 23 * t, vz).normalize();
      transform.position.set(x + vx*t, height, z + vz*t);
      transform.quaternion.setFromUnitVectors(up, direction);
      const radius = flash ? .14 * fade : .065 * Math.sqrt(fade);
      transform.scale.set(radius, (flash ? 1.35 : .52) * fade, radius);
      transform.updateMatrix();
      streaks.setMatrixAt(count, transform.matrix);
      tint.set(flash ? 0x99ebff : fade > .72 ? 0xfffee4 : fade > .38 ? 0xffce52 : 0xff7326);
      streaks.setColorAt(count, tint);
      sparks[count++] = spark;
    }
    sparks.length = streaks.count = count;
    streaks.visible = count > 0;
    streaks.instanceMatrix.needsUpdate = true;
    streaks.instanceColor.needsUpdate = true;
  }

  return { strike, step };
}
