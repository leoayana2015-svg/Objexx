import test from 'node:test';
import assert from 'node:assert/strict';
import { guestCommentKey, ownsComment, signInCommenter } from '../server/comment-ownership.mjs';

function client(cookie = '') {
  return {
    req: { headers: { cookie } },
    setHeader(name, value) {
      assert.equal(name, 'Set-Cookie');
      assert.match(value, /HttpOnly; SameSite=Strict/);
      this.cookie = value.split(';')[0];
    },
  };
}

test('an account can delete its earlier posts after login, even when switching accounts', () => {
  const db = { accounts: { alex: {}, ash: {} }, guestCommentOwners: {} };
  const post = { id: '1', author: 'Alex' };
  const browser = client();
  assert.equal(ownsComment(db, browser, post), false);
  signInCommenter(browser, db.accounts.alex);
  assert.equal(ownsComment(db, browser, post), true);
  const next = client(browser.cookie);
  assert.equal(ownsComment(db, next, post), true);
  assert.equal(ownsComment(db, next, { ...post, deleted: true }), false);
  signInCommenter(next, db.accounts.ash);
  assert.equal(ownsComment(db, next, post), false);
});

test('only the posting guest browser has access and legacy shared labels grant no rights', () => {
  const first = client();
  const db = { accounts: { you: {} }, guestCommentOwners: { a: guestCommentKey(first) } };
  const guest = { id: 'a', author: 'You' };
  const next = client(first.cookie);
  const other = client();
  guestCommentKey(other);
  assert.equal(ownsComment(db, next, guest), true);
  assert.equal(ownsComment(db, other, guest), false);
  assert.equal(ownsComment(db, next, { ...guest, id: 'b' }), false);
  signInCommenter(other, db.accounts.you);
  assert.equal(ownsComment(db, other, { ...guest, id: 'b' }), false);
});
