// Forum threads may reuse IDs from a different topic or from Comments.
// Resolve a link only inside its own list, and never use an imported ID as CSS.
export function enableParentJump(reference, parentId) {
  reference.type = 'button';
  reference.title = 'Go to the original message';
  reference.addEventListener('click', () => {
    const list = reference.closest('.forum-replies, #comments-list, .video-comments-list');
    const parent = Array.from(list.querySelectorAll('[data-comment-id]'))
      .find(item => item.dataset.commentId === parentId);
    const body = parent?.querySelector(':scope > .comment-body');
    if (!body) return;

    // A second jump from this parent should retrace both steps. Starting
    // somewhere else in the conversation starts a fresh return path.
    let previous = list.querySelector('.discussion-back');
    const samePath = previous?.parentElement === reference.parentElement;
    previous?.remove();
    if (!samePath) previous = null;
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'discussion-back';
    back.textContent = 'Back to reply';
    back.addEventListener('click', () => {
      back.remove();
      if (previous) reference.parentElement.querySelector(':scope > .comment-body').after(previous);
      reveal(reference);
    });
    body.after(back);
    body.tabIndex = -1;
    reveal(body);
  });
}

function reveal(element) {
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: 'center', inline: 'nearest' });
}
