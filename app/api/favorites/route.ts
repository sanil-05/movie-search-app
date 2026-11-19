import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";


async function getUserId() {
  const cookieStore = await cookies();
  return cookieStore.get("userId")?.value;
}

export async function GET() {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  const favorites = await prisma.favorite.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(favorites);
}

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  const { movieId, title, posterPath } = await request.json();

  const favorite = await prisma.favorite.upsert({
    where: { userId_movieId: { userId, movieId } },
    update: {},
    create: { userId, movieId, title, posterPath },
  });

  return NextResponse.json(favorite);
}
