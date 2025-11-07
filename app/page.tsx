"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useSession } from "next-auth/react";

export default function Home() {
  const { status } = useSession();
  const startHref = status === "authenticated" ? "/dashboard" : "/auth/sign-up";
  return (
    <section className="relative min-h-[80vh] flex items-center">
      <div className="absolute inset-0 -z-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-200/40 via-transparent to-transparent dark:from-purple-900/20" />
      </div>
      <div className="w-full py-24 sm:py-28">
        <div className="mx-auto max-w-3xl text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-4xl sm:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-purple-700 to-purple-400"
          >
            Say What You Can’t Say Anywhere Else.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mt-6 text-lg leading-8 text-zinc-700 dark:text-zinc-300"
          >
            An AI that listens without judgment. Vent freely. Be heard.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              href={startHref}
              className="rounded-full bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 text-base font-medium shadow-lg shadow-purple-600/20"
            >
              Start Ranting
            </Link>
            <Link
              href="/pricing"
              className="rounded-full bg-white/70 dark:bg-white/10 border border-white/40 hover:bg-white/90 dark:hover:bg-white/20 px-6 py-3 text-base"
            >
              View Plans
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
