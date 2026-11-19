import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query");
  const genre = request.nextUrl.searchParams.get("genre");

  let url: string;
  if (genre) {
    // Browse by genre: TMDB "discover" endpoint, most popular first.
    if (!/^\d+$/.test(genre)) {
      return NextResponse.json({ error: "Invalid genre" }, { status: 400 });
    }
    url = `https://api.themoviedb.org/3/discover/movie?api_key=${process.env.TMDB_API_KEY}&with_genres=${genre}&sort_by=popularity.desc`;
  } else if (query) {
    url = `https://api.themoviedb.org/3/search/movie?api_key=${process.env.TMDB_API_KEY}&query=${encodeURIComponent(query)}`;
  } else {
    return NextResponse.json({ error: "Query or genre is required" }, { status: 400 });
  }

  const res = await fetch(url);

  if (!res.ok) {
    return NextResponse.json({ error: "TMDB request failed" }, { status: res.status });
  }

  const data = await res.json();
  return NextResponse.json(data.results);
}
