import './videos.css';
import { siteDay } from './site-dates.js';
import { createVideoDiscussion } from './video-discussion.js';
import { createRecordingPlayer } from './recording-player.js';

const endpoint = '/api/objexx/videos';
const maxSize = 100 * 1024 * 1024;
const maps = { general: 'General', neighborhood: 'Objexx Test Place', city: 'Objexx City', yoyle: 'Yoyle City' };
const size = bytes => bytes < 1024 * 1024 ? Math.ceil(bytes / 1024) + ' KB' : (bytes / 1048576).toFixed(2) + ' MB';
const runtime = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

async function request(path = '', options = {}) {
  const res = await fetch(endpoint + path, { cache: 'no-store', ...options });
  if (!res.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Run the local game server to share videos.');
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Unable to access videos.');
  return data;
}

// Optional clips installed on this computer are separate from player uploads.
async function installedClips() {
  if (!import.meta.env.OBJEXX_LOCAL_VIDEOS) return [];
  const response = await fetch('/local-scenes/videos.json');
  if (!response.ok) throw new Error('Could not load the local recordings.');
  const records = await response.json();
  const path = name => '/local-scenes/' + encodeURIComponent(name);
  return records.filter(r => /\.(mp4|webm)$/i.test(r.file) && !/[\\/]/.test(r.file)).map(r => ({
    id: 'local-' + r.file, title: r.title, author: r.author, scope: r.scope,
    bytes: r.bytes, duration: r.duration, createdAt: new Date(r.createdAt).getTime(),
    url: path(r.file), poster: r.poster && path(r.poster), canDelete: false,
  }));
}

export function createVideos({ author, openProfile, login, renderThreads, pauseMusic, resumeMusic }) {
  const dialog = document.querySelector('#attachment-player');
  const discussion = createVideoDiscussion(dialog, { request, author, openProfile, login, renderThreads, updateStats });
  const play = createRecordingPlayer(dialog, pauseMusic, resumeMusic, discussion);
  const form = document.querySelector('#video-form');
  const file = document.querySelector('#video-file');
  const title = document.querySelector('#video-title');
  const scope = document.querySelector('#video-scope');
  const preview = document.querySelector('#video-preview');
  const submit = document.querySelector('#video-post');
  const status = document.querySelector('#video-status');
  const list = document.querySelector('#video-list');
  const refresh = document.querySelector('#video-refresh');
  const filter = document.querySelector('#video-filter');
  const template = document.querySelector('#recording-row');
  const empty = document.querySelector('#video-empty');
  let records = [], selection, local, version = 0, busy = false;

  function message(text, error = false) {
    status.textContent = text;
    status.classList.toggle('error', error);
  }

  function lock(value) {
    busy = value;
    for (const input of [file, title, scope, refresh]) input.disabled = busy;
    submit.disabled = preview.disabled = busy || !selection;
    for (const button of list.querySelectorAll('.recording-remove')) button.disabled = busy;
  }

  function clearSelection() {
    if (selection) URL.revokeObjectURL(selection.url);
    selection = null;
    form.reset();
    lock(busy);
  }

  // Update counts in place. Replacing the list while a dialog is open
  // destroys the button that should regain focus when the player closes.
  let stats = {};
  const visibleRows = new Map();
  function updateStats(id, totals) {
    stats[id] = totals;
    const row = visibleRows.get(id);
    if (!row) return;
    const labels = { likes: 'like', dislikes: 'dislike', commentCount: 'comment' };
    for (const counter of row.querySelectorAll('[data-count]')) {
      const key = counter.dataset.count;
      const count = totals?.[key] ?? 0;
      const label = labels[key] + (count === 1 ? '' : 's');
      counter.textContent = count;
      counter.parentElement.title = count + ' ' + label;
      counter.parentElement.setAttribute('aria-label', count + ' ' + label);
    }
  }

  function render() {
    visibleRows.clear();
    const fragment = document.createDocumentFragment();
    for (const record of records) {
      if (filter.value && filter.value !== record.scope) continue;
      const row = template.content.firstElementChild.cloneNode(true);
      visibleRows.set(record.id, row);
      updateStats(record.id, stats[record.id]);
      const player = row.querySelector('.recording-play');
      const cover = row.querySelector('.recording-cover');
      const clock = row.querySelector('.recording-time');
      const name = row.querySelector('.recording-author');
      const remove = row.querySelector('.recording-remove');
      player.setAttribute('aria-label', 'Play ' + record.title);
      row.querySelector('.recording-title').textContent = record.title;
      player.addEventListener('click', () => play(record));
      if (record.poster) {
        const image = new Image();
        image.alt = '';
        image.src = record.poster;
        cover.prepend(image);
      } else {
        // A paused first frame keeps each thumbnail tied to the actual recording.
        const thumb = document.createElement('video');
        thumb.preload = 'metadata';
        thumb.muted = thumb.playsInline = true;
        thumb.addEventListener('loadedmetadata', () => {
          if (Number.isFinite(thumb.duration)) clock.textContent = runtime(thumb.duration);
        });
        thumb.src = record.url;
        cover.prepend(thumb);
      }
      clock.textContent = record.duration ? runtime(record.duration) : 'Play';
      const profile = openProfile(record.author);
      name.textContent = record.author === 'You' ? 'Guest' : record.author;
      if (profile) name.addEventListener('click', profile);
      else name.replaceWith(document.createTextNode(name.textContent));
      const date = siteDay(record.createdAt);
      const time = row.querySelector('time');
      time.dateTime = date.iso;
      time.textContent = date.label;
      row.querySelector('.recording-details').textContent = maps[record.scope] + ' · ' + size(record.bytes);
      if (record.canDelete) remove.addEventListener('click', () => removePost(record));
      else remove.remove();
      fragment.append(row);
    }
    empty.hidden = !!fragment.childElementCount;
    empty.textContent = filter.value ? 'No videos for this place yet.' : 'No videos yet. Post the first recording.';
    list.replaceChildren(fragment);
  }

  async function load() {
    if (busy) return;
    const current = ++version;
    refresh.disabled = true;
    const [clips, uploaded] = await Promise.allSettled([local ??= installedClips(), request()]);
    if (current !== version) return;
    stats = uploaded.value?.stats ?? {};
    if (clips.status === 'rejected') local = undefined;
    records = [...(uploaded.value?.videos || []), ...(clips.value || [])].sort((a,b) => b.createdAt - a.createdAt);
    refresh.disabled = false;
    render();
    const error = clips.reason || uploaded.reason;
    if (error) message(error.message, true);
    else if (!selection) message('Visible to players on this local server.');
  }

  async function removePost(record) {
    if (busy || !window.confirm('Delete “' + record.title + '” from Videos?')) return;
    ++version;
    lock(true);
    try {
      await request('/' + encodeURIComponent(record.id), {method:'DELETE'});
      records = records.filter(item => item.id !== record.id);
      render();
      message('Video deleted.');
    } catch (error) { message(error.message, true); }
    finally { lock(false); }
  }

  file.addEventListener('change', () => {
    const clip = file.files[0];
    if (selection) URL.revokeObjectURL(selection.url);
    selection = null;
    title.value = '';
    lock(false);
    if (!clip) return;
    if (!clip.size || clip.size > maxSize || !/\.(webm|mp4)$/i.test(clip.name)) {
      message('Choose a WebM or MP4 recording up to 100 MB.', true);
      return;
    }
    const url = URL.createObjectURL(clip);
    const probe = document.createElement('video');
    message('Checking your recording…');
    probe.preload = 'metadata';
    probe.onloadedmetadata = probe.onerror = () => {
      if (file.files[0] !== clip) return URL.revokeObjectURL(url);
      if (probe.error || !probe.videoWidth) {
        URL.revokeObjectURL(url);
        return message('This browser could not open the video. Try another recording.', true);
      }
      selection = {url, clip};
      title.value = clip.name.replace(/\.[^.]+$/, '').trim().slice(0,80);
      message(size(clip.size) + ' · Ready to post on this local server.');
      lock(false);
    };
    probe.src = url;
  });

  preview.addEventListener('click', () => {
    if (selection) play({title: title.value.trim() || selection.clip.name, url:selection.url});
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!selection || busy) return;
    if (!title.value.trim()) return message('Give the video a title.', true);
    const body = selection.clip;
    const type = /\.webm$/i.test(body.name) ? 'video/webm' : 'video/mp4';
    const params = new URLSearchParams({title:title.value.trim(), scope:scope.value, author:author()});
    ++version;
    lock(true);
    message('Posting recording…');
    try {
      const {video} = await request('?' + params, {method:'POST', body, headers:{'Content-Type':type}});
      clearSelection();
      filter.value = '';
      records.unshift(video);
      render();
      message('Video posted.');
    } catch (error) { message(error.message, true); }
    finally { lock(false); }
  });
  refresh.addEventListener('click', load);
  filter.addEventListener('change', render);
  function resetAccount() {
    if (dialog.open) dialog.close();
    discussion.reset();
    clearSelection();
  }
  return { load, play, resetAccount };
}
