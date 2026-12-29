// The local inserts are cut to the same dialogue, one per playable rig.
export function createMuseumMemory(folder, begin, end) {
  let film = null;
  let hiddenFor = 0;
  let seen = false;

  function finish() {
    if (!film) return;
    const video = film;
    film = null;
    video.pause();
    video.remove();
    end();
  }

  function update(dt, museum, player, sound) {
    if (!folder || film) return;
    if (!museum) {
      hiddenFor = 0;
      seen = false;
      return;
    }
    const p = player.root.position;
    const x = p.x - museum.x, z = p.z - museum.z;
    const behind = x > 8.4 && x < 13 && z < -5.93 && z > -7.64;
    if (!behind) {
      hiddenFor = 0;
      seen = false;
      return;
    }
    if (seen) return;
    hiddenFor = p.y < 2 ? hiddenFor + dt : 0;
    if (hiddenFor < .48) return;
    seen = true;
    const video = document.createElement('video');
    video.className = 'museum-memory';
    video.setAttribute('aria-label', 'Museum flashback. Press Escape or click to skip.');
    video.src = folder + player.characterId + '.mp4';
    video.playsInline = true;
    video.muted = !sound;
    video.volume = .68;
    video.onclick = video.onended = video.onerror = () => {
      if (film === video) finish();
    };
    film = video;
    begin();
    document.body.append(video);
    video.play().catch(() => {
      if (film === video) finish();
    });
  }
  return { update, finish, get playing() { return !!film; } };
}
