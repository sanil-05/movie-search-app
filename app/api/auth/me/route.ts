import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const userId = (await cookies()).get("userId")?.value;
  if (!userId) return NextResponse.json({ email: null });

  const user = await prisma.user.findUnique({ where: { id: userId } });
  return NextResponse.json({ email: user?.email ?? null });
}
