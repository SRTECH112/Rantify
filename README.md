# Rantify

Paid emotional AI chat platform. Calm, modern Next.js (App Router) app with TailwindCSS, Framer Motion, NextAuth, and Stripe placeholders.

## Tech

- Next.js 14 (App Router)
- TailwindCSS v4
- Framer Motion
- NextAuth.js (Credentials demo)
- next-themes (dark/light)
- Stripe placeholders (checkout/portal)

## Quick start

1. Install deps
   ```bash
   npm i
   ```
2. Create `.env.local` in project root with at least:
   ```bash
   NEXTAUTH_SECRET=dev-secret-change-me
   NEXTAUTH_URL=http://localhost:3000
   # Stripe (optional for real integration)
   STRIPE_SECRET_KEY=
   STRIPE_PRICE_BASIC=
   STRIPE_PRICE_PLUS=
   STRIPE_WEBHOOK_SECRET=
   ```
3. Run dev server
   ```bash
   npm run dev
   ```
4. Visit http://localhost:3000

## Main pages

- `/` Landing with animated hero
- `/pricing` Plans and Subscribe buttons (mock checkout)
- `/auth/sign-in` Basic email/password sign in (Credentials)
- `/dashboard` Chat UI with typing indicator and mock `/api/chat`
- `/settings` Profile/subscription/security stubs

## Notes

- Auth is demo-only. Replace Credentials provider with OAuth (Google) or proper email/password + DB before production.
- Stripe routes are placeholders. Wire real Checkout Session and Billing Portal using official Stripe SDK and server-side secrets.
- Tailwind uses v4 utilities and design tokens; theme uses next-themes.

## Deploy

- Vercel recommended. Set env vars in Vercel project settings (NEXTAUTH_SECRET, NEXTAUTH_URL, Stripe keys).
