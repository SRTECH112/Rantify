import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id as string | undefined;
    if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const now = new Date();
    const windowStart = new Date(now.getTime() - 6 * 60 * 60 * 1000);

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, plan: true } as any });
    const forcePlus = process.env.FORCE_PLUS === "1";
    const limit = forcePlus ? 200 : user?.plan === "plus" ? 200 : 50;

    const usages = await prisma.messageUsage.findMany({
      where: { userId, createdAt: { gte: windowStart } },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    });
    const used = usages.length;

    let resetInMs = 0;
    if (used > 0) {
      const oldest = usages[0].createdAt;
      const elapsed = now.getTime() - oldest.getTime();
      resetInMs = Math.max(6 * 60 * 60 * 1000 - elapsed, 0);
    }

    const messagesLeft = Math.max(limit - used, 0);
    return NextResponse.json({ used, limit, messagesLeft, resetInMs });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Usage check failed" }, { status: 500 });
  }
}
