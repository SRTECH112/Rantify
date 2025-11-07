"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useSession, signIn } from "next-auth/react";

const plans = [
  {
    name: "Basic",
    price: "$5",
    period: "/month",
    features: [
      "Unlimited AI rants",
      "Default empathetic personality",
      "Shorter responses",
      "No chat history",
    ],
    cta: "Choose Basic",
    popular: false,
  },
  {
    name: "Plus",
    price: "$10",
    period: "/month",
    features: [
      "All Basic features",
      "Custom personality modes",
      "Longer responses + memory",
      "Chat history + summary",
      "Priority chat speed",
    ],
    cta: "Subscribe to Plus",
    popular: true,
  },
];

export default function PricingPage() {
  const { status, data } = useSession();
  const disabled = process.env.NEXT_PUBLIC_PRICING_DISABLED === "1";

  const subscribe = async (plan: "basic" | "plus") => {
    if (disabled) {
      alert("Subscriptions are currently disabled.");
      return;
    }
    if (status !== "authenticated") {
      await signIn(undefined, { callbackUrl: "/pricing" });
      return;
    }
    const store = process.env.NEXT_PUBLIC_LEMON_STORE as string | undefined; // e.g. yourstore.lemonsqueezy.com
    const basicVariant = process.env.NEXT_PUBLIC_LEMON_BASIC_VARIANT as string | undefined; // variant ID or slug
    const plusVariant = process.env.NEXT_PUBLIC_LEMON_PLUS_VARIANT as string | undefined; // variant ID or slug
    const variant = plan === "plus" ? plusVariant : basicVariant;
    if (!store || !variant) {
      alert("Lemon Squeezy is not configured. Missing NEXT_PUBLIC_LEMON_* envs.");
      return;
    }
    const email = data?.user?.email || undefined;
    const userId = (data?.user as any)?.id as string | undefined;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const successUrl = `${origin}/dashboard?subscribed=${plan}`;
    const cancelUrl = `${origin}/pricing`;
    // Lemon Squeezy buy link with prefilled fields
    // https://{store}/buy/{variant}?checkout[email]=...&checkout[success_url]=...&checkout[cancel_url]=...&checkout[custom][userId]=...&checkout[custom][plan]=...
    const base = `https://${store}/buy/${variant}`;
    const params = new URLSearchParams();
    if (email) params.set("checkout[email]", email);
    if (successUrl) params.set("checkout[success_url]", successUrl);
    if (cancelUrl) params.set("checkout[cancel_url]", cancelUrl);
    if (userId) params.set("checkout[custom][userId]", userId);
    params.set("checkout[custom][plan]", plan);
    const url = `${base}?${params.toString()}`;
    window.location.href = url;
  };
  return (
    <section className="py-16">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold tracking-tight">Choose Your Vibe.</h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400">Simple plans that grow with your feelings.</p>
        {disabled && (
          <p className="mt-2 text-sm text-zinc-500">Subscriptions are currently disabled.</p>
        )}
      </div>
      <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
        {plans.map((p, i) => (
          <motion.div
            key={p.name}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.05 }}
            className={`rounded-2xl p-6 border bg-white/60 dark:bg-white/5 backdrop-blur ${p.popular ? "ring-2 ring-purple-500" : ""}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold">{p.name}</h3>
              {p.popular && (
                <span className="text-xs px-2 py-1 rounded-full bg-purple-600 text-white">Most Popular</span>
              )}
            </div>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-4xl font-bold">{p.price}</span>
              <span className="text-zinc-500">{p.period}</span>
            </div>
            <ul className="mt-6 space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-purple-500" />
                  {f}
                </li>
              ))}
            </ul>
            <button
              onClick={() => subscribe(p.popular ? "plus" : "basic")}
              className="mt-8 inline-flex items-center justify-center w-full rounded-full bg-purple-600 text-white py-2.5 font-medium hover:bg-purple-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
              disabled={disabled}
            >
              {disabled ? "Subscriptions Disabled" : p.cta}
            </button>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
