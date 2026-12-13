"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BOOK_CATALOGUE, BOOKHUB_CATEGORIES } from "../../lib/bookhub-data";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [format, setFormat] = useState("All formats");
  const [category, setCategory] = useState("All categories");
  const [sort, setSort] = useState("Recommended");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQuery(params.get("q") || "");
    setCategory(params.get("category") || "All categories");
    setFormat(params.get("format") || "All formats");
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items = BOOK_CATALOGUE.filter((item) =>
      (!q || [item.title, item.author, item.category, item.format, item.description].join(" ").toLowerCase().includes(q)) &&
      (format === "All formats" || item.format === format) &&
      (category === "All categories" || item.category === category)
    );
    if (sort === "Title A–Z") items.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "Top rated") items.sort((a, b) => Number(b.rating) - Number(a.rating));
    return items;
  }, [query, format, category, sort]);

  return (
    <main className="app-shell feature-page">
      <header className="topbar"><Link className="brand" href="/"><span className="brand-mark">b</span><span>bookhub<span className="brand-period">.</span></span></Link><nav className="desktop-nav"><Link className="nav-link" href="/">Discover</Link><Link className="nav-link" href="/categories">Categories</Link><Link className="nav-link" href="/news">News & articles</Link><Link className="nav-link" href="/library">My library</Link></nav></header>
      <section className="feature-content">
        <span className="eyebrow"><i/> SEARCH THE CATALOGUE</span><h1>Find your next read.</h1><p className="feature-muted">Search titles, authors, formats, and topics. Results currently include the project&apos;s illustrative catalogue.</p>
        <div className="feature-search-controls">
          <label className="feature-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search books, authors, topics…" aria-label="Search catalogue"/></label>
          <label className="feature-select"><span>FORMAT</span><select value={format} onChange={(event) => setFormat(event.target.value)}><option>All formats</option><option>Book</option><option>Audiobook</option><option>Video book</option><option>Article</option></select></label>
          <label className="feature-select"><span>CATEGORY</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option>All categories</option>{BOOKHUB_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="feature-select"><span>SORT</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option>Recommended</option><option>Top rated</option><option>Title A–Z</option></select></label>
        </div>
        <div className="feature-results-head"><strong>{results.length} results</strong><button className="text-btn" onClick={() => {setQuery("");setFormat("All formats");setCategory("All categories");setSort("Recommended");}}>Clear filters</button></div>
        <div className="feature-result-list">{results.map((item) => <article className="feature-result" key={item.id}><div className={"result-cover cover-" + item.accent}><span>{item.format}</span><strong>{item.title}</strong></div><div><span className="genre-label">{item.category}</span><h2>{item.title}</h2><p>{item.author}</p><p className="feature-muted">{item.description}</p><Link className="feature-inline-link" href={"/book/" + item.id}>View details ↗</Link></div></article>)}</div>
        {results.length === 0 && <div className="empty-state"><h3>No matching titles</h3><p>Try another search term or clear one of the filters.</p></div>}
      </section>
    </main>
  );
}
