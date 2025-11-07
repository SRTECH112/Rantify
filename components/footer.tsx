export default function Footer() {
  return (
    <footer className="mt-20 border-t border-white/20 dark:border-white/10">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-zinc-600 dark:text-zinc-400 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p>© 2025 Rantify — Built for the unheard.</p>
        <nav className="flex items-center gap-6">
          <a href="/terms" className="hover:text-purple-600">Terms</a>
          <a href="/privacy" className="hover:text-purple-600">Privacy</a>
          <a href="/contact" className="hover:text-purple-600">Contact</a>
        </nav>
      </div>
    </footer>
  );
}
