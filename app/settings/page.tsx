"use client";
import { useState } from "react";

export default function SettingsPage() {
  const [username, setUsername] = useState("");
  const pricingDisabled = process.env.NEXT_PUBLIC_PRICING_DISABLED === "1";
  return (
    <section className="py-12 max-w-3xl">
      <h1 className="text-3xl font-bold">Settings</h1>
      <div className="mt-8 grid gap-6">
        <div className="rounded-2xl p-6 border bg-white/60 dark:bg-white/5 backdrop-blur">
          <h2 className="font-semibold">Profile</h2>
          <div className="mt-4 flex gap-3">
            <input className="flex-1 rounded-lg px-3 py-2 bg-white/80 dark:bg-white/10 border" placeholder="Username" value={username} onChange={(e)=>setUsername(e.target.value)} />
            <button className="rounded-lg bg-purple-600 text-white px-4">Save</button>
          </div>
        </div>
        <div className="rounded-2xl p-6 border bg-white/60 dark:bg-white/5 backdrop-blur">
          <h2 className="font-semibold">Subscription</h2>
          {pricingDisabled ? (
            <p className="text-sm text-zinc-500 mt-2">Subscriptions are currently disabled.</p>
          ) : (
            <>
              <p className="text-sm text-zinc-500 mt-2">Plan: Basic</p>
              <div className="mt-4 flex gap-3">
                <a href="/pricing" className="rounded-lg border px-3 py-2">Upgrade</a>
                <a href="/api/stripe/portal" className="rounded-lg border px-3 py-2">Manage</a>
              </div>
            </>
          )}
        </div>
        <div className="rounded-2xl p-6 border bg-white/60 dark:bg-white/5 backdrop-blur">
          <h2 className="font-semibold">Security</h2>
          <button className="mt-4 rounded-lg border px-3 py-2">Change Password</button>
          <button className="mt-2 rounded-lg border px-3 py-2">Delete Account</button>
        </div>
      </div>
    </section>
  );
}

