import { NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";

// We must read the raw body for webhook signature verification
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (process.env.PRICING_DISABLED === "1") {
    return NextResponse.json({ error: "Subscriptions are disabled" }, { status: 404 });
  }
  const sig = (req.headers as any).get("stripe-signature") as string | null;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  if (!sig || !webhookSecret || !stripeSecret) {
    return NextResponse.json({ error: "Stripe webhook not configured" }, { status: 400 });
  }

  const stripe = new Stripe(stripeSecret);

  let event: Stripe.Event;
  try {
    const payload = await req.text();
    event = stripe.webhooks.constructEvent(payload, sig, webhookSecret);
  } catch (err: any) {
    return NextResponse.json({ error: `Webhook signature verification failed: ${err.message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const plan = session.metadata?.plan as "basic" | "plus" | undefined;
        const customerId = String(session.customer);
        const subscriptionId = String(session.subscription);
        if (userId) {
          await prisma.user.update({
            where: { id: userId },
            data: {
              plan: plan || "basic",
              subscriptionStatus: "active",
              stripeCustomerId: customerId,
              stripeSubscriptionId: subscriptionId,
            } as any,
          });
        }
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.created": {
        const sub = event.data.object as Stripe.Subscription;
        const userId = (sub.metadata as any)?.userId;
        if (userId) {
          await prisma.user.update({
            where: { id: userId },
            data: {
              plan: (sub.metadata as any)?.plan || undefined,
              subscriptionStatus: sub.status,
              stripeCustomerId: String(sub.customer),
              stripeSubscriptionId: sub.id,
            } as any,
          });
        }
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const userId = (sub.metadata as any)?.userId;
        if (userId) {
          await prisma.user.update({
            where: { id: userId },
            data: {
              subscriptionStatus: "canceled",
            },
          });
        }
        break;
      }
      default:
        // ignore others
        break;
    }
    return NextResponse.json({ received: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Webhook handling failed" }, { status: 500 });
  }
}
