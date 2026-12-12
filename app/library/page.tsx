"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BOOK_CATALOGUE } from "../../lib/bookhub-data";

export default function LibraryPage() {
  const [savedIds, setSavedIds] = useState<string[]>([]);
  useEffect(() => {
    try { setSavedIds(JSON.parse(localStorage.getItem("bookhub:saved:v1") || "[]")); } catch { setSavedIds([]); }
  }, []);
  const saved = BOOK_CATALOGUE.filter((book) => savedIds.includes(book.id));
  function remove(id: string) {
    const next = savedIds.filter((item) => item !== id);
    setSavedIds(next);
    try { localStorage.setItem("bookhub:saved:v1", JSON.stringify(next)); } catch {}
  }
  return (
    <main className="app-shell feature-page">
      <header className="topbar"><Link className="brand" href="/"><span className="brand-mark">b</span><span>bookhub<span className="brand-period">.</span></span></Link><nav className="desktop-nav"><Link className="nav-link" href="/">Discover</Link><Link className="nav-link" href="/search">Search</Link><Link className="nav-link" href="/history">History</Link></nav></header>
      <section className="feature-content">
        <span className="eyebrow"><i/> YOUR BOOKSHELF</span><h1>Saved for later.</h1><p className="feature-muted">Your saved sample titles are stored in this browser. Account-synced bookmarks need the bookmarks table and verified Row Level Security policies.</p>
        {saved.length ? <div className="feature-result-list">{saved.map((book) => <article className="feature-result" key={book.id}><div className={"result-cover cover-" + book.accent}><span>{book.format}</span><strong>{book.title}</strong></div><div><span className="genre-label">{book.category}</span><h2>{book.title}</h2><p>{book.author}</p><div className="detail-actions"><Link className="feature-inline-link" href={"/book/" + book.id}>Details ↗</Link><button className="text-btn" onClick={() => remove(book.id)}>Remove</button></div></div></article>)}</div> : <div className="empty-state"><h3>Your shelf is waiting.</h3><p>Save titles from the discovery feed to see them here.</p><Link className="feature-inline-link" href="/">Explore the catalogue ↗</Link></div>}
      </section>
    </main>
  );
}
