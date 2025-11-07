"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { MoonIcon, SunIcon } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";

export default function Navbar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { data: session, status } = useSession();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const links = [
    { href: "/", label: "Home" },
    { href: "/pricing", label: "Pricing" },
    { href: "/dashboard", label: "Dashboard" },
  ];

  const toggleTheme = () => {
    if (typeof document === "undefined") return;
    const isDark = document.documentElement.classList.contains("dark") || resolvedTheme === "dark";
    const next = isDark ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-white/60 dark:bg-black/40 border-b border-white/20 dark:border-white/10">
      <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
        <Link href="/" className="font-semibold text-lg tracking-tight">
          Rantify
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`hover:text-purple-600 transition-colors ${pathname === l.href ? "text-purple-700 dark:text-purple-300" : "text-zinc-700 dark:text-zinc-300"}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <button
            aria-label="Toggle theme"
            disabled={!mounted}
            onClick={toggleTheme}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/70 dark:bg-white/10 border border-white/30 hover:bg-white/90 dark:hover:bg-white/20 transition disabled:opacity-60"
          >
            {/* Render icons only after mount to avoid hydration mismatch */}
            {mounted && <SunIcon className="h-4 w-4 dark:hidden" />}
            {mounted && <MoonIcon className="h-4 w-4 hidden dark:block" />}
          </button>
          {status === "authenticated" ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-zinc-700 dark:text-zinc-300 hidden sm:inline">
                Hi, {session?.user?.name ?? session?.user?.email}
              </span>
              <Link href="/dashboard" className="hidden sm:inline text-sm underline underline-offset-4">Dashboard</Link>
              <Link href="/settings" className="hidden sm:inline text-sm underline underline-offset-4">Settings</Link>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="rounded-full bg-purple-600 text-white px-4 py-2 text-sm font-medium hover:bg-purple-700 transition shadow-sm"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              href="/auth/sign-in"
              className="rounded-full bg-purple-600 text-white px-4 py-2 text-sm font-medium hover:bg-purple-700 transition shadow-sm"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
