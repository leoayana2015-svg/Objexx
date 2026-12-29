// Keep each song's playback position in its audio element. Only load songs
// the player actually selects, and pause the previous one before switching.
export function createWorldMusicPlayer(initialTrack, createAudio = url => new Audio(url)) {
  const songs = new Map();
  let current;

  function select(track) {
    let song = songs.get(track);
    if (!song) {
      song = createAudio(track);
      song.loop = true;
      song.preload = 'auto';
      song.volume = 0.28;
      songs.set(track, song);
    }
    if (current !== song) {
      current?.pause();
      current = song;
    }
    return current;
  }

  select(initialTrack);
  return { select, get current() { return current; } };
}

// The radio selects music for the existing world player. The Yoyle track is
// optional, so the preview and installs without it have a shorter playlist.
export function createVehicleRadio(world, pages, play) {
  const songs = [
    [world.city, 'Tycoon'],
    [world.yoyle, 'MJ'],
    [world.neighborhood, 'Donor'],
    [pages.default, 'The Oil Rig'],
    [pages.games, 'Salzburg'],
    [pages.news, 'Squarecat'],
    [pages.shop, 'Whiskey Lounge'],
  ].filter(([url]) => url);
  const panel = document.createElement('aside');
  panel.className = 'vehicle-radio';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Vehicle radio');
  panel.innerHTML = `
    <button type="button" aria-label="Previous song" title="Previous song">
      <svg viewBox="0 0 18 14" aria-hidden="true"><path d="M1 1h3v12H1zM5 7l11-6v12z"/></svg>
    </button>
    <div><small></small><strong aria-live="polite"></strong></div>
    <button type="button" aria-label="Next song" title="Next song">
      <svg viewBox="0 0 18 14" aria-hidden="true"><path d="M14 1h3v12h-3zM13 7L2 1v12z"/></svg>
    </button>
    <footer class="van-turbo" hidden>
      <b></b>
      <progress max="100" aria-label="Turbo charge"></progress>
      <output></output>
    </footer>`;
  const gauge = panel.querySelector('footer');
  const shortcut = gauge.querySelector('b');
  const charge = gauge.querySelector('progress');
  const percent = gauge.querySelector('output');
  const status = panel.querySelector('small');
  const title = panel.querySelector('strong');
  const [previous, next] = panel.querySelectorAll('button');
  previous.onclick = () => tune(-1);
  next.onclick = () => tune(1);
  document.body.append(panel);

  let index = -1;
  let station;
  function enter(defaultTrack) {
    if (station !== defaultTrack) {
      station = defaultTrack;
      index = songs.findIndex(([url]) => url === station);
    }
    title.textContent = songs[index][1];
  }

  function tune(delta) {
    if (panel.hidden) return;
    index = (index + delta + songs.length) % songs.length;
    title.textContent = songs[index][1];
    play();
  }

  function update(visible, enabled, controller, turbo) {
    if (panel.hidden === visible) panel.hidden = !visible;
    if (!visible) return;
    if (gauge.hidden === !!turbo) gauge.hidden = !turbo;
    if (turbo) {
      const value = Math.floor(turbo.charge * 100 + .0001);
      const label = turbo.depleted ? 'Charging' : turbo.waitRelease ? 'Release ' + (controller ? 'RB' : 'Shift')
        : 'Turbo ' + (controller ? 'RB' : 'Shift');
      if (shortcut.textContent !== label) shortcut.textContent = label;
      if (charge.value !== value || !percent.textContent) {
        charge.value = value;
        percent.textContent = value + '%';
      }
      gauge.classList.toggle('boosting', turbo.active);
      gauge.classList.toggle('charging', turbo.depleted);
    }
    const hint = enabled ? (controller ? 'D-pad ◀ ▶' : '[  ]') : 'Muted';
    const label = 'RADIO  ' + (index + 1) + '/' + songs.length + '  ·  ' + hint;
    if (status.textContent !== label) status.textContent = label;
  }

  return { enter, update, tune, get track() { return songs[index]?.[0]; } };
}
