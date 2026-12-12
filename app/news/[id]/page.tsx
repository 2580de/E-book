import Link from "next/link";
import { notFound } from "next/navigation";
import { getEditorial } from "../../../lib/bookhub-data";

export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const article = getEditorial(id);
  if (!article) notFound();
  return (
    <main className="app-shell feature-page">
      <header className="topbar"><Link className="brand" href="/"><span className="brand-mark">b</span><span>bookhub<span className="brand-period">.</span></span></Link><nav className="desktop-nav"><Link className="nav-link" href="/">Discover</Link><Link className="nav-link" href="/news">News & articles</Link></nav></header>
      <article className="feature-content article-content">
        <span className="eyebrow"><i/> {article.kind.toUpperCase()} · {article.category.toUpperCase()}</span>
        <h1>{article.title}</h1><p className="detail-byline">{article.author} · {article.date}</p>
        <p className="article-lead">{article.summary}</p><div className="article-body"><p>{article.body}</p></div>
        {article.kind === "Sponsored" && <p className="feature-note"><strong>Sponsored content</strong><br/>This sample placement is labelled as paid content and is not presented as an independent editorial recommendation.</p>}
        <Link className="feature-back" href="/news">← Back to the journal</Link>
      </article>
    </main>
  );
}
