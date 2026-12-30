import { forumReplyKey } from './forum.js';

// A single reply box moves between topics. Keep the drafts independent of
// both the new-thread form and the refresh of the public board.
export function createForumView({ formatTime, replyItem, save, status, authorLabel, authorNode, canPost }) {
  const list = document.querySelector('#forum-list');
  const form = document.querySelector('#forum-reply-form');
  const label = document.querySelector('#forum-reply-label');
  const input = document.querySelector('#forum-reply-text');
  const cancel = document.querySelector('#forum-reply-cancel');
  const errorBox = document.querySelector('#forum-reply-error');
  form.remove();
  const drafts = new Map();
  let expanded = null;
  let target = null;
  let records = [];
  let busy = false;

  function reset() {
    expanded = null;
    target = null;
    drafts.clear();
    input.value = '';
  }

  function choose(thread, parent = null) {
    if (busy || !canPost()) return;
    expanded = thread.id;
    const key = forumReplyKey(thread.id, parent?.id ?? null);
    target = { threadId: thread.id, parentId: parent?.id ?? null, key };
    input.value = drafts.get(key) || '';
    label.textContent = parent ? 'Reply to ' + authorLabel(parent, thread.id) : 'Reply to ' + thread.title;
    errorBox.textContent = '';
    render(records);
    input.focus({ preventScroll: true });
    form.scrollIntoView({ block: 'nearest' });
  }

  function toggle(id) {
    if (busy) return;
    expanded = expanded === id ? null : id;
    target = null;
    render(records);
    list.querySelectorAll('.forum-open')[records.findIndex(t => t.id === id)]?.focus({ preventScroll: true });
  }

  function cancelReply() {
    if (busy) return;
    target = null;
    render(records);
    list.querySelector('.forum-thread.is-open .forum-reply')?.focus();
  }

  function render(threads) {
    records = threads;
    if (!canPost()) target = null;
    const focused = document.activeElement === input;
    form.remove();
    list.replaceChildren();
    if (target && !threads.some(t => t.id === target.threadId &&
        (!target.parentId || t.replies.some(r => r.id === target.parentId && !r.deleted)))) {
      target = null;
      status('This post is no longer available.', 'error');
    }
    if (!threads.length) {
      const empty = document.createElement('li');
      empty.textContent = 'No threads yet.';
      list.append(empty);
      return;
    }
    for (const thread of threads) {
      const open = expanded === thread.id;
      const item = document.createElement('li');
      item.className = 'forum-thread' + (open ? ' is-open' : '');
      const meta = document.createElement('div');
      meta.className = 'comment-meta';
      const time = document.createElement('span');
      time.textContent = formatTime(thread.createdAt);
      meta.append(authorNode(thread.author === 'You' ? 'Guest' : thread.author), time);

      const title = document.createElement('h2');
      const toggleButton = document.createElement('button');
      toggleButton.type = 'button';
      toggleButton.className = 'forum-open';
      toggleButton.textContent = thread.title;
      toggleButton.setAttribute('aria-expanded', String(open));
      toggleButton.addEventListener('click', () => toggle(thread.id));
      title.append(toggleButton);
      const body = document.createElement('p');
      body.textContent = thread.body;
      item.append(meta, title, body);
      if (canPost()) {
        const reply = document.createElement('button');
        reply.type = 'button';
        reply.className = 'forum-reply';
        reply.textContent = 'Reply';
        reply.setAttribute('aria-label', 'Reply to ' + thread.title);
        reply.addEventListener('click', () => choose(thread));
        item.append(reply);
      }
      const count = thread.replies.filter(r => !r.deleted).length;
      const summary = document.createElement('button');
      summary.type = 'button';
      summary.className = 'forum-count';
      summary.textContent = !count && open ? 'Close' :
        (open ? 'Hide ' : '') + (count === 1 ? '1 reply' : count + ' replies');
      summary.setAttribute('aria-expanded', String(open));
      summary.addEventListener('click', () => toggle(thread.id));
      item.append(summary);

      if (open) {
        const replies = document.createElement('ol');
        replies.className = 'forum-replies';
        const byId = new Map(thread.replies.map(r => [r.id, r]));
        for (const row of [...thread.replies].reverse()) {
          const parent = byId.get(row.parentId);
          const entry = replyItem(row, parent, {
            threadId: thread.id,
            reply: () => choose(thread, row),
            remove: () => remove(thread, row),
          });
          replies.append(entry);
          if (target?.parentId === row.id) entry.append(form);
        }
        if (count) item.append(replies);
        else if (!target) {
          const empty = document.createElement('div');
          empty.className = 'forum-no-replies';
          empty.textContent = 'No replies yet.';
          item.append(empty);
        }
        if (target && !target.parentId) item.append(form);
      }
      list.append(item);
    }
    if (focused && target) input.focus({ preventScroll: true });
  }

  async function remove(thread, row) {
    if (busy || !window.confirm('Delete this reply? Any replies to it will stay.')) return;
    await update({ threadId: thread.id, id: row.id });
  }

  async function update(change) {
    busy = true;
    for (const control of form.elements) control.disabled = true;
    try {
      const { updated, warning } = await save(change);
      if (!change.id && target) {
        drafts.delete(target.key);
        target = null;
      }
      render(updated);
      if (warning) status(warning, 'error');
      else status(change.id ? 'Reply deleted.' : 'Reply posted.', 'success');
      if (!change.id) {
        list.querySelector('.is-open .forum-replies > li:last-child')?.scrollIntoView({ block: 'nearest' });
      }
    } catch (error) {
      status(error.message, 'error');
      if (target) errorBox.textContent = error.message;
    } finally {
      busy = false;
      for (const control of form.elements) control.disabled = false;
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!target || busy || !canPost()) return;
    const text = input.value.trim();
    if (!text) {
      errorBox.textContent = 'Type a reply first.';
      input.focus();
      return;
    }
    update({ threadId: target.threadId, parentId: target.parentId, text });
  });
  cancel.addEventListener('click', cancelReply);
  input.addEventListener('input', () => {
    if (target) drafts.set(target.key, input.value);
    errorBox.textContent = '';
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape') cancelReply();
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  return { render, reset };
}
