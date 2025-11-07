"use client";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";

function TypingDots() {
  return (
    <div className="inline-flex gap-1">
      <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:-0.3s]" />
      <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:-0.15s]" />
      <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce" />
    </div>
  );
}

export default function DashboardPage() {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    { role: "assistant", content: "Welcome to Rantify. I’m here, judgment-free. What’s on your mind?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  // Streaming render control
  const targetTextRef = useRef("");
  const renderedRef = useRef("");
  const renderTimerRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const [messagesLeft, setMessagesLeft] = useState<number | null>(null);
  const [limit, setLimit] = useState<number | null>(null);
  const [resetInMs, setResetInMs] = useState<number>(0);
  const [blocked, setBlocked] = useState(false);
  const prevLeftRef = useRef<number | null>(null);
  const { data: session } = useSession();
  const userId = (session?.user as any)?.id as string | undefined;
  const [isPlus, setIsPlus] = useState<boolean>(false);

  type ChatMsg = { role: "user" | "assistant"; content: string; time?: number };
  type Thread = { id: string; title: string; createdAt: number; updatedAt: number; messages: ChatMsg[] };
  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const refreshUsage = async () => {
    try {
      const r = await fetch("/api/usage", { cache: "no-store" });
      if (!r.ok) return;
      const u = await r.json();
      // Detect transition to out-of-tokens and post a friendly message once
      if (prevLeftRef.current !== null && prevLeftRef.current > 0 && u.messagesLeft <= 0) {
        setMessages((m) => [
          ...m,
          { role: "assistant", content: "You’ve run out of tokens for now. Your daily allowance resets soon." },
        ]);
      }
      prevLeftRef.current = u.messagesLeft;
      setMessagesLeft(u.messagesLeft);
      setLimit(u.limit);
      setResetInMs(u.resetInMs || 0);
      setBlocked(u.messagesLeft <= 0);
      setIsPlus((u?.limit ?? 0) >= 200);
    } catch {}
  };

  useEffect(() => {
    refreshUsage();
    const t = setInterval(() => setResetInMs((ms) => (ms > 1000 ? ms - 1000 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  // Threads persistence (Plus only)
  const storageKey = userId ? `rantify:threads:${userId}` : `rantify:threads`;

  const loadThreads = () => {
    if (!isPlus) return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed: Thread[] = JSON.parse(raw);
        parsed.sort((a, b) => b.updatedAt - a.updatedAt);
        setThreads(parsed);
        if (!activeId && parsed.length) setActiveId(parsed[0].id);
      }
    } catch {}
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    loadThreads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlus, userId]);

  const persist = (next: Thread[]) => {
    if (!isPlus) return;
    setSaving(true);
    setThreads(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
    finally {
      // small delay to show save indicator
      setTimeout(() => setSaving(false), 400);
    }
  };

  const newThread = () => {
    const id = crypto.randomUUID();
    const now = Date.now();
    const t: Thread = { id, title: "New Rant", createdAt: now, updatedAt: now, messages: [] };
    const next = [t, ...threads];
    persist(next);
    setActiveId(id);
    setMessages([{ role: "assistant", content: "What’s on your mind today?" }]);
  };

  const removeThread = (id: string) => {
    const next = threads.filter((t) => t.id !== id);
    persist(next);
    if (activeId === id) {
      const fallback = next[0];
      setActiveId(fallback ? fallback.id : null);
      setMessages(fallback ? fallback.messages : [{ role: "assistant", content: "What’s on your mind today?" }]);
    }
  };

  const renameThread = (id: string, title: string) => {
    const next = threads.map((t) => (t.id === id ? { ...t, title, updatedAt: Date.now() } : t));
    persist(next);
  };

  const loadThread = (id: string) => {
    const t = threads.find((x) => x.id === id);
    if (!t) return;
    setActiveId(id);
    setMessages(t.messages.length ? t.messages : [{ role: "assistant", content: "What’s on your mind today?" }]);
  };

  const send = async () => {
    if (!input.trim() || loading) return;
    const question = input.trim();
    setInput("");
    setMessages((m) => [...m, { role: "user", content: question, time: Date.now() }]);
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: question,
          history: isPlus ? messages.slice(-10).map((mm) => ({ role: mm.role, content: mm.content })) : [],
        }),
      });
      if (res.status === 429) {
        const data = await res.json().catch(() => ({}));
        setBlocked(true);
        setResetInMs(data?.resetInMs ?? 0);
        setMessages((m) => [...m, { role: "assistant", content: "You've hit your daily message limit. Your tokens reset soon." }]);
        return;
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const msg = err?.error || "Sorry, I had trouble responding. Please try again.";
        setMessages((m) => [...m, { role: "assistant", content: msg }]);
        return;
      }
      // Streamed text/plain response
      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      // Insert a placeholder assistant message that we update as chunks arrive
      setMessages((m) => [...m, { role: "assistant", content: "" }]);
      // Buffer incoming chunks and reveal gradually
      targetTextRef.current = "";
      renderedRef.current = "";
      doneRef.current = false;

      const startRenderer = () => {
        if (renderTimerRef.current) return;
        renderTimerRef.current = window.setInterval(() => {
          const target = targetTextRef.current;
          const rendered = renderedRef.current;
          if (rendered.length < target.length) {
            // Reveal one character per tick for a slower effect
            const nextChar = target.charAt(rendered.length);
            const next = rendered + nextChar;
            renderedRef.current = next;
            setMessages((m) => {
              const copy = [...m];
              const lastIdx = copy.length - 1;
              if (lastIdx >= 0 && copy[lastIdx].role === "assistant") {
                copy[lastIdx] = { role: "assistant", content: next };
              }
              return copy;
            });
          } else if (doneRef.current) {
            if (renderTimerRef.current) {
              window.clearInterval(renderTimerRef.current);
              renderTimerRef.current = null;
            }
          }
        }, 60); // ~60ms per character (slower)
      };
      startRenderer();

      const onChunk = (chunk: string) => {
        if (!chunk) return;
        targetTextRef.current += chunk;
      };
      if (reader) {
        // Read stream until done
        // eslint-disable-next-line no-constant-condition
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          onChunk(decoder.decode(value, { stream: true }));
        }
        doneRef.current = true;
      } else {
        // Fallback if body not readable (shouldn't happen with modern browsers)
        const text = await res.text();
        onChunk(text);
        doneRef.current = true;
      }
      refreshUsage();

      // Persist to thread (Plus only)
      if (isPlus) {
        const now = Date.now();
        let current = threads.find((t) => t.id === activeId);
        // Create thread automatically on first send if none selected
        if (!current) {
          const id = crypto.randomUUID();
          current = { id, title: "New Rant", createdAt: now, updatedAt: now, messages: [] };
          setActiveId(id);
          threads.unshift(current);
        }
        // Auto title from first user message
        if (current.title === "New Rant") {
          const firstUser = messages.find((m) => m.role === "user")?.content || question;
          const words = firstUser.trim().split(/\s+/).slice(0, 10).join(" ");
          current.title = words || "New Rant";
        }
        // Update messages from current UI state
        current.messages = messages;
        current.updatedAt = now;
        persist([...threads]);
      }
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", content: "Sorry, I had trouble responding. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-8 grid lg:grid-cols-[280px_1fr] gap-6 min-h-[70vh]">
      {/* Sidebar: Plus only */}
      {isPlus ? (
        <aside className="hidden lg:flex flex-col rounded-2xl p-4 border bg-white/60 dark:bg-white/5 backdrop-blur">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Your Rants</h3>
            <button onClick={newThread} className="text-xs rounded-md bg-purple-600 text-white px-2 py-1 hover:bg-purple-700">+ New Rant</button>
          </div>
          <div className="relative mb-2 text-xs text-zinc-500">
            {saving ? <span className="animate-pulse">Saving…</span> : <span>Saved</span>}
          </div>
          <div className="flex-1 overflow-auto space-y-1">
            {threads.map((t) => (
              <div key={t.id} className={`group flex items-center justify-between rounded-lg px-3 py-2 text-sm cursor-pointer hover:bg-black/5 dark:hover:bg-white/10 ${activeId === t.id ? "bg-black/5 dark:bg-white/10" : ""}`} onClick={() => loadThread(t.id)}>
                <div className="truncate pr-2">
                  <div className="truncate">{t.title || "Untitled"}</div>
                  <div className="text-[11px] text-zinc-500">{new Date(t.updatedAt).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100">
                  <button onClick={(e) => { e.stopPropagation(); const name = prompt("Rename thread", t.title) ?? t.title; if (name && name !== t.title) renameThread(t.id, name); }} title="Rename" className="text-xs px-2 py-1 border rounded-md">Rename</button>
                  <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete this thread?")) removeThread(t.id); }} title="Delete" className="text-xs px-2 py-1 border rounded-md">Delete</button>
                </div>
              </div>
            ))}
            {threads.length === 0 && (
              <div className="text-xs text-zinc-500">No rants yet. Create one to get started.</div>
            )}
          </div>
        </aside>
      ) : (
        <aside className="hidden lg:block rounded-2xl p-6 border bg-white/60 dark:bg-white/5 backdrop-blur">
          <h3 className="font-semibold">Quick Rant</h3>
          <p className="text-sm text-zinc-500 mt-2">History isn’t saved on the Basic plan.</p>
          <a href="/pricing" className="mt-4 inline-block text-sm text-purple-600 hover:underline">Upgrade to Plus →</a>
        </aside>
      )}
      <div className="rounded-2xl p-4 sm:p-6 border bg-white/60 dark:bg-white/5 backdrop-blur flex flex-col">
        <div className="mb-3 flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
          <div>
            {messagesLeft !== null && limit !== null ? (
              <span>You have {messagesLeft} rants left today{limit ? ` / ${limit}` : ""}.</span>
            ) : (
              <span>Loading usage…</span>
            )}
          </div>
          <div>
            {resetInMs > 0 && (
              <span>
                Resets in {String(Math.floor(resetInMs / 3600000)).padStart(2, "0")}:
                {String(Math.floor((resetInMs % 3600000) / 60000)).padStart(2, "0")}
              </span>
            )}
          </div>
        </div>
        {blocked && (
          <div className="mb-3 text-xs rounded-lg px-3 py-2 bg-amber-100 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200 border border-amber-300/50">
            You’ve run out of tokens. Please wait for the daily reset
            {resetInMs > 0 ? ` (in ${String(Math.floor(resetInMs / 3600000)).padStart(2, "0")}:${String(Math.floor((resetInMs % 3600000) / 60000)).padStart(2, "0")})` : ""}.
          </div>
        )}
        <div className="flex-1 overflow-auto space-y-4 pr-1">
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`max-w-[80%] rounded-2xl px-4 py-3 ${m.role === "user" ? "ml-auto bg-purple-600 text-white" : "bg-white/80 dark:bg-white/10"}`}
            >
              {m.content}
            </motion.div>
          ))}
          {loading && (
            <div className="max-w-[80%] rounded-2xl px-4 py-3 bg-white/80 dark:bg-white/10 inline-flex items-center gap-2">
              <TypingDots />
              <span className="sr-only">Assistant is typing</span>
            </div>
          )}
          <div ref={endRef} />
        </div>
        <div className="mt-4 flex items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Let it out…"
            disabled={blocked}
            className="flex-1 rounded-full px-4 py-3 bg-white/80 dark:bg-white/10 border outline-none disabled:opacity-60"
          />
          <button disabled={blocked} onClick={send} className="rounded-full bg-purple-600 text-white px-5 py-3 font-medium hover:bg-purple-700 disabled:opacity-60">Send</button>
        </div>
      </div>
    </section>
  );
}
