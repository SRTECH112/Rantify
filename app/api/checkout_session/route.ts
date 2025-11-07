import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    if (process.env.PRICING_DISABLED === "1") {
      return NextResponse.json({ error: "Subscriptions are disabled" }, { status: 404 });
    }
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    const body = await req.json();
    const plan = (body?.plan as string) === "plus" ? "plus" : "basic";

    const stripeSecret = process.env.STRIPE_SECRET_KEY;
    const priceBasic = process.env.STRIPE_PRICE_BASIC; // monthly price ID for Basic
    const pricePlus = process.env.STRIPE_PRICE_PLUS;   // monthly price ID for Plus
    const publicUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

    if (!stripeSecret || !priceBasic || !pricePlus) {
      return NextResponse.json({ error: "Stripe is not configured" }, { status: 500 });
    }

    const stripe = new Stripe(stripeSecret);

    // Ensure we have a customer
    const user = await prisma.user.findUnique({ where: { email: session.user.email! }, select: { id: true, email: true, name: true, stripeCustomerId: true } as any });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    let customerId = (user as any).stripeCustomerId as string | undefined;
    if (!customerId) {
      const customer = await (stripe as any).customers.create({ email: session.user.email!, name: (user as any).name || undefined, metadata: { userId: user.id } });
      customerId = customer.id;
      await prisma.user.update({ where: { id: user.id }, data: { stripeCustomerId: customerId } as any });
    }

    const sessionCheckout = await (stripe as any).checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [
        { price: plan === "plus" ? pricePlus : priceBasic, quantity: 1 },
      ],
      allow_promotion_codes: true,
      success_url: `${publicUrl}/dashboard?subscribed=${plan}`,
      cancel_url: `${publicUrl}/pricing`,
      metadata: { userId: user.id, plan },
      subscription_data: {
        metadata: { userId: user.id, plan },
      },
    });

    return NextResponse.json({ id: sessionCheckout.id });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Checkout failed" }, { status: 500 });
  }
}
