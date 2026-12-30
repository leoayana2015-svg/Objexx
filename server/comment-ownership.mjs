import { randomUUID } from 'node:crypto';

// The local prototype used to remember only a display name. Never authorize
// a deletion by a submitted name, particularly the shared guest label "You".
function currentKey(res) {
  return res.commentKey ?? res.req.headers.cookie?.match(/(?:^|;\s*)objexxComment=([^;]+)/)?.[1];
}

function setKey(res, key) {
  res.commentKey = key;
  res.setHeader('Set-Cookie', `objexxComment=${key}; HttpOnly; SameSite=Strict; Path=/api/objexx; Max-Age=2592000`);
  return key;
}

export function signInCommenter(res, account) {
  account.commentKey ??= 'account-' + randomUUID();
  setKey(res, account.commentKey);
}

export function guestCommentKey(res) {
  const key = currentKey(res);
  return key?.startsWith('guest-') ? key : setKey(res, 'guest-' + randomUUID());
}

export function signedInAs(res, account) {
  return Boolean(account?.commentKey && account.commentKey === currentKey(res));
}

export function ownsComment(db, res, comment) {
  const key = currentKey(res);
  if (!key || comment.deleted) return false;
  const guest = db.guestCommentOwners[comment.id];
  if (guest) return guest === key;
  const author = comment.author.toLowerCase();
  // Old anonymous posts have no proof of which browser wrote them.
  if (author === 'you' || author === 'guest') return false;
  return signedInAs(res, db.accounts[author]);
}
