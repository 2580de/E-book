import { supabase } from './supabaseClient.js';

const DEMO_BOOKS = [
  { id: 'quiet-coast', title: 'The Quiet Coast', author: 'Nadia Ferreira', category: 'Fiction', format: 'Book', length: 312, year: 2025, blurb: 'A quiet, observant novel about a coastal town, the stories it keeps, and the people who return when the tide turns.', cover: 'moss', rating: '4.6' },
  { id: 'signals-dark', title: 'Signals in the Dark', author: 'Tomasz Werner', category: 'Sci-Fi & Fantasy', format: 'Audiobook', length: 8.4, year: 2024, blurb: 'A radio astronomer finds a repeating signal that seems to know what humanity will do next.', cover: 'rust', rating: '4.4' },
  { id: 'letters-home', title: 'Letters from Home', author: 'Amara Okoye', category: 'Biography & Memoir', format: 'Video book', length: 116, year: 2025, blurb: 'A visual memoir about family, belonging, and the ordinary letters that connect generations.', cover: 'amber', rating: '4.8' },
  { id: 'last-ledger', title: 'The Last Ledger', author: 'Hiro Sasaki', category: 'Business & Economics', format: 'Book', length: 284, year: 2023, blurb: 'A practical story of risk, incentives, and the decisions that make or break a family business.', cover: 'moss', rating: '4.2' },
  { id: 'low-tide', title: 'Low Tide', author: 'Nadia Ferreira', category: 'Mystery & Thriller', format: 'Book', length: 288, year: 2022, blurb: 'When a storm uncovers an old secret, a small harbour must decide which truths can survive daylight.', cover: 'rust', rating: '4.3' },
  { id: 'small-brave-steps', title: 'Small, Brave Steps', author: 'Mina Patel', category: 'Self-Help & Growth', format: 'Audiobook', length: 5.2, year: 2025, blurb: 'Short, realistic practices for building focus, confidence, and durable habits one day at a time.', cover: 'amber', rating: '4.5' },
  { id: 'history-river', title: 'A River Through Time', author: 'Daniel K. Mensah', category: 'History', format: 'Book', length: 366, year: 2021, blurb: 'A readable history of trade, migration, and the communities shaped by a changing river.', cover: 'moss', rating: '4.7' },
  { id: 'poems-after-rain', title: 'Poems After Rain', author: 'Wanjiku Njeri', category: 'Poetry', format: 'Book', length: 144, year: 2024, blurb: 'A compact collection about memory, city life, and the fragile optimism of starting again.', cover: 'rust', rating: '4.6' },
  { id: 'quiet-coast-audio', title: 'The Quiet Coast — Audiobook', author: 'Nadia Ferreira', category: 'Fiction', format: 'Audiobook', length: 8.7, year: 2025, blurb: 'The complete audio edition of The Quiet Coast, narrated with a thoughtful, unhurried pace.', cover: 'moss', rating: '4.6' },
  { id: 'coastal-towns', title: 'Writing Coastal Towns', author: 'Bookhub Editorial', category: 'Fiction', format: 'Article', length: 6, year: 2025, blurb: 'Nadia Ferreira discusses place, memory, and building believable communities in fiction.', cover: 'amber', rating: '4.1' },
  { id: 'quiet-coast-video', title: 'The Quiet Coast — Video Book', author: 'Nadia Ferreira', category: 'Fiction', format: 'Video book', length: 110, year: 2025, blurb: "An illustrated screen adaptation that brings the novel's seaside atmosphere to life.", cover: 'rust', rating: '4.4' },
  { id: 'founders-fieldnotes', title: 'Field Notes for Founders', author: 'A. Mwangi', category: 'Business & Economics', format: 'Article', length: 9, year: 2026, blurb: 'A concise guide to testing a small business idea before spending money building it.', cover: 'moss', rating: '4.8' },
];

const KEY = 'bookhub:library:v1';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export let BOOKS = DEMO_BOOKS;
export let catalogSource = 'sample catalogue';

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{"saved":[],"recent":[],"progress":{}}');
  } catch {
    return { saved: [], recent: [], progress: {} };
  }
}

function write(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent('bookhub:library-change', { detail: state }));
  return state;
}

function coverFor(index) {
  return ['moss', 'rust', 'amber'][index % 3];
}

function bookFormat(value) {
  const format = String(value || 'Book').trim().toLowerCase();
  if (['ebook', 'book', 'text book', 'textbook'].includes(format)) return 'Book';
  if (['audio', 'audiobook', 'audio book'].includes(format)) return 'Audiobook';
  if (['video', 'video_book', 'video book'].includes(format)) return 'Video book';
  if (format === 'article') return 'Article';
  return String(value);
}

export async function refreshCatalog() {
  if (!supabase) {
    BOOKS = DEMO_BOOKS;
    catalogSource = 'sample catalogue';
    return BOOKS;
  }

  const [bookResult, articleResult] = await Promise.all([
    supabase.from('books')
      .select('id,title,author,description,category,format,cover_image_url,content_url,published_year')
      .order('title', { ascending: true })
      .limit(250),
    supabase.from('articles')
      .select('id,title,author,content,category,image_url,created_at')
      .order('created_at', { ascending: false })
      .limit(250),
  ]);
  if (bookResult.error) throw new Error(`Could not load books: ${bookResult.error.message}`);
  if (articleResult.error) throw new Error(`Could not load articles: ${articleResult.error.message}`);

  const books = (bookResult.data || []).map((book, index) => ({
    id: book.id,
    title: book.title,
    author: book.author || 'Unknown author',
    category: book.category || 'Uncategorized',
    format: bookFormat(book.format),
    length: null,
    year: book.published_year || null,
    blurb: book.description || '',
    cover: coverFor(index),
    coverUrl: book.cover_image_url,
    contentUrl: book.content_url,
    rating: null,
    itemType: 'book',
  }));
  const articles = (articleResult.data || []).map((article, index) => ({
    id: article.id,
    title: article.title,
    author: article.author || 'Bookhub Editorial',
    category: article.category || 'Articles',
    format: 'Article',
    length: article.content ? Math.max(1, Math.ceil(article.content.trim().split(/\s+/).length / 200)) : null,
    year: article.created_at ? new Date(article.created_at).getFullYear() : null,
    blurb: article.content || '',
    cover: coverFor(index + books.length),
    coverUrl: article.image_url,
    contentUrl: null,
    rating: null,
    itemType: 'article',
  }));

  BOOKS = [...books, ...articles];
  catalogSource = 'Supabase catalogue';
  window.dispatchEvent(new CustomEvent('bookhub:catalog-change', { detail: BOOKS }));
  return BOOKS;
}

export function getLibrary() {
  return read();
}

export function isSaved(id) {
  return read().saved.includes(id);
}

export async function loadLibrary() {
  const state = read();
  if (!supabase) return state;

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error(`Could not verify the current account: ${authError.message}`);
  if (!user) return state;

  const [bookmarkResult, historyResult] = await Promise.all([
    supabase.from('bookmarks').select('book_id,article_id').eq('user_id', user.id),
    supabase.from('reading_history')
      .select('item_key,last_opened_at')
      .eq('user_id', user.id)
      .order('last_opened_at', { ascending: false })
      .limit(100),
  ]);
  if (bookmarkResult.error) throw new Error(`Could not load saved items: ${bookmarkResult.error.message}`);
  if (historyResult.error) throw new Error(`Could not load reading history: ${historyResult.error.message}`);

  const remoteSaved = (bookmarkResult.data || []).map((row) => row.book_id || row.article_id).filter(Boolean);
  const remoteRecent = (historyResult.data || []).map((row) => row.item_key);
  state.saved = [...new Set([...remoteSaved, ...state.saved])];
  state.recent = [...new Set([...remoteRecent, ...state.recent])].slice(0, 100);
  write(state);
  return state;
}

export async function toggleSaved(id) {
  const book = byId(id);
  const state = read();
  const saving = !state.saved.includes(id);
  state.saved = saving ? [...state.saved, id] : state.saved.filter((item) => item !== id);
  write(state);

  if (!supabase || !book || !UUID_PATTERN.test(id)) return saving;
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error(`Could not verify the current account: ${authError.message}`);
  if (!user) return saving;

  const column = book.itemType === 'article' ? 'article_id' : 'book_id';
  const result = saving
    ? await supabase.from('bookmarks').insert({ user_id: user.id, [column]: id })
    : await supabase.from('bookmarks').delete().eq('user_id', user.id).eq(column, id);
  if (result.error) {
    state.saved = saving ? state.saved.filter((item) => item !== id) : [...state.saved, id];
    write(state);
    throw new Error(`Could not sync saved item: ${result.error.message}`);
  }
  return saving;
}

export async function recordOpen(id) {
  const state = read();
  state.recent = [id, ...state.recent.filter((item) => item !== id)].slice(0, 12);
  write(state);

  const book = byId(id);
  if (!supabase || !book || !UUID_PATTERN.test(id)) return;
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error(`Could not verify the current account: ${authError.message}`);
  if (!user) return;

  const { error } = await supabase.from('reading_history').upsert({
    user_id: user.id,
    item_key: id,
    title: book.title,
    author: book.author,
    description: book.blurb,
    content_url: book.contentUrl || null,
    content_type: book.format,
    last_position_seconds: 0,
    last_opened_at: new Date().toISOString(),
  }, { onConflict: 'user_id,item_key' });
  if (error) throw new Error(`Could not sync reading history: ${error.message}`);
}

export function setProgress(id, value) {
  const state = read();
  state.progress[id] = Math.max(0, Math.min(100, Number(value) || 0));
  write(state);
}

export function byId(id) {
  return BOOKS.find((book) => book.id === id);
}

export function coverClass(book) {
  return book?.cover === 'rust' ? 'rust' : book?.cover === 'amber' ? 'amber' : '';
}

export function safeImageUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value, window.location.origin);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

export function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}
