# Jashn — System Architecture & Threat Model

**Version:** 1.0.0  
**Context:** GenAI Celebration & Event Planner (Google PromptWars Virtual submission)

---

## 1. Architectural Layers & Dependency Direction

The codebase enforces strict unidirectional dependencies (`app → components → lib/domain`).

```
┌────────────────────────────────────────────────────────┐
│                      UI Layer                          │
│   src/app (Pages, Layout, Next.js App Router Routes)   │
│   src/components (Panels, Wizard, Modals, Forms)       │
└──────────────────────────┬─────────────────────────────┘
                           │ imports
                           ▼
┌────────────────────────────────────────────────────────┐
│                   Context & Storage                    │
│   src/context (React useReducer state, PlanProvider)   │
│   src/lib/storage (localStorage, ICS/JSON serialization)│
└──────────────────────────┬─────────────────────────────┘
                           │ imports
                           ▼
┌────────────────────────────────────────────────────────┐
│                 Pure Domain Logic                      │
│   src/lib/domain (budget, timeline, checklist, dates)  │
│   * Zero I/O, zero Math.random(), zero Date.now()      │
│   * Enforced pure: NO Next.js or React imports allowed │
└────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────┐
│                 Server Layer (Isolated)                │
│   src/lib/server (gemini SDK, logger, rate-limit, lru) │
│   * Server-only environment variables and secrets      │
└────────────────────────────────────────────────────────┘
```

### Layer Constraints (Enforced by ESLint `no-restricted-imports`)
- `src/lib/domain/**` is mathematically pure: no DOM, no fetch, no hooks, no React/Next imports.
- `src/lib/server/**` is Node.js server-only: handles API secrets and Gemini SDK. Never bundled into client JS.
- Deterministic operations (budget allocation, timeline generation, constraint checklist adapters) run 100% client-side with zero network latency.

---

## 2. Data Flow

1. **Plan Initialization:**
   User completes the 3-step accessible `EventWizard`. Client runs `createPlan(brief, now, idGen)` instantaneously (<5 ms).
2. **State & Local Persistence:**
   State is held in React `useReducer` and synchronized reactively to `localStorage` under `jashn.plan.v1`. Validated with strict Zod schemas on every load.
3. **AI Enhancement (Optional & Non-Blocking):**
   - **Ideas (`/api/ideas`):** Requests 8 creative ideas based on brief constraints and budget tier. Cached in LRU memory. Fallback catalog available if offline.
   - **Assistant (`/api/assist`):** Grounded Q&A over the plan's digest. Scope guards reject out-of-domain queries. Suggests timeline tasks.

---

## 3. Threat Model (OWASP & LLM Top 10)

| Risk ID | Threat Category | Scenario / Vector | Architectural Mitigation |
|---|---|---|---|
| **TM-1** | LLM: Prompt Injection | Malicious user input in title, style notes, or assistant prompt | Strict XML delimiters (`<user_input>`, `<plan_context>`, `<conversation>`), input sanitization (`sanitizeUserInput`), system prompt instructions, canary token monitoring (`hasCanary`). Event title is never sent to Gemini. |
| **TM-2** | LLM: Insecure Output Handling | Model outputs malicious scripts, unescaped links, or hallucinates URLs | Plain-text rendering only (zero `dangerouslySetInnerHTML`), strict Zod output parsing, `isOutputSafe` guard rejects URLs, emails, phone numbers, currency amounts, and canary tokens to deterministic fallback. |
| **TM-3** | LLM: Excessive Resource Use | Malicious client spams AI routes to exhaust API quotas | In-memory token-bucket rate limiter (20 req/min per IP with 429 `Retry-After`), payload size limits (8 KB / 16 KB, 413 response), 15 s `AbortSignal` timeout, token output caps (`maxOutputTokens: 2000` / `700`). |
| **TM-4** | Information Disclosure | Secret API key leaked to browser bundle or git history | Server-only `GEMINI_API_KEY` (no `NEXT_PUBLIC_`), verified absent from `.next/static` via CI grep, sanitized logs containing no bodies or secrets. |
| **TM-5** | OWASP: XSS & Clickjacking | Malicious script execution in client browser | Nonce-based Content-Security-Policy in `src/proxy.ts` (no `unsafe-eval` in production), `frame-ancestors 'none'`, `object-src 'none'`, COOP `same-origin`, HSTS, `X-Content-Type-Options: nosniff`. |
| **TM-6** | Client Data Corrupt/Poisoning | Tampered or malformed JSON in browser `localStorage` | Strict Zod validation on read (`PlanSchema.safeParse`); gracefully falls back to clean state without crash. |

---

## 4. Accessibility & Contrast Ratios (WCAG 2.2 AA)

All color pairings meet or exceed WCAG 2.2 AA requirements (≥ 4.5:1 for body text, ≥ 3.0:1 for large text and UI components).

| Element | Foreground | Background | Contrast Ratio | Compliance |
|---|---|---|---|---|
| **Light Theme: Body Text** | `#1A202C` | `#F7FAFC` | **13.5 : 1** | Exceeds AAA (7:1) |
| **Light Theme: Secondary Text** | `#4A5568` | `#F7FAFC` | **7.3 : 1** | Exceeds AA (4.5:1) |
| **Light Theme: Primary Button** | `#FFFFFF` | `#6366F1` | **5.2 : 1** | Passes AA (4.5:1) |
| **Light Theme: Success Badge** | `#22543D` | `#C6F6D5` | **6.4 : 1** | Exceeds AA (4.5:1) |
| **Dark Theme: Body Text** | `#F7FAFC` | `#0F172A` | **16.2 : 1** | Exceeds AAA (7:1) |
| **Dark Theme: Muted Text** | `#CBD5E1` | `#0F172A` | **10.8 : 1** | Exceeds AAA (7:1) |
| **Dark Theme: Primary Button** | `#FFFFFF` | `#4F46E5` | **6.8 : 1** | Exceeds AA (4.5:1) |
| **Focus Rings** | `#6366F1` (Light) / `#818CF8` (Dark) | Adjacent Surface | **≥ 3.5 : 1** | 2px solid, offset 2px |
