"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await signIn("credentials", { email, password, callbackUrl: "/dashboard" });
    setLoading(false);
  };

  return (
    <section className="py-16">
      <div className="max-w-md mx-auto rounded-2xl p-6 border bg-white/60 dark:bg-white/5 backdrop-blur">
        <h1 className="text-2xl font-bold text-center">Welcome back</h1>
        <button
          onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
          className="mt-6 w-full rounded-full border bg-white/80 dark:bg-white/10 py-2 font-medium hover:bg-white"
        >
          Continue with Google
        </button>
        <div className="my-4 text-center text-xs text-zinc-500">or</div>
        <form onSubmit={submit} className="grid gap-3">
          <input value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="Email" className="rounded-lg px-3 py-2 bg-white/80 dark:bg-white/10 border" />
          <input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="Password" className="rounded-lg px-3 py-2 bg-white/80 dark:bg-white/10 border" />
          <button disabled={loading} className="mt-2 rounded-full bg-purple-600 text-white py-2 font-medium hover:bg-purple-700">{loading?"Signing in…":"Sign In"}</button>
        </form>
        <p className="mt-4 text-center text-sm text-zinc-500">No account? <Link href="/auth/sign-up" className="text-purple-600">Sign up</Link></p>
      </div>
    </section>
  );
}
