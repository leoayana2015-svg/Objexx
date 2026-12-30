// The native dialog keeps clicks, tab navigation and focus inside the ticket
// window. Each request belongs to one opening, even across a slow map load.
export function createTrainMenu(prepare, depart) {
  const dialog = document.querySelector('#train-menu');
  const back = dialog.querySelector('.menu-small-button');
  const routes = [...dialog.querySelectorAll('[data-train-to]')];
  const status = dialog.querySelector('[role=status]');
  let pending;

  // Reuse Games artwork, captions and descriptions, without duplicating
  // the Play, Comments or license controls inside the departure dialog.
  for (const button of routes) {
    const id = button.dataset.trainTo;
    const source = document.querySelector('[data-play-place="' + id + '"]').closest('.place-card');
    const card = button.closest('.place-card');
    const title = source.querySelector('h2').cloneNode(true);
    card.prepend(source.querySelector('.place-thumbnail').cloneNode(true));
    button.before(title, source.querySelector('p').cloneNode(true));
    button.setAttribute('aria-label', 'Board train to ' + title.textContent);
    card.addEventListener('click', () => choose(button));
  }

  function open(controller) {
    status.textContent = controller ? 'D-pad to choose  ·  A to board  ·  B to cancel'
      : '↑ ↓ to choose  ·  Enter to board  ·  Esc to cancel';
    dialog.showModal();
    routes[0].focus();
  }

  function cancel() {
    pending = null;
    dialog.close();
    for (const route of routes) route.disabled = false;
  }

  async function choose(button) {
    if (!dialog.open || pending) return;
    const id = button.dataset.trainTo;
    const request = pending = {};
    status.textContent = 'Preparing ' + button.parentElement.querySelector('h2').textContent + '…';
    for (const route of routes) route.disabled = true;
    try {
      await prepare(id);
      if (pending !== request) return;
      if (depart(id)) {
        cancel();
        return;
      }
      status.textContent = 'Move closer to an open train door to board.';
    } catch {
      if (pending !== request) return;
      status.textContent = 'Couldn’t load the map. Try again or choose another stop.';
    }
    pending = null;
    for (const route of routes) route.disabled = false;
    button.focus();
  }

  function move(direction) {
    if (pending) return;
    const current = routes.indexOf(document.activeElement);
    routes[(current + direction + routes.length) % routes.length].focus();
  }

  function keyboard(event) {
    if (event.code === 'Tab') return;
    event.preventDefault();
    if (event.repeat) return;
    switch (event.code) {
      case 'Escape': cancel(); break;
      case 'ArrowUp': case 'ArrowLeft': case 'KeyW': move(-1); break;
      case 'ArrowDown': case 'ArrowRight': case 'KeyS': move(1); break;
      case 'KeyF': case 'Space': case 'Enter': case 'NumpadEnter':
        if (dialog.contains(document.activeElement)) document.activeElement.click();
        break;
    }
  }

  function controller(pressed) {
    if (pressed('b') || pressed('menu')) cancel();
    else if (pressed('dpadDown') || pressed('dpadRight')) move(1);
    else if (pressed('dpadUp') || pressed('dpadLeft')) move(-1);
    else if (pressed('a') || pressed('x')) {
      if (dialog.contains(document.activeElement)) document.activeElement.click();
    }
  }

  back.addEventListener('click', cancel);
  dialog.addEventListener('cancel', cancel);
  return { open, cancel, keyboard, controller, get active() { return dialog.open; } };
}
