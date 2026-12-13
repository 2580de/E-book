import {
  byId,
  catalogSource,
  escapeHTML,
  getLibrary,
  isSaved,
  loadLibrary,
  recordOpen,
  refreshCatalog,
  safeImageUrl,
  setProgress,
  toggleSaved,
} from './catalog.js';

const id = new URLSearchParams(location.search).get('id') || 'quiet-coast';
const root = document.querySelector('#book-detail');

async function renderBook() {
  try {
    await refreshCatalog();
    await loadLibrary();
  } catch (error) {
    root.innerHTML = `<div class="empty-state" role="alert"><h2>Could not load this title</h2><p>${escapeHTML(error instanceof Error ? error.message : 'Please try again.')}</p><a class="btn btn-amber" href="search.html">Back to search</a></div>`;
    return;
  }

  const book = byId(id);
  if (!book) {
    root.innerHTML = `<div class="empty-state"><h2>Title not found</h2><p>This item is not in the ${escapeHTML(catalogSource)}.</p><a class="btn btn-amber" href="search.html">Back to search</a></div>`;
    return;
  }

  document.title = `${book.title} — Bookhub`;
  const progress = getLibrary().progress[book.id] || 0;
  const image = safeImageUrl(book.coverUrl);
  const mediaUrl = safeImageUrl(book.contentUrl);
  const mediaPreview = mediaUrl && book.format === 'Audiobook'
    ? `<audio controls preload="metadata" src="${escapeHTML(mediaUrl)}">Your browser does not support audio playback.</audio>`
    : mediaUrl && book.format === 'Video book'
      ? `<video controls preload="metadata" src="${escapeHTML(mediaUrl)}">Your browser does not support video playback.</video>`
      : mediaUrl
        ? `<a class="btn btn-ghost" href="${escapeHTML(mediaUrl)}" target="_blank" rel="noopener noreferrer">Open licensed content</a>`
        : '';
  const rating = book.rating ? `<span>★ ${escapeHTML(book.rating)} reader rating</span>` : '';
  const length = book.length
    ? `<span>${book.format === 'Audiobook' ? `${book.length} hours` : book.format === 'Video book' ? `${book.length} minutes` : book.format === 'Article' ? `${book.length} min read` : `${book.length} pages`}</span>`
    : '';

  root.innerHTML = `<div class="detail-cover cover-art ${escapeHTML(book.cover)}" aria-label="Illustrated cover">
    ${image ? `<img class="cover-photo" src="${escapeHTML(image)}" alt="" fetchpriority="high">` : ''}
    <span class="cover-title">${escapeHTML(book.title)}</span>
  </div>
  <div class="detail-copy">
    <p class="hero-eyebrow">${escapeHTML(book.format)} · ${escapeHTML(book.category)}</p>
    <h1>${escapeHTML(book.title)}</h1>
    <p class="byline">by ${escapeHTML(book.author)}</p>
    <div class="detail-meta">${rating}${length}${book.year ? `<span>Published ${escapeHTML(book.year)}</span>` : ''}</div>
    <p class="description">${escapeHTML(book.blurb)}</p>
    <div class="detail-actions">
      <a class="btn btn-amber" href="#sample">${book.format === 'Audiobook' ? 'Listen to preview' : book.format === 'Video book' ? 'Watch preview' : book.format === 'Article' ? 'Read article' : 'Read sample'}</a>
      <button class="btn btn-ghost" id="save-book" aria-pressed="${isSaved(book.id)}">${isSaved(book.id) ? '♥ Saved to My Shelf' : '＋ Save to My Shelf'}</button>
    </div>
    <div class="sample-panel" id="sample">
      <h2>Preview & reading progress</h2>
      ${mediaPreview || `<p>${book.format === 'Article' ? '' : 'Full text, audio streams, and video playback require a licensed content source.'}</p>`}
      <label for="progress-input" style="display:block;margin-top:18px;font-size:13px">Your progress: <strong id="progress-label">${progress}%</strong></label>
      <input id="progress-input" type="range" min="0" max="100" step="5" value="${progress}" style="width:min(100%,380px);accent-color:var(--amber);margin-top:12px">
      <p id="progress-message" aria-live="polite">Progress is saved on this device.</p>
    </div>
  </div>`;

  const saveButton = document.querySelector('#save-book');
  saveButton.addEventListener('click', async () => {
    saveButton.disabled = true;
    try {
      const saved = await toggleSaved(book.id);
      saveButton.textContent = saved ? '♥ Saved to My Shelf' : '＋ Save to My Shelf';
      saveButton.setAttribute('aria-pressed', String(saved));
    } catch (error) {
      document.querySelector('#progress-message').textContent = error instanceof Error ? error.message : 'Could not sync this saved item.';
    } finally {
      saveButton.disabled = false;
    }
  });

  const slider = document.querySelector('#progress-input');
  slider.addEventListener('input', () => {
    document.querySelector('#progress-label').textContent = `${slider.value}%`;
    setProgress(book.id, slider.value);
    document.querySelector('#progress-message').textContent = slider.value === '100'
      ? 'Completed — well done. Progress is saved on this device.'
      : 'Progress saved on this device.';
  });

  try {
    await recordOpen(book.id);
  } catch (error) {
    document.querySelector('#progress-message').textContent = error instanceof Error
      ? `This title opened, but history could not sync: ${error.message}`
      : 'This title opened, but history could not sync.';
  }
}

renderBook();
