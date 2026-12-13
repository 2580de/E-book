"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getBook } from "../../../lib/bookhub-data";

export default function BookDetailsPage() {
  const params = useParams<{ id: string }>();
  const book = getBook(params.id);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const ids: string[] = JSON.parse(localStorage.getItem("bookhub:saved:v1") || "[]");
      setSaved(ids.includes(params.id));
    } catch {
      setSaved(false);
    }
  }, [params.id]);

  function toggleSaved() {
    try {
      const ids: string[] = JSON.parse(localStorage.getItem("bookhub:saved:v1") || "[]");
      const next = ids.includes(params.id) ? ids.filter((id) => id !== params.id) : [...ids, params.id];
      localStorage.setItem("bookhub:saved:v1", JSON.stringify(next));
      setSaved(next.includes(params.id));
    } catch {
      setSaved(false);
    }
  }

  if (!book) {
    return <main className="app-shell feature-page"><header className="topbar"><Link className="brand" href="/"><span className="brand-mark">b</span><span>bookhub<span className="brand-period">.</span></span></Link></header><section className="feature-content"><span className="eyebrow"><i/> CATALOGUE</span><h1>We couldn&apos;t find that title.</h1><p className="feature-muted">It may have moved or may not be part of this sample catalogue.</p><Link className="primary-btn" href="/">Back to discovery ↗</Link></section></main>;
  }

  const playable = book.format === "Audiobook" || book.format === "Video book";
  return (
    <main className="app-shell feature-page">
      <header className="topbar">
        <Link className="brand" href="/"><span className="brand-mark">b</span><span>bookhub<span className="brand-period">.</span></span></Link>
        <nav className="desktop-nav" aria-label="Main navigation"><Link className="nav-link" href="/">Discover</Link><Link className="nav-link" href="/search">Search</Link><Link className="nav-link" href="/categories">Categories</Link><Link className="nav-link" href="/news">News & articles</Link><Link className="nav-link" href="/library">My library</Link></nav>
      </header>
      <section className="feature-content book-detail-layout">
        <div className={"detail-cover cover-" + book.accent}><span className="cover-format">{book.format}</span><span className="detail-cover-mark">B.</span><strong>{book.title}</strong><small>{book.author}</small><span className="cover-bottom">BOOKHUB EDITION</span></div>
        <div className="detail-copy">
          <span className="eyebrow"><i/> {book.category.toUpperCase()}</span>
          <h1>{book.title}</h1>
          <p className="detail-byline">By {book.author} · ★ {book.rating} reader score (sample)</p>
          <p className="feature-muted">{book.description}</p>
          <div className="detail-actions">
            <button className="primary-btn" onClick={toggleSaved}>{saved ? "Saved to your library ✓" : "Save to my library ♡"}</button>
            {playable && <Link className="secondary-btn" href={"/player/" + book.id}>{book.format === "Audiobook" ? "Open audio player ♫" : "Open video player ▷"}</Link>}
            <Link className="secondary-btn" href="/search">Find similar titles</Link>
          </div>
          <div className="feature-note"><strong>About availability</strong><p>This is an illustrative catalogue entry. A licensed reading, audio, or video source must be connected before full content can play. Bookhub does not host or distribute copyrighted works by default.</p></div>
          <Link className="feature-back" href="/">← Back to discovery</Link>
        </div>
      </section>
    </main>
  );
}
