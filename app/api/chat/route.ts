import { NextResponse } from "next/server";
import Groq from "groq-sdk";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_SYSTEM = `You are Rantify, an empathetic listener AI. Your tone is calm, validating, and concise. Encourage the user to share more, reflect back feelings, and never judge. Offer gentle guidance, not directives.`;

const PERSONAS: Record<string, string> = {
  calm: DEFAULT_SYSTEM,
  funny: `You are witty and light but still kind and validating. Keep jokes tasteful and supportive.`,
  savage: `You are blunt but caring. Be direct without being cruel. Prioritize truth with empathy.`,
  romantic: `You speak warmly and affectionately, focusing on comfort and emotional closeness.`,
  motivational: `You are encouraging and future-focused. Validate feelings, then inspire action with kindness.`,
};

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const message: string = body?.message ?? "";
    const history: Array<{ role: "user" | "assistant"; content: string }> = Array.isArray(body?.history)
      ? body.history
          .filter((m: any) => typeof m?.content === "string" && (m?.role === "user" || m?.role === "assistant"))
          .slice(-10)
      : [];
    const persona: string = (body?.persona ?? "calm").toLowerCase();

    if (!message.trim()) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id as string | undefined;
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const now = new Date();
    const windowStart = new Date(now.getTime() - 6 * 60 * 60 * 1000);
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, plan: true } as any });
    const forcePlus = process.env.FORCE_PLUS === "1";
    const limit = forcePlus ? 200 : (user?.plan === "plus" ? 200 : 50);
    const used = await prisma.messageUsage.count({ where: { userId, createdAt: { gte: windowStart } } });
    if (used >= limit) {
      const oldest = await prisma.messageUsage.findFirst({ where: { userId, createdAt: { gte: windowStart } }, orderBy: { createdAt: "asc" } });
      const elapsed = oldest ? now.getTime() - oldest.createdAt.getTime() : 0;
      const resetInMs = Math.max(6 * 60 * 60 * 1000 - elapsed, 0);
      return NextResponse.json({ error: "Daily message limit reached", used, limit, resetInMs }, { status: 429 });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GROQ_API_KEY not set" }, { status: 500 });
    }

    const client = new Groq({ apiKey });
    const system = PERSONAS[persona] ?? DEFAULT_SYSTEM;

    // Record usage now (per message)
    await prisma.messageUsage.create({ data: { userId } });

    const stream = await client.chat.completions.create({
      model: "llama-3.1-8b-instant",
      stream: true,
      messages: [
        { role: "system", content: system },
        ...history.map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: message },
      ],
      temperature: 0.7,
      max_tokens: 600,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const delta = chunk?.choices?.[0]?.delta?.content ?? "";
            if (delta) controller.enqueue(encoder.encode(delta));
          }
        } catch (err) {
          const msg = (err as any)?.message ?? "Stream error";
          controller.enqueue(encoder.encode(`\n`));
          controller.enqueue(encoder.encode(`[error] ${msg}`));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (e: any) {
    const msg = typeof e?.message === "string" ? e.message : "Chat failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
