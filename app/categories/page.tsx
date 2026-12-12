"use client";

import Link from "next/link";
import { useState } from "react";
import { BOOKHUB_CATEGORIES } from "../../lib/bookhub-data";

export default function CategoriesPage() {
  const [selected, setSelected] = useState<string[]>([]);
  function toggle(category: string) {
    setSelected((current) => current.includes(category) ? current.filter((item) => item !== category) : [...current, category]);
  }
  return (
    <main className="app-shell feature-page">
      <header className="topbar"><Link className="brand" href="/"><span className="brand-mark">b</span><span>bookhub<span className="brand-period">.</span></span></Link><nav className="desktop-nav"><Link className="nav-link" href="/">Discover</Link><Link className="nav-link" href="/search">Search</Link><Link className="nav-link" href="/news">News & articles</Link></nav></header>
      <section className="feature-content">
        <span className="eyebrow"><i/> EXPLORE BY INTEREST</span><h1>Choose a direction.</h1><p className="feature-muted">Select topics to explore. Your choices filter the catalogue here; account-level preference saving remains available through the sign-in and onboarding flow.</p>
        <div className="category-tile-grid">{BOOKHUB_CATEGORIES.map((category) => <button type="button" key={category} className={"category-tile " + (selected.includes(category) ? "selected" : "")} aria-pressed={selected.includes(category)} onClick={() => toggle(category)}><span>{selected.includes(category) ? "✓" : "＋"}</span><strong>{category}</strong><small>Explore titles and formats</small></button>)}</div>
        <div className="detail-actions"><Link className="primary-btn" href={selected.length ? "/search?category=" + encodeURIComponent(selected[0]) : "/search"}>Explore {selected.length ? selected[0] : "all categories"} ↗</Link><Link className="secondary-btn" href="/">Account preferences</Link></div>
      </section>
    </main>
  );
}
