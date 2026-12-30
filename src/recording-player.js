// Keep the player outside the list so a background refresh can't restart the clip.
export function createRecordingPlayer(dialog, pauseMusic, resumeMusic, discussion) {
  const video = dialog.querySelector('video');
  const title = dialog.querySelector('h2');
  const failure = dialog.querySelector('.video-failure');
  const save = failure.querySelector('a');
  let returnTo;
  dialog.querySelector('header button').addEventListener('click', () => dialog.close());
  video.addEventListener('error', () => {
    if (dialog.open) failure.hidden = false;
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    discussion.close();
    video.pause();
    video.removeAttribute('src');
    video.load();
    save.removeAttribute('href');
    if (document.activeElement === document.body) returnTo?.()?.focus();
    resumeMusic();
  });
  return function play(recording, fallbackFocus) {
    if (dialog.open) return;
    returnTo = fallbackFocus;
    title.textContent = recording.title;
    failure.hidden = true;
    save.href = recording.url;
    discussion.open(recording);
    dialog.showModal();
    dialog.scrollTop = 0;
    pauseMusic();
    video.src = recording.url;
    video.play().catch(error => {
      // On browsers that block autoplay the native play button still works.
      if (dialog.open && error.name === 'NotSupportedError') failure.hidden = false;
    });
  };
}
