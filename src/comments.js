// Shared by the browser and Vite. The pre-map comment list is General.
const scopes = ['general', 'yoyle', 'city', 'neighborhood'];
const limit = 40;

function clean(entry) {
  const { scope = 'general', parentId = null } = entry;
  const text = String(entry.text ?? '').trim().replace(/\s+/g, ' ').slice(0, 180);
  if (!text || !scopes.includes(scope)) return null;
  if (parentId !== null && (typeof parentId !== 'string' || !parentId)) return null;
  return {
    id: String(entry.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    scope, parentId, text,
    author: String(entry.author ?? '').trim().replace(/\s+/g, '_').slice(0, 16) || 'Guest',
    createdAt: Number(entry.createdAt) || Date.now(),
  };
}

export function recentComments(records) {
  if (!Array.isArray(records)) return [];
  const indexed = new Map();
  for (const record of records) {
    const entry = record && clean(record);
    if (entry && !indexed.has(entry.id)) indexed.set(entry.id, entry);
  }
  const ordered = [...indexed.values()].sort((a, b) => b.createdAt - a.createdAt);
  const keep = new Set();
  for (const scope of scopes) {
    let room = limit;
    for (const entry of ordered) {
      if (!room) break;
      if (entry.scope !== scope || keep.has(entry.id)) continue;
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
  if (parentId !== null && !records.some(c => c.id === parentId && c.scope === scope)) {
    return { error: 'That comment is no longer available here.' };
  }
  const comment = clean({ text, author, scope, parentId });
  if (!comment) return { error: 'Type a comment first.' };
  const comments = recentComments([comment, ...records]);
  if (!comments.some(c => c.id === comment.id)) {
    return { error: 'This thread is full. Start a new comment.' };
  }
  return { comments };
}

// Keep replies in reading order with one level of indentation, even on
// narrow screens. Each reply still points to the exact post it answers.
export function commentThreads(records, scope) {
  const board = records.filter(c => c.scope === scope);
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
