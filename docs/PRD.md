# PRD — Jashn: GenAI Celebration & Event Planner

| | |
|---|---|
| **Working name** | Jashn (Hindi: "celebration"). Rename freely; keep it in one constant (`src/lib/constants.ts`). |
| **Version** | 1.0 |
| **Challenge** | Google PromptWars (Virtual) |
| **Problem statement (verbatim)** | *Celebration & Event Planner: Create a GenAI-powered planning assistant that helps users organize weddings, birthdays, and community events with budgets, timelines, vendor checklists, and personalized ideas.* |

---

## 1. Problem & vision

Organizing a celebration is overwhelming: budgets are guessed, deadlines are missed, vendor conversations miss critical questions, and ideas are generic.
Existing tools are either spreadsheets (no guidance) or marketplaces (sell you vendors). People need a **neutral, intelligent planning companion**.

**Vision:** In under 3 minutes a user answers a short brief and receives a complete, editable, personalized plan — a **budget**, a **backward-planned timeline**, a **vendor checklist**, and **tailored ideas** — plus an assistant that answers planning questions in the context of *their* event.

**Design stance:** deterministic logic for anything that must be correct (money, dates, checklists); generative AI where creativity and personalization add value (ideas, advice). This makes the product reliable, testable, cheap, and safe.

## 2. Goals and non-goals

### Goals
- G1. Deliver all four pillars named in the problem statement (budget, timeline, vendor checklist, personalized ideas) for **three** event types: wedding, birthday, community event.
- G2. Make the AI visibly useful and **safe**: structured outputs, no hallucinated vendors/prices, graceful fallback.
- G3. Be fully usable by keyboard and screen-reader users (WCAG 2.2 AA).
- G4. Be fast, small, stateless on the server, and deployable to Google Cloud Run.
- G5. Be easy for an automated reviewer to assess: clean structure, strong tests, clear docs.

### Non-goals (do not build)
- User accounts, authentication, payments, vendor marketplace/booking, real vendor data, reviews.
- Server-side database or storage of user data.
- Real-time collaboration, push notifications, email sending.
- Native mobile apps, full internationalization (formatting is locale-aware; UI copy is English only).
- Image generation.

## 3. Personas

| Persona | Situation | Needs |
|---|---|---|
| **Priya, 29 — bride** | 10 months to a 300-guest multi-day wedding, ₹18,00,000 budget | Realistic budget split, long-horizon timeline, vendor questions, culturally aware ideas |
| **Rahul, 35 — parent** | 6 weeks to his daughter's 7th birthday, 25 guests, ₹40,000 | Fast plan, kid-friendly themes, simple checklist, low-effort ideas |
| **Meera, 48 — community organizer** | 4 months to a neighbourhood festival, 400 attendees, volunteers, ₹1,50,000 | Permit/safety checklist, volunteer task owners, sponsor-friendly budget, accessible event ideas |
| **Sam, 62 — screen-reader user** | Plans a 60th anniversary party | Fully accessible flows, no mouse dependence, clear structure |

## 4. Core user journey

1. **Land** on `/` → understand the value in 5 seconds → "Start planning".
2. **Brief wizard** (`/plan/new`, 3 steps) → event type, date, guests, budget, location, vibe, priorities, constraints.
3. **Instant plan** (`/plan`) → budget, timeline and vendor checklist appear immediately (no network).
4. **AI ideas** load asynchronously; the user can **refine** ("more traditional", "cheaper"…) and **pin** ideas into the plan.
5. **Track**: edit budget lines and actuals, tick off milestones and vendor items, update vendor status.
6. **Ask the assistant** planning questions; accept suggested tasks into the timeline.
7. **Export**: print/PDF, calendar (.ics), JSON backup. Re-open later (data persists in the browser).

## 5. Functional requirements

Priority key: **M** = Must (release blocker), **S** = Should, **C** = Could. All **M** and **S** items are in scope; **C** only after every gate in `DOD.md` passes.

### 5.1 Brief intake

| ID | Pri | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-1.1 | M | Wizard captures: `eventType`, `title`, `eventDate`, `guestCount`, `currency`, `totalBudget`, `location`, `venueType`, `vibe[]`, `styleNotes`, `priorities[≤3]`, `constraints` (dietary tags, accessibility needs, kids present, notes), optional `honoreeAge` for birthdays | Given each field, valid input is accepted; invalid input shows an inline error and blocks "Next" |
| FR-1.2 | M | Validation rules: title 1–80 chars; date today or future, ≤ 3 years ahead; guests integer 1–5000; budget > 0 and ≤ 1,000,000,000 (major units); currency ∈ {INR, USD, EUR, GBP, AUD, CAD, SGD, AED}; free text ≤ 300 chars | Boundary tests exist for every rule |
| FR-1.3 | M | Wizard is fully keyboard operable; each step is a `fieldset` with `legend`; step progress is announced; on failed submit focus moves to an error summary listing every error as a link to its field | Playwright keyboard-only test passes; axe = 0 violations |
| FR-1.4 | S | Event-type-specific fields appear only when relevant (e.g., `honoreeAge` for birthdays) | Component test |
| FR-1.5 | S | Draft is preserved if the user navigates back between steps | Component test |

### 5.2 Budget

| ID | Pri | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-2.1 | M | Generate a category allocation from the event-type template, adjusted for the user's **top-3 priorities**, using integer minor units; **sum of allocations equals total budget exactly** | Property test: for any valid input, `sum(lines) === total` |
| FR-2.2 | M | A **contingency** line is always present and never below 5% of total | Unit + property test |
| FR-2.3 | M | User can edit `planned` and `actual` amounts per line; totals, remaining, % spent and over-budget flags update instantly | Component test |
| FR-2.4 | M | Over-budget lines and an over-allocated total are flagged with **text + icon**, not color alone | axe + manual check |
| FR-2.5 | M | Show per-guest cost and per-category share; chart has an equivalent accessible table | a11y test |
| FR-2.6 | S | "Reset to suggested" restores the generated allocation (with confirmation dialog) | Component test |
| FR-2.7 | S | Currency is formatted with `Intl.NumberFormat` using browser locale | Unit test |

### 5.3 Timeline

| ID | Pri | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-3.1 | M | Generate milestones backward from `eventDate` using the event-type template (see IMPLEMENTATION §5.3), each with `dueDate`, `phase`, `done` | Unit tests incl. leap year, DST boundaries, month ends |
| FR-3.2 | M | If the event is closer than the template horizon, **compress** the schedule proportionally (min 1 day spacing) and show a "Compressed plan" notice | Unit test with 3-week wedding |
| FR-3.3 | M | Milestones can be ticked, edited (title, date, owner), added and deleted; list is sorted by date; overdue items are flagged with text | Component test |
| FR-3.4 | M | A **day-of run-of-show** section lists timed items (generated template adjusted by event type) | Unit test |
| FR-3.5 | S | Export milestones to `.ics` (all-day events, RFC 5545 compliant) | Unit test on output format |
| FR-3.6 | S | Group by phase with a progress summary ("12 of 18 done") announced via `aria-live="polite"` | Component test |

### 5.4 Vendor checklist

| ID | Pri | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-4.1 | M | Vendor **categories** per event type, each with ≥ 5 *questions to ask* and ≥ 4 *contract must-checks* | Data-completeness test |
| FR-4.2 | M | Status per category: `todo → researching → contacted → booked → paid` (select control) | Component test |
| FR-4.3 | M | Contract checks are tickable; notes and deposit due date are editable | Component test |
| FR-4.4 | M | **No named businesses, phone numbers, URLs or prices are ever generated or shown** | Test asserts AI output schema forbids them; fallback data lint test |
| FR-4.5 | S | Overall vendor progress summary | Component test |
| FR-4.6 | S | Checklist adapts to constraints (e.g., dietary needs add caterer questions; accessibility needs add venue questions; outdoor adds weather-contingency questions) | Unit test |

### 5.5 Personalized ideas (GenAI)

| ID | Pri | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-5.1 | M | Generate 6–10 ideas via Gemini as **schema-validated JSON** (see `PROMPT_CONTRACTS.md`), personalized to brief, budget tier, and constraints | API test with mocked model |
| FR-5.2 | M | Each idea shows title, description, "why it fits you", cost tier (low/medium/high), effort, linked budget category; labelled "AI-generated suggestion" | Component test |
| FR-5.3 | M | **Refine** with a fixed set of options: cheaper, more premium, more traditional, more modern, more eco-friendly, kid-friendly, lower effort | API test per option |
| FR-5.4 | M | **Fallback**: on timeout, quota, malformed output or missing key, show curated ideas filtered by event type/vibe with a visible, non-alarming notice | API + E2E test |
| FR-5.5 | M | User can pin/unpin ideas; pinned ideas persist and appear on the overview | Component test |
| FR-5.6 | S | Identical requests are served from cache (no second model call) | Unit test |
| FR-5.7 | S | Loading state is announced (`role="status"`); content does not shift when ideas arrive | a11y + manual |

### 5.6 Planning assistant (GenAI)

| ID | Pri | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-6.1 | M | Chat-style Q&A grounded in a compact digest of the user's plan; answers ≤ 1,500 chars, plain text | API test |
| FR-6.2 | M | **Scope guard**: off-topic or unsafe requests receive a polite redirect (`inScope=false`) | Injection/off-topic test set (see PROMPT_CONTRACTS §5) |
| FR-6.3 | M | Prompt-injection attempts in user text cannot change the output schema, reveal the system prompt, or cause non-planning output | Test set passes |
| FR-6.4 | S | Assistant can return up to 5 `suggestedTasks`; user can add each to the timeline with one action | Component test |
| FR-6.5 | S | Conversation is a log region (`role="log"`), new answers announced, input retains focus | a11y test |

### 5.7 Persistence, export, privacy

| ID | Pri | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-7.1 | M | Plan persists in `localStorage` as versioned JSON; on load it is zod-validated and migrated; corrupt data is discarded safely with a notice | Unit tests |
| FR-7.2 | M | "Clear my data" removes everything after confirmation | E2E |
| FR-7.3 | M | Print view (`/plan/print`) produces a clean one-document plan via `window.print()` | Manual + E2E smoke |
| FR-7.4 | S | JSON export and validated import | Unit test (rejects malformed/oversized files) |
| FR-7.5 | M | Footer privacy note: data stays in the browser; only the brief's text and chat messages are sent to Google's Gemini API when AI features are used | Visible on every page |

### 5.8 Platform

| ID | Pri | Requirement |
|---|---|---|
| FR-8.1 | M | `GET /api/health` returns `{status, aiConfigured}`; no secrets |
| FR-8.2 | M | Custom `404` and error boundary pages that are accessible and helpful |
| FR-8.3 | M | Responsive from 320 px to 1920 px |
| FR-8.4 | S | Light/dark themes follow `prefers-color-scheme` |
| FR-8.5 | C | Multiple saved plans |
| FR-8.6 | C | Shareable read-only plan link (no server storage; encoded in URL fragment, size-limited) |

## 6. Non-functional requirements

| Area | Requirement |
|---|---|
| **Security** | OWASP ASVS-aligned basics: input validation, output encoding, rate limiting, CSP with nonce, secure headers, no secrets client-side, dependency audit clean (`high`+), generic errors, prompt-injection defenses, bounded LLM resource use |
| **Accessibility** | WCAG 2.2 AA; axe 0 violations; Lighthouse a11y = 100; full keyboard operability; screen-reader tested flows (documented manual checklist) |
| **Performance** | Lighthouse mobile perf ≥ 90; LCP < 2.5 s; CLS < 0.1; first-load JS `/` ≤ 150 KB gz; plan generation < 50 ms (client) |
| **Reliability** | AI failure never blocks the plan; 15 s LLM timeout; ≤ 1 retry; fallback content |
| **Maintainability** | Layered architecture, pure domain, ≥ 80% coverage, docs for every module-level decision |
| **Privacy** | No server persistence; logs contain no request bodies or PII; clear data-flow disclosure |
| **Portability** | Runs with `npm ci && npm run dev` (no key required — AI falls back); deploys via Dockerfile to Cloud Run |

## 7. Responsible AI requirements

1. **No fabrication of facts that matter:** no vendor names, contact details, URLs, exact prices or legal/religious claims presented as fact.
2. **Cultural respect:** treat traditions and religions neutrally and respectfully; use the user's own words for their tradition; never stereotype.
3. **Transparency:** AI content is labelled; estimates are labelled; the privacy note discloses what is sent to Gemini.
4. **Over-reliance mitigation:** budget and timeline are editable and deterministic; the UI notes that costs vary by location and that users should confirm with vendors.
5. **Safety:** assistant declines non-planning, harmful, or system-prompt-extraction requests; it never gives medical, legal, or safety-certification advice beyond "check local regulations / consult a professional" (relevant to community-event permits, fire safety and food licensing).
6. **Data minimization:** the brief never asks for names, phone numbers, emails, or addresses.

## 8. Content & UX principles

- Warm, plain-language, encouraging tone. Short sentences. No jargon.
- One primary action per screen.
- Progressive disclosure: wizard in 3 steps; plan dashboard in 6 focused routes.
- **Routes:** `/` · `/plan/new` · `/plan` (overview) · `/plan/budget` · `/plan/timeline` · `/plan/vendors` · `/plan/ideas` · `/plan/assistant` · `/plan/print`.
- Navigation: a `<nav aria-label="Plan sections">` with `aria-current="page"`; skip-to-content link on every page; one `<h1>` per page; logical heading order.
- Empty, loading, error and success states are designed for every data view.

## 9. Success metrics (how we know it worked)

| Metric | Target |
|---|---|
| All **M** requirements implemented and tested | 100% |
| `npm run verify` | passes with 0 errors / 0 warnings |
| Coverage (`src/lib/domain`) | ≥ 90% lines, ≥ 85% branches |
| axe violations across all routes × (light, dark, mobile) | 0 |
| Lighthouse (mobile): Perf / A11y / Best-Practices / SEO | ≥ 90 / 100 / ≥ 95 / ≥ 90 |
| `npm audit --omit=dev --audit-level=high` | 0 findings |
| Time from landing to full plan (manual timing) | < 3 minutes |
| Live Cloud Run URL healthy | `/api/health` → 200 |

## 10. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Gemini quota/latency/outage during evaluation | Cache, retry once, curated fallback, visible notice |
| Hallucinated vendors/prices | Schema forbids; prompt forbids; post-validation regex rejects URLs/phones/currency symbols in free text fields (see PROMPT_CONTRACTS §4) |
| Prompt injection | Delimited inputs, schema-constrained output, no tools, scope guard, tests |
| Budget rounding errors | Integer minor units, largest-remainder method, property tests |
| Date bugs (timezones/DST) | Date-only strings, UTC arithmetic, dedicated tests |
| Over-engineering | Non-goals list; Cs only after gates pass |
| Reviewer cannot run the app | `npm ci && npm run dev` works without a key; README quick start; live URL |

## 11. Assumptions (resolved; do not re-ask)

- Single user, single active plan, single browser (multi-plan is **C**).
- English UI. Currency list fixed to eight codes; default **INR**, detect from locale when possible.
- Model name is configured via `GEMINI_MODEL` (default: a current Gemini Flash model — verify availability in official docs).
- Hosting: Google Cloud Run; secrets via Secret Manager or Cloud Run environment variables.
- The three event types share one engine, differing only by data templates.
