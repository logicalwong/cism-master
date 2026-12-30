# CISM Master — Daily Revision Studio

[![Live Demo](https://img.shields.io/badge/Live%20Demo-cism--master.vercel.app-2563EB?style=flat&logo=vercel)](https://cism-master.vercel.app)
[![CI — Validate, Lint & Build](https://github.com/logicalwong/cism-master/actions/workflows/ci.yml/badge.svg)](https://github.com/logicalwong/cism-master/actions/workflows/ci.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3FCF8E?logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

> **Live App:** https://cism-master.vercel.app

A full-stack, AI-assisted exam preparation platform built specifically for the **ISACA CISM (Certified Information Security Manager) — Nov 3, 2026 Exam Content Outline**.

Combines **500 original scenario questions**, **60 manager-mindset flashcards**, **domain-weighted timed mock exams**, **high-confidence blind-spot analytics**, **Supabase Auth + Postgres Row-Level Security (RLS)** cloud sync, and a **server-side multi-provider AI coach** (OpenRouter / Google Gemini).

---

## Key Features

- **500 Original Scenario Questions & 60 Flashcards** aligned strictly to the **Nov 3, 2026 ISACA CISM Outline**:
  | Domain | Exam Weight | Questions | Flashcards |
  | --- | :---: | :---: | :---: |
  | **Domain 1** — Information Security Governance | 18% | 90 | 15 |
  | **Domain 2** — Information Risk Management | 20% | 100 | 15 |
  | **Domain 3** — Information Security Program | 33% | 165 | 15 |
  | **Domain 4** — Incident Management | 29% | 145 | 15 |
  | **Total** | **100%** | **500** | **60** |
- **Domain-Weighted Timed Mock Simulator**: Supports 10-, 25-, 50-, and full 150-question timed mocks using largest-remainder domain apportionment (`18% / 20% / 33% / 29%`), live countdown timer, question navigator grid, decoupled scoring (never corrupts practice confidence metrics), and a post-mock question-by-question answer review screen.
- **Blind-Spot & Weakness Analytics**: Pre-answer confidence tagging (`Low` / `Medium` / `High`) automatically surfaces **Blind Spots** (high-confidence misses) and ranks weak sub-topics across domains.
- **Supabase Auth + Postgres Cloud Sync (RLS-Hardened)**:
  - Email/Password + Magic Link authentication via `@supabase/ssr` with Next.js session-refresh middleware and PKCE `/auth/callback`.
  - Automatic guest-to-cloud state merge on sign-in, plus offline-friendly `localStorage` fallback and validated JSON backup export/import.
  - Strict Row-Level Security across all 6 tables (`profiles`, `user_answers`, `user_flags`, `flashcard_progress`, `mock_exams`, `custom_questions`) — zero `anon` access, `authenticated`-only per-user ownership predicates (`(select auth.uid()) = user_id`), and 0 Supabase Security Advisor warnings.
- **Server-Side AI Coaching & Scenario Studio** (`/api/ai/*`):
  - **AI CISM Coach**: On-demand *Manager Mindset vs. Doer Trap* breakdown on any answered question with multi-turn follow-up Q&A.
  - **AI Scenario Generator**: Schema-validated (Zod) original CISM question generation targeting weak domains/sub-topics, with one-click save into the user's Supabase-synced bank.
  - **Adaptive 7-Day Study Plan**: Dynamic revision schedule generated from live domain readiness, blind spots, and recent mock history.
  - Server-only API key handling (supports **OpenRouter** and **Google Gemini**), Zod request validation, and per-IP sliding-window rate limiting.

---

## Architecture

```mermaid
flowchart LR
  User["Browser (Next.js App Router + React 19)"]
  MW["Next.js Middleware (@supabase/ssr)"]
  API["Server API Routes (/api/ai/* + Zod + Rate Limiter)"]
  SB["Supabase (Auth + Postgres 6 Tables + RLS)"]
  AI["OpenRouter / Google Gemini API"]

  User <-->|"Session Refresh & Auth"| MW
  User <-->|"Authenticated RLS Queries"| SB
  User <-->|"Coach / Generator / Study Plan"| API
  API <-->|"Server-Only Secret Key"| AI
```

---

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4
- **Backend & Validation**: Next.js Route Handlers, Zod, sliding-window rate limiting
- **Database & Auth**: Supabase Postgres, `@supabase/supabase-js`, `@supabase/ssr`, Row-Level Security (RLS)
- **AI Integration**: Multi-provider server-side client supporting OpenRouter (`/api/v1/chat/completions`) and `@google/genai` (Interactions API)
- **Quality & CI/CD**: Automated 500-question integrity validator (`scripts/validate-bank.mjs`), ESLint, TypeScript checks, GitHub Actions, Vercel

---

## Local Development

### 1. Clone & Install
```bash
git clone https://github.com/logicalwong/cism-master.git
cd cism-master
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here

# Server-side only (choose OpenRouter OR direct Gemini)
OPENROUTER_API_KEY=sk-or-v1-your-key-here
OPENROUTER_MODEL=openrouter/free
# GEMINI_API_KEY=your-gemini-api-key
```

### 3. Apply Database Schema
Run [supabase/migrations/20261230000000_cism_master_schema.sql](supabase/migrations/20261230000000_cism_master_schema.sql) in your Supabase project's **SQL Editor** (or via Supabase CLI / MCP).

### 4. Validate & Run
```bash
node scripts/validate-bank.mjs
npm run typecheck && npm run lint
npm run dev
```
Open `http://localhost:3000`.

---

## Deployment (Vercel)

1. Import this GitHub repository into [Vercel](https://vercel.com/new).
2. Add the environment variables from `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`) in **Project Settings → Environment Variables**.
3. In your Supabase Dashboard (**Authentication → URL Configuration**), add your live Vercel URL (`https://your-app.vercel.app`) to **Site URL** and `https://your-app.vercel.app/auth/callback` to **Redirect URLs**.
4. Deploy — every push to `main` runs GitHub Actions CI (`validate-bank`, `typecheck`, `lint`, `build`) and auto-deploys on Vercel.

---

## Disclaimer

All 500 questions and 60 flashcards in this repository are **100% original educational study materials** authored to reflect the public domains and managerial principles of the ISACA CISM certification outline. This project is independent and not affiliated with or endorsed by ISACA.
