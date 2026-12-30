// Only the dates printed on the site use the game's calendar. Storage, sorting,
// session expiry, timed rewards and the city clocks all use real time.
export const siteYear = year => Math.min(year, 2016);

const day = { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' };
const dateLabel = new Intl.DateTimeFormat('en-US', day);
const postLabel = new Intl.DateTimeFormat('en-US', { ...day, hour: 'numeric', minute: '2-digit' });

// Preserve the player's local month, day and clock reading even if daylight
// saving time changed on a different Sunday in the displayed year.
function calendarDate(timestamp) {
  const d = new Date(timestamp);
  return new Date(Date.UTC(siteYear(d.getFullYear()), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()));
}

export function formatCommentTime(timestamp) {
  return timestamp ? postLabel.format(calendarDate(timestamp)) : 'Just now';
}

export function siteDay(timestamp) {
  const date = calendarDate(timestamp);
  return { label: dateLabel.format(date), iso: date.toISOString().slice(0, 10) };
}
