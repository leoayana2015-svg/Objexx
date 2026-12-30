import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCommentTime, siteDay } from '../src/site-dates.js';

test('new posts display 2016 without moving the original time or changing the input', () => {
  const now = new Date(2026, 11, 29, 17, 42);
  const stored = now.getTime();
  assert.equal(formatCommentTime(stored), 'Dec 29, 2016, 5:42 PM');
  assert.equal(siteDay(now).iso, '2016-12-29');
  assert.equal(now.getTime(), stored);
  assert.equal(formatCommentTime(0), 'Just now');
});

test('the calendar keeps archived years and the local day at midnight and on leap day', () => {
  for (const year of [2013, 2014, 2015, 2016]) {
    assert.equal(formatCommentTime(new Date(year, 4, 25, 0, 1)), 'May 25, ' + year + ', 12:01 AM');
  }
  assert.deepEqual(siteDay(new Date(2028, 1, 29, 23, 59)), { iso: '2016-02-29', label: 'Feb 29, 2016' });
});
