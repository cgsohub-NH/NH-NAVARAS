# NAVARAS — Student Innovation, Growth, Career & Earning Platform

NAVARAS is a full-stack student innovation platform built with **React 19 + Vite 8 + TypeScript + Tailwind CSS v4** on the frontend, an **Express + Node.js (`server.ts`)** backend, **PostgreSQL (Cloud SQL + Drizzle ORM)** for relational platform data, and **Firebase Authentication / Firestore** for user auth and community records. It is also packaged as an installable **Progressive Web App (PWA)** for Android, iOS, and Desktop.

## Architecture Summary

| Layer | Technology | Notes |
| --- | --- | --- |
| Frontend | React 19, Vite 8, TypeScript, Tailwind CSS v4, Framer Motion | Outputs static assets to `dist/` |
| PWA | `vite-plugin-pwa` (Workbox) | Generates `dist/sw.js` & `dist/manifest.webmanifest` |
| Backend API | Express 4 + TypeScript (`server.ts`, executed via `tsx`) | Serves `/api/*`, auth guards, and SPA static files in production |
| Database | PostgreSQL (Drizzle ORM) + Firebase Firestore | 60+ relational tables + Firestore security rules |
| Auth | Firebase Authentication | Client tokens verified server-side |

> **Important Hosting Note:** Because NAVARAS includes an Express backend (`server.ts`) and PostgreSQL connection, **Cloudflare Pages alone can only host the static `dist/` frontend**. It cannot execute `server.ts` or connect directly to PostgreSQL. See both deployment options below.

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your real values (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
3. Run the full-stack development server (port `3000`):
   ```bash
   npm run dev
   ```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Express + Vite dev middleware on port `3000` |
| `npm run build` | Build production frontend & PWA bundle into `dist/` |
| `npm start` | Start production Express server (`tsx server.ts`) serving `/api/*` and `dist/` |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |

---

## Production Deployment Options

### Option 1 (Recommended — Full-Stack Single Host, e.g., AI Studio Publish / Cloud Run / Render)
Best for running both the React frontend and Express/PostgreSQL `/api/*` backend together on one HTTPS URL:
- **Build command:** `npm run build`
- **Start command:** `npm start`
- **Port:** `3000` (or `process.env.PORT`)
- **Required environment variables:** `NODE_ENV=production`, `APP_URL`, `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, and optional `GEMINI_API_KEY`
- HTTPS/SSL is provided automatically by the host.

### Option 2 (Cloudflare Pages Free Tier for Frontend + Separate Node Backend)
Use this only if you deploy the Express backend (`server.ts`) to a persistent Node host (e.g., Render, Railway, Fly.io, Cloud Run) and host the static frontend on Cloudflare Pages:
- Connect your GitHub repository to **Cloudflare Pages** (Free Plan).
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Config files already included:** `wrangler.toml`, `public/_redirects` (SPA routing), `public/_headers` (security headers + `application/manifest+json` + `no-cache` for `sw.js` and `manifest.webmanifest`).
- Set environment variables in Cloudflare Pages (`VITE_API_BASE_URL` pointing to your backend origin, plus optional `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).

---

## PWA Installation Guide

NAVARAS uses `vite-plugin-pwa` with:
- Unified Web App Manifest (`/manifest.webmanifest` and mirrored `/manifest.json`) with `name: "NAVARAS"`, `short_name: "NAVARAS"`, `display: "standalone"`, `start_url: "/"`, `scope: "/"`.
- Icons: `192×192`, `512×512`, `512×512` maskable, and `180×180` PNG `apple-touch-icon`.
- Branded offline fallback page: `/offline.html`.
- Service worker security rules: `/api/*`, `/__/*`, `/uploads/*`, Firebase Auth/Firestore/Storage, and Supabase endpoints are strictly **`NetworkOnly`** so private student, auth, wallet, and payment data are never cached.
- Automatic update detection (`skipWaiting`, `clientsClaim`, `cleanupOutdatedCaches`, and non-blocking "App update ready" banner).

### Installing on Each Device
- **Android (Chrome):** Open the live HTTPS site (not inside an embedded preview frame) → tap **Install App** (or menu `⋮` → **Install app**).
- **iPhone / iPad (Safari):** Open the live HTTPS site in Safari → tap **Share** → **Add to Home Screen** → **Add**.
- **Desktop (Chrome / Edge):** Open the live HTTPS site → click the **Install** icon in the address bar or click **Install App**.

> Note: Browsers intentionally suppress `beforeinstallprompt` inside embedded preview iframes (such as the AI Studio editor preview) and in-app WebViews (WhatsApp, Instagram, Telegram).

---

## Security & Git Checklist

- `.gitignore` excludes `.env*` (except `.env.example`), `node_modules/`, `dist/`, `dev-dist/`, and `uploads/`.
- Never commit API keys, database passwords, service account JSON files, or `.env`.
- Keep all server-only secrets (`SQL_*`, `GEMINI_API_KEY`) strictly on the backend without a `VITE_` prefix.
- Ensure `firestore.rules` is deployed whenever Firestore rules change.
