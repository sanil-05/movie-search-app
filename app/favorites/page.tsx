"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "../page.module.css";

interface Favorite {
  id: string;
  movieId: number;
  title: string;
  posterPath: string | null;
}

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [status, setStatus] = useState<"loading" | "ok" | "loggedOut">("loading");

  useEffect(() => {
    fetch("/api/favorites").then(async (res) => {
      if (res.status === 401) {
        setStatus("loggedOut");
        return;
      }
      setFavorites(await res.json());
      setStatus("ok");
    });
  }, []);

  async function remove(movieId: number) {
    const previous = favorites;
    setFavorites((prev) => prev.filter((f) => f.movieId !== movieId));
    const res = await fetch(`/api/favorites/${movieId}`, { method: "DELETE" });
    if (!res.ok) setFavorites(previous);
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.brand}>
            🎬 <span>CineFind</span>
          </Link>
          <Link href="/" className={styles.link}>
            ← Back to search
          </Link>
        </div>
      </header>

      <main className={styles.main}>
        <h1 className={styles.pageTitle}>❤️ My Favorites</h1>
        {status === "ok" && (
          <p className={styles.back}>
            {favorites.length} saved {favorites.length === 1 ? "movie" : "movies"}
          </p>
        )}

        {status === "loading" && (
          <div className={styles.grid} style={{ marginTop: "1.5rem" }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={styles.skeleton} />
            ))}
          </div>
        )}

        {status === "loggedOut" && (
          <div className={styles.empty}>
            <span className={styles.big}>🔒</span>
            Please log in on the home page to see your favorites.
          </div>
        )}

        {status === "ok" && favorites.length === 0 && (
          <div className={styles.empty}>
            <span className={styles.big}>🍿</span>
            No favorites yet. Search for a movie and tap the heart!
          </div>
        )}

        <div className={styles.grid} style={{ marginTop: "1.5rem" }}>
          {favorites.map((f, i) => (
            <article
              key={f.id}
              className={styles.card}
              style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}
            >
              <div className={styles.posterWrap}>
                {f.posterPath ? (
                  <Image
                    src={`https://image.tmdb.org/t/p/w342${f.posterPath}`}
                    alt={f.title}
                    fill
                    sizes="(max-width: 520px) 50vw, 200px"
                    className={styles.poster}
                  />
                ) : (
                  <div className={styles.noPoster}>🎞️</div>
                )}
              </div>
              <div className={styles.info}>
                <p className={styles.title}>{f.title}</p>
                <button onClick={() => remove(f.movieId)} className={styles.removeBtn}>
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
