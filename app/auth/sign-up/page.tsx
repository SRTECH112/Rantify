"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";

export default function SignUpPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Registration failed");
      } else {
        await signIn("credentials", { email, password, callbackUrl: "/dashboard" });
      }
    } catch (e) {
      setError("Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-16">
      <div className="max-w-md mx-auto rounded-2xl p-6 border bg-white/60 dark:bg-white/5 backdrop-blur">
        <h1 className="text-2xl font-bold text-center">Create your account</h1>
        <form onSubmit={submit} className="mt-6 grid gap-3">
          <input value={name} onChange={(e)=>setName(e.target.value)} placeholder="Name (optional)" className="rounded-lg px-3 py-2 bg-white/80 dark:bg-white/10 border" />
          <input value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="Email" className="rounded-lg px-3 py-2 bg-white/80 dark:bg-white/10 border" />
          <input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="Password" className="rounded-lg px-3 py-2 bg-white/80 dark:bg-white/10 border" />
          {error && <div className="text-sm text-red-600">{error}</div>}
          <button disabled={loading} className="mt-2 rounded-full bg-purple-600 text-white py-2 font-medium hover:bg-purple-700">{loading?"Creating…":"Create account"}</button>
        </form>
      </div>
    </section>
  );
}
