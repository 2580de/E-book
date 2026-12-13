import { initNavigation, reveal } from './ui.js';
import { syncAcrossTabs } from './sync.js';
import { BOOKS, catalogSource, coverClass, escapeHTML, isSaved, refreshCatalog, safeImageUrl, toggleSaved } from './catalog.js';

initNavigation();
syncAcrossTabs();
reveal();

const featuredGrid = document.querySelector('#picks .grid');
if (featuredGrid) {
  const status = document.querySelector('#home-catalog-status');
  const renderFeatured = () => {
    const items = BOOKS.slice(0, 8);
    featuredGrid.innerHTML = items.length ? items.map((book) => {
      const coverUrl = safeImageUrl(book.coverUrl);
      return `<article class="book-card">
        <a class="book-cover cover-art ${coverClass(book)}" href="book.html?id=${encodeURIComponent(book.id)}" aria-label="Open ${escapeHTML(book.title)}">
          ${coverUrl ? `<img class="cover-photo" src="${escapeHTML(coverUrl)}" alt="" loading="lazy">` : ''}
          <span class="fmt-tag">${escapeHTML(book.format)}</span>
          <span class="cover-title">${escapeHTML(book.title)}</span>
        </a>
        <h3 class="book-title"><a href="book.html?id=${encodeURIComponent(book.id)}">${escapeHTML(book.title)}</a></h3>
        <p class="book-author">${escapeHTML(book.author)}</p>
        <div class="catalog-card-actions">
          <a class="see-all" href="book.html?id=${encodeURIComponent(book.id)}">Explore title →</a>
          <button class="icon-button" type="button" data-save="${escapeHTML(book.id)}" aria-pressed="${isSaved(book.id)}">${isSaved(book.id) ? '♥ Saved' : '＋ Save'}</button>
        </div>
      </article>`;
    }).join('') : '<p class="empty-state">No titles are available in the catalogue yet.</p>';
    if (status) status.textContent = `${items.length} titles · ${catalogSource}`;
  };

  featuredGrid.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-save]');
    if (!button) return;
    button.disabled = true;
    try {
      await toggleSaved(button.dataset.save);
      renderFeatured();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save this title.';
      if (status) status.textContent = message;
    } finally {
      button.disabled = false;
    }
  });

  refreshCatalog().then(renderFeatured).catch((error) => {
    featuredGrid.innerHTML = '';
    if (status) status.textContent = error instanceof Error ? error.message : 'The catalogue could not be loaded.';
  });
}
