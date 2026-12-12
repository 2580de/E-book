"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { getBook } from "../../../lib/bookhub-data";

export default function MediaPlayerPage() {
  const params = useParams<{ id: string }>();
  const book = getBook(params.id);
  if (!book || (book.format !== "Audiobook" && book.format !== "Video book")) {
    return <main className="app-shell feature-page"><header className="topbar"><Link className="brand" href="/"><span className="brand-mark">b</span><span>bookhub<span className="brand-period">.</span></span></Link></header><section className="feature-content"><h1>Player unavailable</h1><p className="feature-muted">This title does not have a playable audio or video format.</p><Link className="primary-btn" href="/">Return to discovery ↗</Link></section></main>;
  }

  const isAudio = book.format === "Audiobook";
  const mediaUrl = isAudio ? book.audioUrl : book.videoUrl;
  return (
    <main className="app-shell feature-page">
      <header className="topbar"><Link className="brand" href="/"><span className="brand-mark">b</span><span>bookhub<span className="brand-period">.</span></span></Link><nav className="desktop-nav"><Link className="nav-link" href="/">Discover</Link><Link className="nav-link" href="/library">My library</Link></nav></header>
      <section className="feature-content player-content">
        <span className="eyebrow"><i/> {isAudio ? "AUDIOBOOK PLAYER" : "VIDEO BOOK PLAYER"}</span>
        <h1>{book.title}</h1><p className="detail-byline">{book.author} · {book.category}</p>
        <div className="media-stage">
          {mediaUrl ? (isAudio ? <audio controls preload="metadata" src={mediaUrl}>Your browser does not support audio playback.</audio> : <video controls playsInline preload="metadata" src={mediaUrl}>Your browser does not support video playback.</video>) : <div className="media-placeholder"><span>{isAudio ? "♫" : "▷"}</span><strong>{isAudio ? "Audio edition not connected" : "Video edition not connected"}</strong><p>Connect a licensed media provider or a verified content URL to enable playback. The sample catalogue intentionally contains no copyrighted media files.</p></div>}
        </div>
        <div className="detail-actions"><Link className="secondary-btn" href={"/book/" + book.id}>Title details</Link><Link className="secondary-btn" href="/library">My library</Link><Link className="feature-back" href="/">← Discovery</Link></div>
      </section>
    </main>
  );
}
