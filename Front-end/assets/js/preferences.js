import { getSession, loadProfile, saveInterests } from './app.js';
import { writeLocalState, readLocalState } from './sync.js';

const categoryInputs = [...document.querySelectorAll('.cat-card input')];
const formatInputs = [...document.querySelectorAll('.format-chip input')];
const count = document.querySelector('#selection-count');
const status = document.querySelector('#preferences-status');
const saveButton = document.querySelector('#save-interests');
const formatAliases = {
  Book: 'Books',
  Audiobook: 'Audiobooks',
  Audio: 'Audiobooks',
  'Video book': 'Video books',
  Article: 'Articles',
  'Text books': 'Books',
  'Video books': 'Video books',
  'Articles & essays': 'Articles',
};

function categoryName(input) {
  return input.closest('.cat-card').querySelector('.cat-name').textContent.trim();
}

function update() {
  count.textContent = categoryInputs.filter((input) => input.checked).length;
  writeLocalState({
    categories: categoryInputs.filter((input) => input.checked).map(categoryName),
    formats: formatInputs.filter((input) => input.checked).map((input) => input.dataset.format),
  });
}

function applyPreferences(categories, formats) {
  categoryInputs.forEach((input) => {
    const id = input.closest('.cat-card').id;
    const name = categoryName(input);
    input.checked = categories.includes(name) || categories.includes(id);
  });
  formatInputs.forEach((input) => {
    input.checked = formats.includes(input.dataset.format);
  });
  count.textContent = categoryInputs.filter((input) => input.checked).length;
}

const local = readLocalState();
if (Array.isArray(local.categories) || Array.isArray(local.formats)) {
  applyPreferences(
    Array.isArray(local.categories) ? local.categories : [],
    Array.isArray(local.formats) ? local.formats.map((format) => formatAliases[format] || format) : [],
  );
}

Promise.resolve(getSession()).then(async (session) => {
  if (!session?.user) return;
  const profile = await loadProfile(session.user.id);
  if (profile) {
    applyPreferences(
      profile.selected_categories || [],
      (profile.selected_formats || []).map((format) => formatAliases[format] || format),
    );
  }
}).catch((error) => {
  status.textContent = error instanceof Error ? `Could not load account preferences: ${error.message}` : 'Could not load account preferences.';
});

saveButton.addEventListener('click', async () => {
  const categories = categoryInputs.filter((input) => input.checked).map(categoryName);
  const formats = formatInputs.filter((input) => input.checked).map((input) => input.dataset.format);
  if (!formats.length) {
    status.textContent = 'Choose at least one format for your shelf.';
    return;
  }

  saveButton.disabled = true;
  status.textContent = 'Saving your preferences…';
  writeLocalState({ categories, formats });
  try {
    const session = await getSession();
    if (session?.user) {
      await saveInterests(session.user.id, categories, formats);
      status.textContent = 'Preferences saved to your account.';
    } else {
      status.textContent = 'Preferences saved on this device. Sign in to sync them to your account.';
    }
    window.setTimeout(() => location.assign('discover.html'), 500);
  } catch (error) {
    status.textContent = error instanceof Error ? `Could not sync preferences: ${error.message}` : 'Could not sync preferences.';
  } finally {
    saveButton.disabled = false;
  }
});

[...categoryInputs, ...formatInputs].forEach((input) => input.addEventListener('change', update));
