// Shared by the browser and Vite. The pre-map comment list is General.
const scopes = ['general', 'yoyle', 'city', 'neighborhood'];
const limit = 40;

function stringField(value) {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

function clean(entry) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
  const { scope = 'general', parentId = null } = entry;
  if (!scopes.includes(scope)) return null;
  if (parentId !== null && (typeof parentId !== 'string' || !parentId)) return null;
  const id = stringField(entry.id);
  const timestamp = Number(stringField(entry.createdAt));
  const createdAt = Number.isFinite(timestamp) && timestamp ? timestamp : Date.now();
  if (entry.deleted === true) {
    if (!id) return null;
    return { id, scope, parentId, text: '', author: '', createdAt, deleted: true };
  }
  const text = stringField(entry.text).trim().replace(/\s+/g, ' ').slice(0, 180);
  if (!text) return null;
  return {
    id: id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    scope, parentId, text,
    author: stringField(entry.author).trim().replace(/\s+/g, '_').slice(0, 16) || 'Guest',
    createdAt,
  };
}

export function recentComments(records) {
  if (!Array.isArray(records)) return [];
  const indexed = new Map();
  for (const record of records) {
    const entry = clean(record);
    if (entry && !indexed.has(entry.id)) indexed.set(entry.id, entry);
  }
  const ordered = [...indexed.values()].sort((a, b) => b.createdAt - a.createdAt);
  const keep = new Set();
  for (const scope of scopes) {
    let room = limit;
    for (const entry of ordered) {
      if (!room) break;
      // Deleted posts only stay as ancestors of a retained reply.
      if (entry.scope !== scope || entry.deleted || keep.has(entry.id)) continue;
      // Reserve space for the whole parent chain before retaining a reply.
      // Imported data can arrive newest-first or reference a missing post.
      const chain = new Set();
      let node = entry;
      while (node && node.scope === scope && !chain.has(node.id) && chain.size < room) {
        chain.add(node.id);
        if (node.parentId === null || (keep.has(node.parentId) && indexed.get(node.parentId).scope === scope)) {
          for (const id of chain) keep.add(id);
          room -= chain.size;
          break;
        }
        node = indexed.get(node.parentId);
      }
    }
  }
  return ordered.filter(entry => keep.has(entry.id));
}

export function addComment(records, { text, author, scope = 'general', parentId = null }) {
  if (!scopes.includes(scope)) return { error: 'Choose a valid comments page.' };
  const existing = recentComments(records);
  if (parentId !== null && !existing.some(c => c.id === parentId && c.scope === scope && !c.deleted)) {
    return { error: 'That comment is no longer available here.' };
  }
  const comment = clean({ text, author, scope, parentId });
  if (!comment) return { error: 'Type a comment first.' };
  const comments = recentComments([comment, ...existing]);
  if (!comments.some(c => c.id === comment.id)) {
    return { error: 'This thread is full. Start a new comment.' };
  }
  return { comments, id: comment.id };
}

export function deleteComment(records, { id, scope = 'general' }, canDelete) {
  if (!scopes.includes(scope)) return { error: 'Choose a valid comments page.' };
  const existing = recentComments(records);
  const comment = existing.find(c => c.id === id && c.scope === scope);
  if (!comment || comment.deleted) return { error: 'That comment is no longer available here.' };
  if (typeof canDelete !== 'function' || !canDelete(comment)) {
    return { error: 'You can only delete your own comments.' };
  }
  // Mark the normalized copy. Rebuilding the chains removes any unused ancestors.
  comment.deleted = true;
  return { comments: recentComments(existing) };
}

// Keep replies in reading order with one level of indentation, even on
// narrow screens. Each reply still points to the exact post it answers.
export function commentThreads(records, scope) {
  const board = recentComments(records).filter(c => c.scope === scope);
  const indexed = new Map(board.map(c => [c.id, c]));
  const threads = new Map();
  for (const comment of board) {
    let root = comment;
    while (root.parentId) root = indexed.get(root.parentId);
    if (!threads.has(root.id)) threads.set(root.id, { root, replies: [] });
    if (comment !== root) {
      threads.get(root.id).replies.unshift({ comment, parent: indexed.get(comment.parentId) });
    }
  }
  return [...threads.values()];
}
