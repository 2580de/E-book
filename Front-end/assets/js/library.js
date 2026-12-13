import {
  byId,
  coverClass,
  escapeHTML,
  getLibrary,
  loadLibrary,
  refreshCatalog,
  safeImageUrl,
  toggleSaved,
} from './catalog.js';

const savedRoot = document.querySelector('#saved-items');
const recentRoot = document.querySelector('#recent-items');
const empty = document.querySelector('#library-empty');
const status = document.querySelector('#library-status');

function row(book, saved = false) {
  const state = getLibrary();
  const progress = state.progress[book.id] || 0;
  const image = safeImageUrl(book.coverUrl);
  return `<article class="library-row">
    <div class="mini-cover ${coverClass(book)}" aria-hidden="true">${image ? `<img src="${escapeHTML(image)}" alt="" loading="lazy">` : ''}</div>
    <div>
      <h3><a href="book.html?id=${encodeURIComponent(book.id)}">${escapeHTML(book.title)}</a></h3>
      <p>${escapeHTML(book.author)} · ${escapeHTML(book.format)} · ${escapeHTML(book.category)}</p>
      ${progress ? `<div class="progress-track" aria-label="Reading progress ${progress}%"><span style="width:${progress}%"></span></div><p>${progress}% progress</p>` : ''}
    </div>
    <div class="r-actions">
      <a class="r-action" href="book.html?id=${encodeURIComponent(book.id)}">${progress ? 'Continue' : 'Open'}</a>
      ${saved ? `<button class="icon-button" data-remove="${escapeHTML(book.id)}" aria-label="Remove ${escapeHTML(book.title)} from shelf">Remove</button>` : ''}
    </div>
  </article>`;
}

function render() {
  const state = getLibrary();
  const saved = state.saved.map(byId).filter(Boolean);
  const recent = state.recent.map(byId).filter(Boolean);
  savedRoot.innerHTML = saved.map((book) => row(book, true)).join('');
  recentRoot.innerHTML = recent.map((book) => row(book)).join('');
  empty.hidden = saved.length > 0;
  document.querySelector('#saved-count').textContent = saved.length;
  document.querySelector('#recent-count').textContent = recent.length;
}

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-remove]');
  if (!button) return;
  button.disabled = true;
  try {
    await toggleSaved(button.dataset.remove);
    render();
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : 'Could not remove this saved item.';
  } finally {
    button.disabled = false;
  }
});

window.addEventListener('bookhub:library-change', render);
Promise.all([refreshCatalog(), loadLibrary()])
  .then(() => {
    render();
    status.textContent = 'Saved titles and reading history are synced to your account when signed in.';
  })
  .catch((error) => {
    status.textContent = error instanceof Error ? error.message : 'Could not load your library.';
  });
