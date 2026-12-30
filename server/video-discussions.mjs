import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { addComment, deleteComment, recentComments } from '../src/comments.js';

export class RecordingError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function readDiscussionBody(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new RecordingError(415, 'Send the comment or vote as JSON.');
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > 4096) throw new RecordingError(413, 'That request is too large.');
    chunks.push(chunk);
  }
  const invalid = new RecordingError(400, 'Invalid video discussion request.');
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw invalid;
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw invalid;
  return body;
}

async function readDiscussion(path) {
  try {
    const { comments, votes } = JSON.parse(await readFile(path, 'utf8'));
    return { comments: recentComments(comments), votes: new Map(votes) };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return { comments: [], votes: new Map() };
  }
}

function voteCounts(votes) {
  let likes = 0, dislikes = 0;
  for (const vote of votes.values()) {
    if (vote === 'like') likes++;
    if (vote === 'dislike') dislikes++;
  }
  return { likes, dislikes };
}

export async function videoStats(path) {
  const { comments, votes } = await readDiscussion(path);
  return { ...voteCounts(votes), commentCount: comments.filter(c => !c.deleted).length };
}

function applyAction(data, body, username) {
  if (!username || body.author !== username) {
    throw new RecordingError(403, 'Log in to comment or vote on videos.');
  }
  if (body.action === 'vote') {
    // Set a specific choice so a repeated request cannot accidentally undo it.
    if (body.vote === null) data.votes.delete(username);
    else if (body.vote === 'like' || body.vote === 'dislike') data.votes.set(username, body.vote);
    else throw new RecordingError(400, 'Choose Like, Dislike or remove your vote.');
  } else if (body.action === 'comment') {
    if (typeof body.text !== 'string') throw new RecordingError(400, 'Type a comment first.');
    const result = addComment(data.comments, { text: body.text, author: username, parentId: body.parentId });
    if (result.error) throw new RecordingError(400, result.error);
    data.comments = result.comments;
  } else if (body.action === 'delete') {
    const result = deleteComment(data.comments, { id: body.id }, c => c.author === username);
    if (result.error) throw new RecordingError(403, result.error);
    data.comments = result.comments;
  } else {
    throw new RecordingError(400, 'Unknown video discussion action.');
  }
}

export async function videoDiscussion(path, username, body) {
  const data = await readDiscussion(path);
  if (body) {
    applyAction(data, body, username);
    const temp = path + '.' + randomUUID() + '.tmp';
    try {
      const record = { comments: data.comments, votes: [...data.votes] };
      await writeFile(temp, JSON.stringify(record), { mode: 0o600, flag: 'wx' });
      await rename(temp, path);
    } finally {
      await rm(temp, { force: true });
    }
  }
  // Return only the viewer's choice. The list of voters stays on disk.
  return {
    comments: data.comments,
    ownCommentIds: data.comments.filter(c => !c.deleted && c.author === username).map(c => c.id),
    ...voteCounts(data.votes),
    vote: data.votes.get(username) ?? null,
    sessionUsername: username,
  };
}
