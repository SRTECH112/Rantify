import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (process.env.PRICING_DISABLED === "1") {
    return NextResponse.json({ error: "Subscriptions are disabled" }, { status: 404 });
  }
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.redirect(new URL("/auth/sign-in", process.env.NEXTAUTH_URL || "http://localhost:3000"));
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "");
  const user = await prisma.user.findUnique({ where: { email: session.user.email }, select: { id: true, email: true, name: true, stripeCustomerId: true } as any });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  let customerId = (user as any).stripeCustomerId || undefined;
  if (!customerId) {
    const customer = await (stripe as any).customers.create({ email: session.user.email!, name: (user as any).name || undefined, metadata: { userId: user.id } });
    customerId = customer.id;
    await prisma.user.update({ where: { id: user.id }, data: { stripeCustomerId: customerId } as any });
  }

  const portal = await (stripe as any).billingPortal.sessions.create({
    customer: customerId,
    return_url: (process.env.NEXTAUTH_URL || "http://localhost:3000") + "/settings",
  });
  return NextResponse.redirect(portal.url);
}
