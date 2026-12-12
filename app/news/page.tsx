import Link from "next/link";
import { EDITORIALS } from "../../lib/bookhub-data";

export default function NewsPage() {
  return (
    <main className="app-shell feature-page">
      <header className="topbar"><Link className="brand" href="/"><span className="brand-mark">b</span><span>bookhub<span className="brand-period">.</span></span></Link><nav className="desktop-nav"><Link className="nav-link" href="/">Discover</Link><Link className="nav-link" href="/search">Search</Link><Link className="nav-link" href="/categories">Categories</Link><Link className="nav-link" href="/library">My library</Link></nav></header>
      <section className="feature-content">
        <span className="eyebrow"><i/> THE BOOKHUB JOURNAL</span><h1>Stories around stories.</h1><p className="feature-muted">News, interviews, reading ideas, and clearly labelled partner content.</p>
        <div className="editorial-grid">{EDITORIALS.map((article) => <article className="editorial-card" key={article.id}><span className="editorial-kind">{article.kind === "Sponsored" ? "SPONSORED" : article.kind.toUpperCase()}</span><span className="genre-label">{article.category}</span><h2>{article.title}</h2><p>{article.summary}</p><div className="editorial-meta"><span>{article.author}</span><span>{article.date}</span></div><Link className="feature-inline-link" href={"/news/" + article.id}>Read article ↗</Link></article>)}</div>
        <p className="feature-note"><strong>Editorial transparency</strong><br/>Paid placements are labelled separately from editorial content. Live news feeds and publisher links can be connected when trusted sources and article records are configured.</p>
      </section>
    </main>
  );
}
