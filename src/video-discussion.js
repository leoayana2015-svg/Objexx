import { siteDay } from './site-dates.js';

// The same player handles gallery clicks and attached clips. A preview has
// no saved recording ID, so it never requests or edits a discussion.
export function createVideoDiscussion(dialog, { request, author, openProfile, login, renderThreads, updateStats }) {
  const find = selector => dialog.querySelector(selector);
  const panel = find('.video-discussion');
  const reactions = find('.video-reactions');
  const byline = find('.video-byline');
  const heading = find('#video-comments-heading');
  const refresh = find('.video-comments-refresh');
  const guest = find('.video-guest');
  const form = find('.video-comment-form');
  const input = find('.video-comment-input');
  const remaining = find('.video-remaining');
  const target = find('.video-reply-target');
  const cancel = find('.video-reply-cancel');
  const post = find('.video-comment-post');
  const message = find('.video-feedback');
  const list = find('.video-comments-list');
  const votes = { like: find('.video-like'), dislike: find('.video-dislike') };
  const drafts = new Map();
  let active;
  let writing;

  function canPost() {
    return !!active?.data?.sessionUsername && active.data.sessionUsername === author();
  }

  function controls() {
    const busy = active.busy;
    refresh.disabled = busy;
    form.hidden = !canPost();
    guest.hidden = !active.data || canPost();
    input.readOnly = cancel.disabled = busy;
    post.disabled = busy || !input.value.trim();
    remaining.textContent = input.value.length + ' / ' + input.maxLength;
    for (const button of Object.values(votes)) button.disabled = busy || !canPost();
    for (const button of list.querySelectorAll('.comment-reply, .comment-delete')) button.disabled = busy;
  }

  function draftKey() {
    return JSON.stringify([author(), active.id, active.parentId]);
  }

  function choose(parent = null, focus = true) {
    active.parentId = parent?.id ?? null;
    input.value = drafts.get(draftKey()) || '';
    target.hidden = !parent;
    target.querySelector('strong').textContent = parent ? 'Replying to ' + parent.author : '';
    target.querySelector('div').textContent = parent?.text || '';
    input.placeholder = parent ? 'Write a reply…' : 'Add a comment…';
    input.setAttribute('aria-label', parent ? 'Reply to ' + parent.author : 'Add a comment');
    post.textContent = parent ? 'Post Reply' : 'Post Comment';
    message.textContent = '';
    controls();
    if (focus) input.focus();
  }

  function remove(comment) {
    const kind = comment.parentId ? 'reply' : 'comment';
    if (window.confirm('Delete this ' + kind + '? Any replies will stay.')) {
      sync({ action: 'delete', id: comment.id });
    }
  }

  function render(data, action) {
    const previous = active.data;
    active.data = data;
    const commentCount = data.comments.filter(c => !c.deleted).length;
    updateStats(active.id, { likes: data.likes, dislikes: data.dislikes, commentCount });
    for (const [choice, button] of Object.entries(votes)) {
      const selected = data.vote === choice;
      button.setAttribute('aria-pressed', String(selected));
      button.querySelector('b').textContent = data[choice + 's'];
      button.title = selected ? 'Remove your vote' : (choice === 'like' ? 'Like' : 'Dislike');
    }
    heading.textContent = 'Comments (' + commentCount + ')';
    if (action === 'comment') {
      choose(null, false);
    } else if (active.parentId && !data.comments.some(c => c.id === active.parentId && !c.deleted)) {
      choose(null, false);
      message.textContent = 'The comment you were replying to was removed.';
    }
    // Voting should leave the reader's position and any active parent link intact.
    if (previous && previous.sessionUsername === data.sessionUsername &&
        JSON.stringify(previous.comments) === JSON.stringify(data.comments)) return;
    renderThreads(list, data.comments, 'general', comment => ({
      profile: openProfile(comment.author),
      canReply: canPost(),
      canDelete: canPost() && data.ownCommentIds.includes(comment.id),
      reply: () => choose(comment),
      remove: () => remove(comment),
    }));
    if (action === 'comment') {
      const latest = data.comments.find(c => c.author === author() && !c.deleted);
      const row = Array.from(list.querySelectorAll('[data-comment-id]')).find(el => el.dataset.commentId === latest?.id);
      row?.scrollIntoView({ block: 'nearest' });
    }
  }

  async function sync(change) {
    if (!active || active.busy || (change && !canPost())) return;
    const page = active;
    page.busy = true;
    controls();
    message.textContent = page.data ? '' : 'Loading comments…';
    const url = '/' + encodeURIComponent(page.id) + '/discussion';
    const key = draftKey();
    try {
      // A close and immediate reopen can race an in-flight post. Wait for
      // that save, and never draw the previous clip's result over this one.
      if (writing) await writing.catch(() => {});
      if (active !== page) return;
      const response = request(url, change && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...change, author: author() }),
      });
      if (change) writing = response;
      const data = await response;
      if (change?.action === 'comment') drafts.delete(key);
      if (active !== page) return;
      message.textContent = '';
      render(data, change?.action);
    } catch (error) {
      if (active === page) message.textContent = error.message || 'Could not load the comments. Try Refresh.';
    } finally {
      if (change) writing = null;
      if (active === page) {
        page.busy = false;
        controls();
      }
    }
  }

  function open(record) {
    active = null;
    panel.hidden = reactions.hidden = !record.id;
    if (!record.id) return;
    active = { id: record.id, data: null, busy: false };
    heading.textContent = 'Comments';
    list.replaceChildren();
    for (const button of Object.values(votes)) {
      button.setAttribute('aria-pressed', 'false');
      button.querySelector('b').textContent = '–';
      button.title = '';
    }
    const profile = openProfile(record.author);
    const name = document.createElement(profile ? 'button' : 'strong');
    name.textContent = record.author || 'Guest';
    if (profile) {
      name.type = 'button';
      name.addEventListener('click', profile);
    }
    byline.replaceChildren('By ', name, record.createdAt ? ' · ' + siteDay(record.createdAt).label : '');
    choose(null, false);
    sync();
  }

  input.addEventListener('input', () => {
    if (input.value) drafts.set(draftKey(), input.value);
    else drafts.delete(draftKey());
    controls();
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim();
    if (text && active) sync({ action: 'comment', text, parentId: active.parentId });
  });
  cancel.addEventListener('click', () => choose());
  refresh.addEventListener('click', () => sync());
  guest.querySelector('button').addEventListener('click', () => {
    dialog.close();
    login();
  });
  for (const [choice, button] of Object.entries(votes)) {
    button.addEventListener('click', () => {
      sync({ action: 'vote', vote: active.data.vote === choice ? null : choice });
    });
  }
  function close() {
    active = null;
    list.replaceChildren();
    input.value = '';
  }
  return { open, close, reset() { drafts.clear(); close(); } };
}
