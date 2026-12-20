"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import styles from "./dashboard.module.css";

type Book = {
  id: string; title: string; author: string; category: string; format: string;
  description?: string | null; cover_image_url?: string | null;
};
type HistoryItem = {
  item_key: string; title: string; author: string | null; content_type: string;
  last_position_seconds: number; last_opened_at: string;
};
type DashboardData = {
  annualGoal: number;
  completedItemKeys: string[];
  progressByItem: Record<string, number>;
};

const DEFAULT_DATA: DashboardData = { annualGoal: 24, completedItemKeys: [], progressByItem: {} };
const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
};

export default function DashboardPage() {
  const router = useRouter();
  const supabase = useMemo(() => getSupabase(), []);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("Reader");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [savedBooks, setSavedBooks] = useState<Book[]>([]);
  const [recommendations, setRecommendations] = useState<Book[]>([]);
  const [dashboardData, setDashboardData] = useState<DashboardData>(DEFAULT_DATA);
  const [goalInput, setGoalInput] = useState("24");
  const [notice, setNotice] = useState("");

  const persistDashboardData = useCallback(async (next: DashboardData) => {
    if (!supabase) return;
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const { error: writeError } = await supabase.from("user_data").upsert({
      user_id: auth.user.id,
      data_key: "dashboard_v1",
      data_value: next,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,data_key" });
    if (writeError) throw writeError;
    setDashboardData(next);
  }, [supabase]);

  const loadDashboard = useCallback(async () => {
    if (!supabase) {
      setError("Supabase is not configured. Add the public project URL and publishable key to your environment.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) {
      router.replace("/?next=/dashboard");
      return;
    }

    const userId = auth.user.id;
    const [profileResult, historyResult, bookmarkResult, bookResult, dataResult] = await Promise.all([
      supabase.from("profiles").select("full_name,username,avatar_url").eq("id", userId).maybeSingle(),
      supabase.from("reading_history").select("item_key,title,author,content_type,last_position_seconds,last_opened_at").eq("user_id", userId).order("last_opened_at", { ascending: false }).limit(8),
      supabase.from("bookmarks").select("id,book_id,books(id,title,author,category,format,description,cover_image_url)").eq("user_id", userId).not("book_id", "is", null).order("created_at", { ascending: false }).limit(8),
      supabase.from("books").select("id,title,author,category,format,description,cover_image_url").order("created_at", { ascending: false }).limit(6),
      supabase.from("user_data").select("data_value").eq("user_id", userId).eq("data_key", "dashboard_v1").maybeSingle(),
    ]);

    const firstError = profileResult.error || historyResult.error || bookmarkResult.error || bookResult.error || dataResult.error;
    if (firstError) setError(firstError.message);

    const profile = profileResult.data;
    setName(profile?.full_name || profile?.username || auth.user.user_metadata?.display_name || auth.user.email?.split("@")[0] || "Reader");
    setHistory((historyResult.data || []) as HistoryItem[]);
    const mappedSaved = (bookmarkResult.data || []).map((row: any) => row.books).filter(Boolean) as Book[];
    setSavedBooks(mappedSaved);
    setRecommendations(((bookResult.data || []) as Book[]).filter(book => !mappedSaved.some(saved => saved.id === book.id)).slice(0, 4));

    const stored = dataResult.data?.data_value as Partial<DashboardData> | null;
    const normalized: DashboardData = {
      annualGoal: Number(stored?.annualGoal) > 0 ? Number(stored?.annualGoal) : DEFAULT_DATA.annualGoal,
      completedItemKeys: Array.isArray(stored?.completedItemKeys) ? stored!.completedItemKeys! : [],
      progressByItem: stored?.progressByItem && typeof stored.progressByItem === "object" ? stored.progressByItem : {},
    };
    setDashboardData(normalized);
    setGoalInput(String(normalized.annualGoal));
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => { void loadDashboard(); }, [loadDashboard]);

  const totalTime = history.reduce((sum, item) => sum + (item.last_position_seconds || 0), 0);
  const completedCount = dashboardData.completedItemKeys.length;
  const goalPercent = Math.min(100, Math.round((completedCount / Math.max(1, dashboardData.annualGoal)) * 100));
  const currentBook = history.find(item => !dashboardData.completedItemKeys.includes(item.item_key));
  const currentProgress = currentBook ? (dashboardData.progressByItem[currentBook.item_key] || 0) : 0;

  async function updateProgress(itemKey: string, amount: number) {
    const nextProgress = Math.min(100, Math.max(0, (dashboardData.progressByItem[itemKey] || 0) + amount));
    const next = { ...dashboardData, progressByItem: { ...dashboardData.progressByItem, [itemKey]: nextProgress } };
    setSaving(true);
    try {
      await persistDashboardData(next);
      setNotice("Reading progress saved to your account.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save progress."); }
    finally { setSaving(false); }
  }

  async function markCompleted(itemKey: string) {
    if (dashboardData.completedItemKeys.includes(itemKey)) return;
    const next = {
      ...dashboardData,
      completedItemKeys: [...dashboardData.completedItemKeys, itemKey],
      progressByItem: { ...dashboardData.progressByItem, [itemKey]: 100 },
    };
    setSaving(true);
    try {
      await persistDashboardData(next);
      setNotice("Book marked as completed.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update completion."); }
    finally { setSaving(false); }
  }

  async function saveGoal() {
    const goal = Number(goalInput);
    if (!Number.isInteger(goal) || goal < 1 || goal > 500) {
      setError("Choose a whole-number goal between 1 and 500 books.");
      return;
    }
    setSaving(true);
    try {
      await persistDashboardData({ ...dashboardData, annualGoal: goal });
      setNotice("Your annual reading goal has been updated.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save your goal."); }
    finally { setSaving(false); }
  }

  async function saveBook(book: Book) {
    if (!supabase) return;
    setSaving(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please sign in again.");
      const { error: saveError } = await supabase.from("bookmarks").insert({ user_id: auth.user.id, book_id: book.id });
      if (saveError) throw saveError;
      setSavedBooks(current => [book, ...current]);
      setRecommendations(current => current.filter(item => item.id !== book.id));
      setNotice("Book saved to your library.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save this book."); }
    finally { setSaving(false); }
  }

  const dateLabel = new Intl.DateTimeFormat("en-KE", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

  if (loading) return <main className={styles.page}><div className={styles.loading}>Loading your reading space…</div></main>;

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/" className={styles.brand}><span className={styles.brandMark}>b</span> bookhub<span className={styles.brandDot}>.</span></Link>
        <nav className={styles.nav}>
          <Link href="/">Discover</Link><Link href="/search">Search</Link><Link href="/categories">Categories</Link><Link href="/library">My library</Link><Link href="/history">History</Link>
        </nav>
        <button className={styles.profileButton} onClick={() => void supabase?.auth.signOut().then(() => router.replace("/"))}>Sign out</button>
      </header>

      <div className={styles.content}>
        <section className={styles.welcome}>
          <div><p className={styles.eyebrow}>YOUR READING SPACE</p><h1>Welcome back, {name.split(" ")[0]}.</h1><p className={styles.sub}>Small steps, lasting ideas. Here is your reading journey at a glance.</p></div>
          <p className={styles.date}>{dateLabel}</p>
        </section>

        {error && <p className={styles.alert} role="alert">{error}</p>}
        {notice && <p className={styles.notice} role="status">{notice}</p>}

        <section className={styles.stats}>
          <article><span>BOOKS COMPLETED</span><strong>{completedCount}</strong><small>Your completed reading list</small></article>
          <article><span>RECORDED READING TIME</span><strong>{formatDuration(totalTime)}</strong><small>Based on your reading history</small></article>
          <article><span>RECENTLY OPENED</span><strong>{history.length}</strong><small>Items in your recent history</small></article>
        </section>

        <div className={styles.columns}>
          <div className={styles.mainColumn}>
            <section className={styles.panel}>
              <div className={styles.panelHead}><div><p className={styles.eyebrow}>PICK UP WHERE YOU LEFT OFF</p><h2>Continue reading</h2></div><Link href="/history">Reading history ↗</Link></div>
              {currentBook ? <div className={styles.currentBook}>
                <div className={styles.bookCover}><span>BOOKHUB READER</span><strong>{currentBook.title}</strong><small>{currentBook.author || "Unknown author"}</small></div>
                <div className={styles.bookDetails}><p className={styles.bookMeta}>{currentBook.content_type}</p><h3>{currentBook.title}</h3><p className={styles.author}>{currentBook.author || "Unknown author"}</p>
                  <div className={styles.progressLine}><span>Personal progress</span><strong>{currentProgress}%</strong></div><div className={styles.track}><i style={{ width: currentProgress + "%" }} /></div>
                  <div className={styles.actions}><button disabled={saving} onClick={() => void updateProgress(currentBook.item_key, 5)}>Update +5%</button><button className={styles.secondary} disabled={saving} onClick={() => void markCompleted(currentBook.item_key)}>Mark completed</button></div>
                </div>
              </div> : <p className={styles.empty}>Your reading history is empty. Open a book or article to start building your journey.</p>}
            </section>

            <section className={styles.panel}>
              <div className={styles.panelHead}><div><p className={styles.eyebrow}>YOUR COLLECTION</p><h2>Saved bookshelf</h2></div><Link href="/library">View library ↗</Link></div>
              {savedBooks.length ? <div className={styles.bookGrid}>{savedBooks.slice(0, 4).map(book => <article className={styles.bookTile} key={book.id}><div className={styles.tileCover}><span>{book.category}</span><strong>{book.title}</strong></div><b>{book.title}</b><small>{book.author}</small></article>)}</div> : <p className={styles.empty}>You have not saved any books yet. Save titles from your recommendations to build your shelf.</p>}
            </section>

            <section className={styles.panel}>
              <div className={styles.panelHead}><div><p className={styles.eyebrow}>YOUR JOURNEY</p><h2>Recent activity</h2></div></div>
              {history.length ? <div className={styles.activity}>{history.slice(0, 5).map(item => <div key={item.item_key}><i /><p><strong>{item.title}</strong><small>{item.content_type} · Last opened {new Date(item.last_opened_at).toLocaleDateString()}</small></p></div>)}</div> : <p className={styles.empty}>Your recent activity will appear here as you read.</p>}
            </section>
          </div>

          <aside className={styles.sideColumn}>
            <section className={styles.goalCard}>
              <p className={styles.eyebrow}>A YEAR OF STORIES</p><h2>Annual reading goal</h2><p className={styles.goalIntro}>Set a target that keeps you curious and consistent.</p>
              <div className={styles.goalNumbers}><strong>{completedCount}</strong><span>of {dashboardData.annualGoal} books</span></div>
              <div className={styles.track}><i style={{ width: goalPercent + "%" }} /></div><p className={styles.goalFoot}>{goalPercent}% of your goal</p>
              <label className={styles.goalLabel}>Books to complete this year<input type="number" min="1" max="500" value={goalInput} onChange={e => setGoalInput(e.target.value)} /></label>
              <button className={styles.goalButton} disabled={saving} onClick={() => void saveGoal()}>Save reading goal</button>
            </section>

            <section className={styles.panel}>
              <div className={styles.panelHead}><div><p className={styles.eyebrow}>BASED ON YOUR LIBRARY</p><h2>Discover next</h2></div><Link href="/search">Explore ↗</Link></div>
              {recommendations.length ? recommendations.map(book => <div className={styles.recommend} key={book.id}><div className={styles.recCover}><strong>{book.title}</strong></div><div className={styles.recInfo}><b>{book.title}</b><small>{book.author} · {book.category}</small></div><button aria-label={"Save " + book.title} disabled={saving} onClick={() => void saveBook(book)}>＋</button></div>) : <p className={styles.empty}>New recommendations will appear when the public catalogue has books.</p>}
            </section>
          </aside>
        </div>
      </div>
      <footer className={styles.footer}>Bookhub · Discover. Read. Grow.</footer>
    </main>
  );
}
