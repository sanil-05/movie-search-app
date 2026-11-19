"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./page.module.css";

interface Movie {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
  vote_average: number;
}

// TMDB genre IDs (stable, so no extra API call is needed).
const GENRES = [
  { id: 28, label: "Action", emoji: "💥" },
  { id: 12, label: "Adventure", emoji: "🧭" },
  { id: 16, label: "Animation", emoji: "🎨" },
  { id: 35, label: "Comedy", emoji: "😂" },
  { id: 80, label: "Crime", emoji: "🕵️" },
  { id: 18, label: "Drama", emoji: "🎭" },
  { id: 10751, label: "Family", emoji: "👨‍👩‍👧" },
  { id: 14, label: "Fantasy", emoji: "🧙" },
  { id: 27, label: "Horror", emoji: "👻" },
  { id: 10749, label: "Romance", emoji: "💕" },
  { id: 878, label: "Sci-Fi", emoji: "🚀" },
  { id: 53, label: "Thriller", emoji: "🔪" },
];

const PLACEHOLDER_PHRASES = [
  "Search for movies...",
  "Search by genre...",
  "Search for animations...",
  "Search for thrillers...",
  "Search for comedies...",
  "Search for sci-fi...",
];

// Typewriter effect: types a phrase, pauses, deletes it, moves to the next.
function useTypewriter(phrases: string[], active: boolean) {
  const [text, setText] = useState("");

  useEffect(() => {
    if (!active) return;
    let phrase = 0;
    let chars = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    function tick() {
      const current = phrases[phrase];
      if (!deleting) {
        chars++;
        setText(current.slice(0, chars));
        if (chars === current.length) {
          deleting = true;
          timer = setTimeout(tick, 1400);
          return;
        }
        timer = setTimeout(tick, 70);
      } else {
        chars--;
        setText(current.slice(0, chars));
        if (chars === 0) {
          deleting = false;
          phrase = (phrase + 1) % phrases.length;
          timer = setTimeout(tick, 350);
          return;
        }
        timer = setTimeout(tick, 35);
      }
    }

    timer = setTimeout(tick, 400);
    return () => clearTimeout(timer);
  }, [phrases, active]);

  return text;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [favIds, setFavIds] = useState<Set<number>>(new Set());
  const [activeGenre, setActiveGenre] = useState<number | null>(null);
  const placeholder = useTypewriter(PLACEHOLDER_PHRASES, query === "");


  async function runSearch(params: string) {
    setLoading(true);
    setSearched(true);
    setError("");

    try {
      const res = await fetch(`/api/search?${params}`);
      if (!res.ok) throw new Error("Search failed");
      const data = await res.json();
      setMovies(data);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setActiveGenre(null);
    runSearch(`query=${encodeURIComponent(query)}`);
  }

  function handleGenre(id: number) {
    setQuery("");
    setActiveGenre(id);
    runSearch(`genre=${id}`);
  }

  async function loadFavorites() {
  const res = await fetch("/api/favorites");
  if (res.ok) {
    const favs: { movieId: number }[] = await res.json();
    setFavIds(new Set(favs.map((f) => f.movieId)));
  } else {
    setFavIds(new Set());
  }
}

useEffect(() => {
  fetch("/api/auth/me")
    .then((r) => r.json())
    .then((d) => {
      setEmail(d.email);
      if (d.email) loadFavorites();
    });
}, []);


async function handleLogin(e: React.FormEvent) {
  e.preventDefault();
  setLoggingIn(true);
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: emailInput }),
  });
  setLoggingIn(false);
  if (res.ok) {
    const d = await res.json();
    setEmail(d.email);
    setEmailInput("");
    setError("");
    loadFavorites();
  } else {
    setError("Enter a valid email");
  }
}

async function handleLogout() {
  setEmail(null);
  setFavIds(new Set());
  setMovies([]);
  setQuery("");
  setSearched(false);
  setActiveGenre(null);
  setError("");
  await fetch("/api/auth/logout", { method: "POST" });
}

async function toggleFavorite(movie: Movie) {
  if (!email) {
    setError("Log in to save favorites");
    return;
  }
  const isFav = favIds.has(movie.id);

  // Update the heart immediately; undo it if the server fails.
  const setFav = (on: boolean) =>
    setFavIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(movie.id);
      else next.delete(movie.id);
      return next;
    });
  setFav(!isFav);

  try {
    const res = isFav
      ? await fetch(`/api/favorites/${movie.id}`, { method: "DELETE" })
      : await fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            movieId: movie.id,
            title: movie.title,
            posterPath: movie.poster_path,
          }),
        });
    if (!res.ok) throw new Error("request failed");
  } catch {
    setFav(isFav);
    setError("Couldn't update favorite. Please try again.");
  }
}



  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.brand}>
            🎬 <span>CineFind</span>
          </div>

          <div className={styles.userArea}>
            {email ? (
              <>
                <span className={styles.chip}>{email}</span>
                <Link href="/favorites" className={styles.link}>
                  ❤️ My Favorites
                </Link>
                <button onClick={handleLogout} className={styles.btnGhost}>
                  Logout
                </button>
              </>
            ) : (
              <form onSubmit={handleLogin} className={styles.loginForm}>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className={styles.input}
                />
                <button type="submit" disabled={loggingIn} className={styles.btn}>
                  {loggingIn ? "Logging in..." : "Login"}
                </button>
              </form>
            )}
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.hero}>
          <h1>Find your next favorite movie</h1>
          <p>Search millions of titles and save the ones you love.</p>
          <form onSubmit={handleSearch} className={styles.searchForm}>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder || "Search..."}
              className={styles.input}
            />
            <button type="submit" className={styles.btn}>
              Search
            </button>
          </form>
          <div className={styles.genres}>
            {GENRES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => handleGenre(g.id)}
                className={`${styles.genreChip} ${activeGenre === g.id ? styles.genreActive : ""}`}
              >
                {g.emoji} {g.label}
              </button>
            ))}
          </div>
          {error && <div className={styles.error}>{error}</div>}
        </section>

        {loading && (
          <div className={styles.grid}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={styles.skeleton} />
            ))}
          </div>
        )}

        {!loading && searched && movies.length === 0 && !error && (
          <div className={styles.empty}>
            <span className={styles.big}>🔍</span>
            No movies found. Try a different title.
          </div>
        )}

        {!loading && movies.length > 0 && (
          <>
            <h2 className={styles.sectionTitle}>
              {activeGenre
                ? `Popular in ${GENRES.find((g) => g.id === activeGenre)?.label}`
                : "Results"}
            </h2>
            <div className={styles.grid}>
              {movies.map((movie, i) => (
                <article
                  key={movie.id}
                  className={styles.card}
                  style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}
                >
                  <div className={styles.posterWrap}>
                    {movie.poster_path ? (
                      <Image
                        src={`https://image.tmdb.org/t/p/w342${movie.poster_path}`}
                        alt={movie.title}
                        fill
                        sizes="(max-width: 520px) 50vw, 200px"
                        className={styles.poster}
                      />
                    ) : (
                      <div className={styles.noPoster}>🎞️</div>
                    )}
                    <button
                      onClick={() => toggleFavorite(movie)}
                      className={`${styles.heart} ${favIds.has(movie.id) ? styles.heartOn : ""}`}
                      aria-label={favIds.has(movie.id) ? "Remove from favorites" : "Add to favorites"}
                      aria-pressed={favIds.has(movie.id)}
                    >
                      {favIds.has(movie.id) ? "❤️" : "🤍"}
                    </button>
                    {movie.vote_average > 0 && (
                      <span className={styles.rating}>⭐ {movie.vote_average.toFixed(1)}</span>
                    )}
                  </div>
                  <div className={styles.info}>
                    <p className={styles.title}>{movie.title}</p>
                    <p className={styles.year}>{movie.release_date?.slice(0, 4) || "—"}</p>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
