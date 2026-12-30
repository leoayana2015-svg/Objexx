// Play local Sound effects independently of the music switch. Only create a
// context from a user gesture, and keep one voice per continuous sound.
export function createGameAudio(base, toggle) {
  const bank = new Map();
  const loops = new Map();
  let ctx, master, enabled = true, brakeReady = true, hornAt = 0;
  try { enabled = localStorage.getItem('objexx.effects') !== 'off'; } catch {}
  toggle.hidden = !base;
  function refresh() {
    toggle.textContent = 'Effects: ' + (enabled ? 'On' : 'Off');
    toggle.setAttribute('aria-pressed', String(enabled));
    if (master) master.gain.setTargetAtTime(+enabled, ctx.currentTime, .02);
  }
  refresh();

  function unlock() {
    if (!base || !window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.connect(ctx.destination);
      refresh();
      const sounds = ['motor', 'brakes', 'horn', 'dive', 'swim', 'splash'];
      if (import.meta.env.OBJEXX_TREE_SOUND) sounds.push('bonk');
      if (import.meta.env.OBJEXX_LANDING_SOUND) sounds.push('landing');
      if (import.meta.env.OBJEXX_ZAP_SOUND) sounds.push('zap');
      for (const name of sounds) {
        fetch(base + name + '.mp3').then(r => r.arrayBuffer()).then(bytes => ctx.decodeAudioData(bytes))
          .then(buffer => bank.set(name, buffer))
          .catch(() => console.warn('Unable to load local effect', name));
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function play(name, volume, rate = 1, loop = false) {
    if (!enabled || !bank.has(name)) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = bank.get(name);
    source.loop = loop;
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    source.connect(gain).connect(master);
    source.start();
    if (loop) loops.set(name, { source, gain });
  }
  function fade(name, volume, rate) {
    if (!ctx) return;
    const t = ctx.currentTime;
    if (!loops.has(name) && volume > 0) play(name, 0, rate, true);
    const voice = loops.get(name);
    if (!voice) return;
    voice.gain.gain.setTargetAtTime(volume, t, .045);
    voice.source.playbackRate.setTargetAtTime(rate, t, .09);
    if (!volume) {
      voice.source.stop(t + .23);
      loops.delete(name);
    }
  }
  function stop() {
    for (const name of loops.keys()) fade(name, 0, 1);
    brakeReady = true;
  }
  function update(van, player, ride) {
    if (!ctx || !enabled) return stop();
    const driving = van.occupied && !van.sinking && !van.rollover?.overturned;
    const speed = Math.abs(ride?.speed ?? van.speed);
    const revs = speed < 12 ? speed / 16 : speed < 25 ? .4 + (speed-12)/23 : .56 + (speed-25)/29;
    const load = Math.min(1, Math.max(0, van.acceleration / 12));
    const cabinMotor = ride?.driverId && !ride.sinking ? .12 + .09 * speed/42 : 0;
    const boost = driving && van.turbo.active ? .15 : 0;
    fade('motor', driving ? .23 + .19 * load + .16 * speed/42 : cabinMotor, .82 + revs + .17*load + boost);
    const skid = driving && speed > 7
      ? Math.min(1, Math.max(van.handbrake ? .4 : 0, Math.abs(van.slip) / .5)) : 0;
    fade('brakes', skid > .14 ? .11 + .2 * skid : 0, .87 + speed * .007);
    if (skid > .14) brakeReady = false;
    else if (!driving || van.acceleration > -6) brakeReady = true;
    if (brakeReady && driving && van.speed > 12 && van.acceleration < -20) {
      play('brakes', .26, .9 + speed*.005);
      brakeReady = false;
    }
    const wet = player.swim?.wet && !player.swim.climb;
    const diving = wet && player.swim.y < -2.35;
    const stroke = Math.min(1, player.velocity.length() / 6);
    fade('swim', wet && !diving ? .04 + stroke * .39 : 0, .79 + stroke * .51);
    fade('dive', diving ? .51 : 0, .95 + .12 * stroke);
  }
  function horn() {
    if (!ctx || ctx.currentTime < hornAt) return;
    play('horn', .3);
    hornAt = ctx.currentTime + .43;
  }
  function switchEffects() {
    enabled = !enabled;
    if (enabled) unlock();
    try { localStorage.setItem('objexx.effects', enabled ? 'on' : 'off'); } catch {}
    refresh();
  }
  return { unlock, stop, update, horn, play, switchEffects, get enabled() { return enabled; } };
}
