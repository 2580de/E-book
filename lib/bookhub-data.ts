export type BookFormat = "Book" | "Audiobook" | "Video book" | "Article";

export type BookhubItem = {
  id: string;
  title: string;
  author: string;
  category: string;
  format: BookFormat;
  description: string;
  rating: string;
  accent: "moss" | "blue" | "amber" | "indigo" | "rose" | "teal";
  audioUrl?: string;
  videoUrl?: string;
  contentUrl?: string;
};

export const BOOK_CATALOGUE: BookhubItem[] = [
  { id: "quiet-coast", title: "The Quiet Coast", author: "Nadia Ferreira", category: "Fiction", format: "Book", description: "A coastal town, the stories it keeps, and the people who return when the tide turns.", rating: "4.6", accent: "moss" },
  { id: "signals-dark", title: "Signals in the Dark", author: "Tomasz Werner", category: "Sci-Fi & Fantasy", format: "Audiobook", description: "A repeating signal from the stars seems to know what humanity will do next.", rating: "4.4", accent: "blue" },
  { id: "letters-home", title: "Letters from Home", author: "Amara Okoye", category: "Biography & Memoir", format: "Video book", description: "A visual memoir about family, belonging, and letters connecting generations.", rating: "4.8", accent: "amber" },
  { id: "last-ledger", title: "The Last Ledger", author: "Hiro Sasaki", category: "Business & Economics", format: "Book", description: "A story of risk, incentives, and decisions that shape a family business.", rating: "4.2", accent: "indigo" },
  { id: "low-tide", title: "Low Tide", author: "Nadia Ferreira", category: "Mystery & Thriller", format: "Book", description: "A storm uncovers a secret a small harbour thought it had buried.", rating: "4.3", accent: "rose" },
  { id: "small-brave-steps", title: "Small, Brave Steps", author: "Mina Patel", category: "Self-Help & Growth", format: "Audiobook", description: "Realistic practices for building focus, confidence, and durable habits.", rating: "4.5", accent: "teal" },
  { id: "history-river", title: "A River Through Time", author: "Daniel K. Mensah", category: "History", format: "Book", description: "Trade, migration, and communities shaped by a changing river.", rating: "4.7", accent: "moss" },
  { id: "poems-after-rain", title: "Poems After Rain", author: "Wanjiku Njeri", category: "Poetry", format: "Book", description: "A collection about memory, city life, and starting again.", rating: "4.6", accent: "rose" },
  { id: "quiet-coast-audio", title: "The Quiet Coast — Audio", author: "Nadia Ferreira", category: "Fiction", format: "Audiobook", description: "An unhurried audio edition of the coastal novel.", rating: "4.6", accent: "blue" },
  { id: "coastal-towns", title: "Writing Coastal Towns", author: "Bookhub Editorial", category: "Fiction", format: "Article", description: "A short editorial on place, memory, and believable fictional communities.", rating: "4.1", accent: "amber" },
  { id: "field-notes", title: "Field Notes for Founders", author: "A. Mwangi", category: "Business & Economics", format: "Article", description: "A practical guide to testing a business idea before investing in it.", rating: "4.8", accent: "indigo" },
  { id: "sky-atlas", title: "The Sky Atlas", author: "Leila Haddad", category: "Science & Nature", format: "Book", description: "An accessible journey through the objects and mysteries above us.", rating: "4.7", accent: "teal" },
];

export const BOOKHUB_CATEGORIES = [
  "Fiction", "Sci-Fi & Fantasy", "Mystery & Thriller", "Biography & Memoir",
  "History", "Business & Economics", "Self-Help & Growth", "Poetry",
  "Science & Nature", "Technology", "Romance", "Children & Young Adult",
];

export const EDITORIALS = [
  { id: "reading-routines", title: "Build a reading routine that lasts", author: "Bookhub Editorial", category: "Reading life", kind: "News", date: "Editor's pick", summary: "Small, practical ways to make room for reading without turning it into another task on your list.", body: "A useful reading routine starts with a realistic moment in the day. Keep a book within reach, choose a manageable session, and let your interests guide what comes next. There is no single correct pace; consistency matters more than a perfect streak." },
  { id: "audio-learning", title: "When listening becomes a way to learn", author: "Bookhub Editorial", category: "Audio", kind: "Article", date: "Learning", summary: "Audiobooks can make stories and ideas easier to fit around a busy day.", body: "Listening is another way to engage with a book. Choose a quiet, safe moment, use a source that has the right to distribute the recording, and keep track of the ideas you want to revisit." },
  { id: "discover-local-voices", title: "Discovering new voices and perspectives", author: "Bookhub Editorial", category: "Community", kind: "Interview", date: "Community", summary: "A short editorial about exploring writers, genres, and experiences beyond your usual shelf.", body: "A varied reading list can introduce unfamiliar settings and perspectives. Try one new category at a time, check the author and publisher information, and save titles you want to explore later." },
  { id: "partner-note", title: "How sponsored recommendations work", author: "Bookhub Partnerships", category: "Disclosure", kind: "Sponsored", date: "Partner note", summary: "A clear explanation of how paid placements should be labelled in a discovery catalogue.", body: "Sponsored placements should always be visibly labelled. They are separate from editorial recommendations, and readers should be able to identify why a placement appears." },
];

export function getBook(id: string) {
  return BOOK_CATALOGUE.find((book) => book.id === id);
}

export function getEditorial(id: string) {
  return EDITORIALS.find((article) => article.id === id);
}
