import { recentComments } from './comments.js';

// Local imports can reuse an ID from another thread or from Comments.
export function forumReplyKey(threadId, id) {
  return JSON.stringify([threadId, id]);
}

function field(value) {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

// Read older threads with no replies and merge browser copies into server
// threads. The first copy supplies the post and wins any reply ID conflicts.
export function normalizeForumThreads(records, deletedReplyIds = new Set()) {
  if (!Array.isArray(records)) return [];
  const threads = new Map();
  for (const record of records) {
    const id = field(record?.id);
    const title = field(record?.title).trim().replace(/\s+/g, ' ').slice(0, 48);
    const body = field(record?.body).trim().replace(/\s+/g, ' ').slice(0, 220);
    if (!id || !title || !body) continue;
    if (!threads.has(id)) {
      const createdAt = Number(field(record.createdAt));
      threads.set(id, {
        id, title, body,
        author: field(record.author).trim().replace(/\s+/g, '_').slice(0, 16) || 'Guest',
        createdAt: Number.isFinite(createdAt) && createdAt ? createdAt : Date.now(),
        replies: [],
      });
    }
    if (!Array.isArray(record.replies)) continue;
    const { replies } = threads.get(id);
    for (const reply of record.replies) {
      const replyId = field(reply?.id);
      if (!replyId || (reply.scope !== undefined && reply.scope !== 'general')) continue;
      if (reply.deleted !== true && deletedReplyIds.has(forumReplyKey(id, replyId))) continue;
      replies.push(reply);
    }
  }
  return [...threads.values()]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 40)
    .map(thread => ({ ...thread, replies: recentComments(thread.replies) }));
}
