# IMPLEMENTATION — Jashn

How to build what `PRD.md` specifies. Follow the phases in order. Each phase ends with `npm run verify` green and a commit.

---

## 1. Architecture at a glance

```
Browser (Next.js client components)                         Server (Next.js route handlers on Cloud Run)
┌──────────────────────────────────────────┐                ┌───────────────────────────────────────────┐
│ Wizard → EventBrief (zod-validated)      │                │ POST /api/ideas   ┐                       │
│   │                                      │                │ POST /api/assist  ├─ validate → rate-limit │
│   ▼                                      │                │ GET  /api/health  ┘   → cache → Gemini     │
│ lib/domain (PURE, instant, no network):  │   JSON/HTTPS   │                       → zod-validate output│
│   budget · timeline · checklist · ics    │ ─────────────▶ │                       → fallback on failure│
│   │                                      │ ◀───────────── │ middleware.ts: CSP nonce + security headers│
│   ▼                                      │                └───────────────────────────────────────────┘
│ Plan state ⇄ localStorage (versioned)    │                                │
│ Ideas / Assistant ← AI endpoints         │                                ▼
└──────────────────────────────────────────┘                        Gemini API (server-only key)
```

**Principles**
1. **Deterministic core, generative edge.** Budget/timeline/checklists never depend on the LLM.
2. **Stateless server.** No DB. The only server state is in-memory cache and rate-limit counters (acceptable loss on restart).
3. **Validate at every boundary** with one set of zod schemas shared by client and server (`lib/domain/schemas.ts`).
4. **Fail soft.** Any AI failure produces curated fallback content, never an error wall.

## 2. Technology decisions

| Concern | Choice | Reason |
|---|---|---|
| Framework | Next.js (App Router) + React + TypeScript strict | One codebase for UI + API; Cloud Run friendly (`output: 'standalone'`) |
| Styling | CSS Modules + CSS custom properties (design tokens) | Zero runtime, tiny bundles, easy contrast control |
| Validation | zod | Single source of truth for types (`z.infer`) and runtime checks |
| LLM | `@google/genai` with structured output (`responseMimeType: 'application/json'` + JSON schema) | Native Google stack; constrained output reduces parsing failures. **Verify the current SDK config field names in official docs.** |
| State | React state + `useReducer` + a small `PlanProvider` context; persistence in `localStorage` | No state library needed |
| Tests | Vitest, Testing Library, fast-check, Playwright, axe-core | See `TEST_PLAN.md` |
| Deploy | Docker multi-stage → Cloud Run | Live preview URL |

## 3. Repository layout (create exactly this)

```
.
├─ AGENTS.md  GEMINI.md  README.md  LICENSE  .env.example  .gitignore  .dockerignore  Dockerfile
├─ package.json  tsconfig.json  next.config.ts  eslint.config.mjs  prettier.config.mjs
├─ vitest.config.ts  playwright.config.ts
├─ .github/workflows/ci.yml
├─ docs/  PRD.md IMPLEMENTATION.md DOD.md TEST_PLAN.md PROMPT_CONTRACTS.md EVAL_STRATEGY.md
│         SUBMISSION_KIT.md DECISIONS.md ARCHITECTURE.md VERIFICATION_REPORT.md A11Y_MANUAL_CHECKLIST.md
├─ src/
│  ├─ middleware.ts                       # CSP nonce + security headers
│  ├─ app/
│  │  ├─ layout.tsx  page.tsx  error.tsx  not-found.tsx  globals.css
│  │  ├─ plan/ new/page.tsx  page.tsx  budget/page.tsx  timeline/page.tsx
│  │  │        vendors/page.tsx  ideas/page.tsx  assistant/page.tsx  print/page.tsx  layout.tsx
│  │  └─ api/ ideas/route.ts  assist/route.ts  health/route.ts
│  ├─ components/
│  │  ├─ ui/        # Button, Field, TextInput, Select, Checkbox, Fieldset, ErrorSummary, LiveRegion,
│  │  │             # Dialog, ProgressBar, Badge, Card, SkipLink, VisuallyHidden
│  │  ├─ wizard/    # BriefWizard, StepBasics, StepStyle, StepConstraints
│  │  └─ plan/      # PlanNav, BudgetTable, BudgetChart, TimelineList, RunOfShow, VendorList,
│  │                # IdeaCard, IdeasPanel, AssistantChat, ExportMenu, PlanProvider
│  └─ lib/
│     ├─ constants.ts
│     ├─ domain/    # PURE
│     │  ├─ types.ts  schemas.ts  money.ts  dates.ts
│     │  ├─ budget.ts  timeline.ts  checklist.ts  ics.ts  plan.ts  digest.ts
│     ├─ data/      # static templates (typed, validated by tests)
│     │  ├─ budget-templates.ts  timeline-templates.ts  vendor-templates.ts  fallback-ideas.ts
│     ├─ ai/
│     │  ├─ gemini-client.ts  prompts.ts  ideas-service.ts  assist-service.ts
│     │  ├─ sanitize.ts  output-guard.ts  fallback.ts
│     ├─ server/
│     │  ├─ env.ts  rate-limit.ts  lru-cache.ts  http.ts  logger.ts  request-id.ts
│     └─ storage/   plan-store.ts  migrations.ts
└─ tests/
   ├─ unit/ …            # mirrors src/lib
   ├─ components/ …
   ├─ api/ …
   ├─ e2e/ …             # Playwright incl. a11y.spec.ts
   └─ fixtures/ briefs.ts  gemini-mocks.ts  injection-cases.ts
```

## 4. Domain model (`lib/domain/types.ts`, derived from `schemas.ts`)

Define zod schemas first; export `type X = z.infer<typeof XSchema>`.

```ts
export type EventType = 'wedding' | 'birthday' | 'community';
export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AUD' | 'CAD' | 'SGD' | 'AED';
export type VenueType = 'indoor' | 'outdoor' | 'either';
export type VibeTag = 'elegant' | 'rustic' | 'traditional' | 'modern' | 'playful' | 'minimalist'
                    | 'festive' | 'eco-friendly' | 'family-friendly' | 'luxury' | 'intimate' | 'cultural';
export type DietaryTag = 'vegetarian' | 'vegan' | 'halal' | 'jain' | 'gluten-free' | 'nut-free' | 'alcohol-free';

export interface EventBrief {
  schemaVersion: 1;
  eventType: EventType;
  title: string;                    // 1–80
  eventDate: string;                // 'YYYY-MM-DD' (date-only, never a timestamp)
  guestCount: number;               // int 1–5000
  currency: CurrencyCode;
  totalBudgetMinor: number;         // int, minor units (paise/cents); UI converts from major units
  location: string;                 // 1–100, free text (city/region)
  venueType: VenueType;
  vibe: VibeTag[];                  // 0–5
  styleNotes: string;               // 0–300
  priorities: BudgetCategoryId[];   // 0–3, unique, valid for eventType
  constraints: {
    dietary: DietaryTag[];
    accessibilityNeeds: boolean;
    kidsPresent: boolean;
    notes: string;                  // 0–300
  };
  honoreeAge?: number;              // birthday only, int 0–120
}

export interface BudgetLine {
  id: string; categoryId: BudgetCategoryId; label: string;
  plannedMinor: number; actualMinor: number | null; notes: string;  // notes ≤ 200
}
export type MilestonePhase = 'plan' | 'book' | 'prepare' | 'confirm' | 'event' | 'wrapup';
export interface Milestone {
  id: string; title: string; dueDate: string; phase: MilestonePhase;
  done: boolean; owner: string;                      // owner ≤ 40, free text
  source: 'template' | 'assistant' | 'user'; compressed: boolean;
}
export type VendorStatus = 'todo' | 'researching' | 'contacted' | 'booked' | 'paid';
export interface VendorCategory {
  id: string; categoryId: VendorCategoryId; label: string; status: VendorStatus;
  questions: string[]; contractChecks: { text: string; checked: boolean }[];
  depositDueDate: string | null; notes: string;      // notes ≤ 300
}
export interface Idea {
  id: string; category: IdeaCategory; title: string; description: string; whyItFits: string;
  costTier: 'low' | 'medium' | 'high'; effort: 'low' | 'medium' | 'high';
  budgetCategoryId: BudgetCategoryId; source: 'ai' | 'curated';
}
export type IdeaCategory = 'theme' | 'decor' | 'menu' | 'entertainment' | 'activity' | 'favor' | 'venue-style' | 'other';

export interface Plan {
  schemaVersion: 1; id: string; createdAt: string; updatedAt: string;
  brief: EventBrief; budget: BudgetLine[]; timeline: Milestone[]; runOfShow: RunOfShowItem[];
  vendors: VendorCategory[]; ideas: Idea[]; pinnedIdeaIds: string[];
  compressedTimeline: boolean;
}
export interface RunOfShowItem { id: string; time: string /* 'HH:mm' */; title: string; }
```

`BudgetCategoryId` and `VendorCategoryId` are string-literal unions defined in `lib/data/*` and re-exported from `types.ts`.

## 5. Deterministic engines

### 5.1 Money (`money.ts`)
- All amounts are integers in **minor units**. Minor-unit exponent: INR/USD/EUR/GBP/AUD/CAD/SGD/AED = 2.
- `toMinor(major: number, currency)`, `fromMinor`, `formatMoney(minor, currency, locale)` via `Intl.NumberFormat`.
- `toMinor` rejects NaN/Infinity/negative and values above the budget cap. Round with `Math.round(major * 100)` after validating at most 2 decimals.
- `distribute(totalMinor, weights: number[]): number[]` — **largest-remainder method**; result sums exactly to `totalMinor`; deterministic tie-break by index.

### 5.2 Budget (`budget.ts`)

**Templates** (`budget-templates.ts`) — base weights in percent (each set sums to 100):

| Wedding | % | | Birthday | % | | Community | % |
|---|---|---|---|---|---|---|---|
| venue | 22 | | venue | 20 | | venue-permits | 15 |
| catering | 28 | | food-cake | 35 | | food-refreshments | 30 |
| photo-video | 10 | | decor | 10 | | sound-av-stage | 12 |
| decor-flowers | 8 | | entertainment | 15 | | decor-signage | 8 |
| attire-beauty | 8 | | invitations | 2 | | activities | 12 |
| entertainment-music | 6 | | favors | 8 | | publicity-printing | 6 |
| invitations | 2 | | photography | 3 | | safety-insurance | 5 |
| transport-stay | 4 | | supplies | 2 | | volunteer-appreciation | 4 |
| ceremony-rituals | 2 | | contingency | 5 | | cleanup-waste | 3 |
| favors-gifts | 2 | | | | | contingency | 5 |
| contingency | 8 | | | | | | |

**Algorithm `allocateBudget(brief, idGen): BudgetLine[]`**
1. Load base weights for `brief.eventType`.
2. **Priority boost:** for each `brief.priorities[i]` (i = 0,1,2) add `[3, 2, 1][i]` percentage points to that category.
3. Remove the same total from non-priority, non-contingency categories **proportionally** to their weights (never below 1 point each).
4. Contingency stays at its base value (never reduced; 5% minimum is asserted).
5. Guest-count tilt (optional, deterministic): if `guestCount > 150` for wedding/community add 2 pts to food category taken proportionally from venue-independent categories; if `guestCount < 30` for birthday subtract 3 pts from venue and add to entertainment. Document in `DECISIONS.md` if you drop this tilt for simplicity (allowed, but the priority boost is required).
6. Convert weights to minor units with `distribute(totalMinor, weights)`.
7. Return lines in template order with stable ids.

**`summarizeBudget(lines, totalMinor)`** → `{ allocatedMinor, remainingMinor, spentMinor, overAllocated: boolean, overBudgetLineIds: string[], perGuestMinor, shareByCategory }`. A line is over budget when `actualMinor !== null && actualMinor > plannedMinor`.

**Invariants (property-tested):** `sum(planned) === total` after allocation; every line ≥ 0; contingency ≥ 5% of total (rounded down); output deterministic for same input.

### 5.3 Timeline (`timeline.ts`)

**Templates** (`timeline-templates.ts`) — `weeksBefore` offsets; `0` = event day; negative = after.

**Wedding** (horizon 52 weeks)

| weeksBefore | phase | milestone |
|---|---|---|
| 52 | plan | Set total budget and draft guest list |
| 50 | book | Shortlist and book venue; lock the date |
| 44 | book | Book photographer/videographer |
| 40 | plan | Shortlist caterers; schedule tastings |
| 36 | prepare | Start attire shopping and beauty trials planning |
| 30 | prepare | Send save-the-dates |
| 26 | book | Book entertainment and decorator; arrange guest accommodation |
| 20 | prepare | Finalize menu; design invitations |
| 16 | prepare | Send invitations |
| 12 | book | Book transport; schedule hair/makeup trials |
| 8 | confirm | Set RSVP deadline; finalize decor plan |
| 6 | prepare | Final attire fittings |
| 4 | confirm | Confirm all vendors in writing; draft seating plan |
| 2 | confirm | Share final headcount with caterer; settle balance payments |
| 1 | confirm | Rehearsal; pack emergency kit; share day-of schedule with vendors |
| 0 | event | Wedding day |
| -1 | wrapup | Send thank-you notes; collect photos; settle final invoices |

**Birthday** (horizon 8 weeks): 8 plan *Set budget, guest list and date* · 7 book *Book venue or confirm home setup* · 6 plan *Pick theme and activities* · 5 plan *Shortlist cake and entertainment* · 4 prepare *Send invitations* · 3 book *Order cake, decor and supplies; book entertainer* · 2 confirm *Follow up on RSVPs; prepare return gifts* · 1 confirm *Confirm vendors; finalize food quantities* · 0 event *Birthday day* · -1 wrapup *Send thank-you messages; settle payments*.

**Community** (horizon 16 weeks): 16 plan *Form organizing committee; define goals and audience* · 14 book *Check permissions and permits; secure venue* · 12 plan *Set budget; approach sponsors* · 10 prepare *Recruit and assign volunteers* · 8 book *Book sound/AV, stage, and food vendors* · 6 prepare *Launch publicity campaign* · 4 confirm *Finalize safety, first-aid, crowd and insurance plan* · 2 confirm *Volunteer briefing; finalize run-of-show* · 1 confirm *Confirm vendors; site walk-through* · 0 event *Event day* · -1 wrapup *Clean-up review; thank sponsors and volunteers; publish a short report*.

**Run-of-show templates** (day-of): wedding (arrival/prep 08:00 → ceremony → photos → reception → send-off), birthday (setup → arrival → activities → cake → wrap), community (setup → volunteer briefing → opening → programme blocks → closing → clean-up). 8–12 items each, `HH:mm`.

**Algorithm `generateTimeline(brief, today, idGen)`**
1. `daysAvailable = daysBetween(today, eventDate)`; `horizonDays = template.horizonWeeks * 7`.
2. If `daysAvailable >= horizonDays`: `due = eventDate − weeksBefore*7` days.
3. Else **compress**: `scale = daysAvailable / horizonDays`; `due = eventDate − round(weeksBefore*7*scale)`; enforce strictly decreasing distance by ≥ 1 day where possible; clamp to `>= today`; set `compressed = true`; set `plan.compressedTimeline = true`.
4. Post-event items (negative weeks) are `eventDate + 7*|w|` days, never compressed.
5. Sort by `dueDate` then template order.
6. If `eventDate === today`, all pre-event items collapse to today (compressed flag set).

`isOverdue(milestone, today)` = `!done && dueDate < today`.

### 5.4 Dates (`dates.ts`)
- Only `'YYYY-MM-DD'` strings. Parse with a strict regex then `Date.UTC(y, m-1, d)`. Add/subtract days in UTC. Never use local-time `Date` math.
- `todayLocalISO(now: Date)` builds today's date from local getters (the one place local time matters), and is injected into domain functions.
- Tests: leap day (2028-02-29), month ends, DST transition dates in two zones (run tests with `TZ=America/New_York` and `TZ=Asia/Kolkata` in CI matrix or via `process.env.TZ`).

### 5.5 Vendor checklist (`checklist.ts` + `vendor-templates.ts`)

Vendor categories (ids → label) per event type:
- **Wedding:** venue, catering, photo-video, decor-flowers, attire-beauty, entertainment-music, invitations, transport-stay, officiant-rituals.
- **Birthday:** venue, food-cake, decor, entertainment, photography, favors.
- **Community:** venue-permits, food-refreshments, sound-av-stage, activities, safety-medical, publicity-printing, cleanup-waste.

Each category defines `questions` (5–8) and `contractChecks` (4–6). Examples (write the rest in the same style — practical, specific, no brand names):
- *Catering questions:* "What is the per-plate price and what exactly is included?" · "Can you accommodate our dietary needs (vegetarian, Jain, halal, allergens) with separate preparation?" · "What is the staff-to-guest ratio?" · "Is a tasting available before we pay a deposit?" · "How is leftover food handled?"
- *Catering contract checks:* "Final headcount deadline and tolerance" · "Deposit amount, due date and refund terms" · "Menu, quantities and substitutions written in the contract" · "Food-safety licence and insurance proof".

**`buildVendorChecklist(brief)`** returns categories for the event type, then applies **constraint adapters** (pure functions that append questions):
- `dietary.length > 0` → catering/food: dietary segregation and labelling questions.
- `accessibilityNeeds` → venue: step-free access, accessible restrooms, parking, seating, signage.
- `venueType !== 'indoor'` → venue/decor: weather contingency, shelter, power backup.
- `kidsPresent` → venue/entertainment: child-safety, supervision, quiet space.
- community → safety: permits, crowd capacity, first-aid, fire-safety, insurance — **always** with the phrase "confirm with your local authority".

### 5.6 ICS (`ics.ts`)
`buildIcs(plan, now): string` — RFC 5545: `BEGIN:VCALENDAR`, `VERSION:2.0`, `PRODID`, `CALSCALE:GREGORIAN`; each milestone as all-day `VEVENT` (`DTSTART;VALUE=DATE`), `UID` = `${milestone.id}@jashn.app`, `DTSTAMP` UTC, `SUMMARY` escaped (`\\`, `;`, `,`, newline), lines folded at 75 octets with CRLF + space, **CRLF line endings**, completed items omitted. Pure function; file download is done in the component with `Blob` + `URL.createObjectURL` and `revokeObjectURL`.

### 5.7 Plan assembly (`plan.ts`, `digest.ts`)
- `createPlan(brief, now, idGen): Plan` composes budget, timeline, run-of-show, vendors; `ideas = []` until AI returns.
- `buildDigest(plan, today): PlanDigest` → compact object for the assistant: `{ eventType, daysToEvent, guestCount, currency, totalBudgetMinor, budget: [{categoryId, plannedMinor, actualMinor}], upcoming: [{title, dueDate}] (≤ 8 soonest not-done), overdueCount, vendorStatusCounts }`. It contains no user-authored free text, which keeps the digest injection-free.

## 6. AI layer

Full prompts and schemas: **`PROMPT_CONTRACTS.md`**. Implementation rules:

### 6.1 `gemini-client.ts`
- One module wraps `@google/genai`. Exposes `generateJson<T>({ system, user, schema, zodSchema, maxOutputTokens, signal })`.
- Reads env through `server/env.ts` (zod-validated: `GEMINI_API_KEY?`, `GEMINI_MODEL`, `AI_ENABLED`, `RATE_LIMIT_PER_MIN`, `LOG_LEVEL`). If key missing or `AI_ENABLED=false` → throw `AiUnavailableError`.
- Timeout via `AbortController` (15 000 ms). Retry **once** on 429/5xx/timeout with 300–800 ms jitter. Never retry on 4xx validation errors.
- Parse `response.text` → `JSON.parse` in try/catch → `zodSchema.safeParse`. Any failure → `AiOutputError`.
- Safety: set conservative `temperature` (ideas ≈ 0.9, assistant ≈ 0.5) and `maxOutputTokens` (ideas 2 000, assistant 700). Do **not** enable tools/grounding/code execution.

### 6.2 `ideas-service.ts`
`getIdeas(request)` → sanitize inputs → cache lookup → build prompt → `generateJson` → `output-guard` → return `{ ideas, source: 'ai' | 'fallback', notice? }`. Any `AiUnavailableError | AiOutputError | timeout` → `fallback.ts` selects curated ideas. Cache key = `sha256(normalizedBriefFields + refine + excludeTitles)`; LRU size 100, TTL 10 minutes; only successful AI responses are cached.

### 6.3 `assist-service.ts`
`ask({ message, history, digest, briefLite })` → sanitize → build prompt → `generateJson` → `output-guard` → `{ reply, inScope, suggestedTasks }`. On failure return a friendly deterministic reply (`"I can't reach the AI helper right now. Your plan is saved — try again in a moment."`) with HTTP 200 and `source: 'fallback'` so the UI stays calm.

### 6.4 `sanitize.ts`
- Unicode-normalize (NFKC), strip control characters and zero-width/bidi override characters (`\u200B-\u200F`, `\u202A-\u202E`, `\u2066-\u2069`), collapse whitespace, trim, hard-truncate to field limit.
- Neutralize delimiter forgery: remove/replace the literal tags used in prompts (`<user_input>`, `</user_input>`, `<plan_context>`…) from user text.
- Export `sanitizeText(s, max)` and `sanitizeBrief(brief)`.

### 6.5 `output-guard.ts`
Post-validation on every free-text field produced by the model: reject (→ fallback for ideas; replace with safe message for assistant) if text matches any of: URL patterns (`https?://`, `www.`, common TLD patterns), email, phone-like digit runs (≥ 8 digits with separators), currency amounts with symbols/codes (`₹|$|€|£|\bINR\b|\bUSD\b|\d+\s?(rs|rupees|dollars)`), or the system-prompt canary string. Also enforce length limits and strip control characters. Unit-test with the cases in `PROMPT_CONTRACTS.md §5`.

## 7. API contracts (`src/app/api/**`)

Shared helpers in `server/http.ts`: `jsonResponse`, `errorResponse(status, code)`, `readJsonBody(req, maxBytes)`, `getClientKey(req)`. All responses carry `Cache-Control: no-store` and `X-Request-Id`.

| Endpoint | Request (zod) | Success | Errors |
|---|---|---|---|
| `POST /api/ideas` | `{ brief: EventBrief, refine?: Refine, excludeTitles?: string[≤20, each ≤80], count?: int 6–10 }` — body ≤ 8 KB | `200 { ideas: Idea[], source: 'ai'\|'fallback', notice?: string }` | `400 invalid_request` · `413 too_large` · `415 unsupported_media_type` · `429 rate_limited` (+`Retry-After`) · `500 internal` |
| `POST /api/assist` | `{ message: string 1–1000, history: {role:'user'\|'assistant', text ≤1000}[≤10], digest: PlanDigest, brief: BriefLite }` — body ≤ 16 KB | `200 { reply, inScope, suggestedTasks: {title ≤80, weeksBeforeEvent: int −4..60}[≤5], source }` | same set |
| `GET /api/health` | — | `200 { status: 'ok', aiConfigured: boolean }` | — |

`Refine = 'cheaper' | 'more-premium' | 'more-traditional' | 'more-modern' | 'more-eco-friendly' | 'kid-friendly' | 'lower-effort'`.
`BriefLite` = brief without `title` (title isn't needed by the model; minimizing data sent).
Only `POST` is allowed on AI routes; other methods → `405`. Reject non-`application/json` content type (`415`).

**Error format:** `{ error: { code: string, message: string } }` — messages are generic and human-friendly; never include stack, library errors, prompts, or keys.

**Rate limit (`rate-limit.ts`):** token bucket, default 20 requests/min per client key on AI routes, burst 20, `Map` with max 10 000 keys and periodic eviction. Client key = first IP in `x-forwarded-for` (Cloud Run sets it) else `'unknown'`. Document in `DECISIONS.md` that limits are per-instance and Cloud Run `--max-instances` is capped (e.g., 3) to bound abuse and cost.

**Logging (`logger.ts`):** one JSON line per request: `{ ts, level, requestId, route, status, latencyMs, aiOutcome }`. Never log bodies, free text, or headers.

## 8. Frontend implementation

### 8.1 State & persistence
- `PlanProvider` holds `Plan | null` in `useReducer`. Actions: `PLAN_CREATED`, `BUDGET_EDITED`, `BUDGET_RESET`, `MILESTONE_TOGGLED|EDITED|ADDED|DELETED`, `VENDOR_STATUS_SET`, `VENDOR_CHECK_TOGGLED`, `VENDOR_NOTES_SET`, `IDEAS_SET`, `IDEA_PINNED|UNPINNED`, `TASKS_ADDED_FROM_ASSISTANT`, `PLAN_CLEARED`. Reducer is pure and unit-tested.
- `plan-store.ts`: `load()`: read key `jashn.plan.v1` in try/catch → `JSON.parse` → size check (≤ 1 MB) → `migrate()` → `PlanSchema.safeParse`; failure → return `{ status: 'corrupt' }` and show a dismissible notice (never crash). `save()` debounced 300 ms; storage errors (quota/private mode) show a non-blocking notice and the app keeps working in memory.
- Hydration: render a skeleton until `useEffect` loads storage to avoid SSR/client mismatch.

### 8.2 Pages
| Route | Content |
|---|---|
| `/` | Hero (h1, one-sentence value, primary CTA), three-step "how it works", the four pillars, privacy note. If a plan exists show "Continue your plan". |
| `/plan/new` | `BriefWizard` — 3 steps (Basics · Style & priorities · Constraints & review). Step 3 shows a read-only review list before "Create my plan". |
| `/plan` | Overview: countdown (days to go), budget snapshot, next 5 milestones, vendor progress, pinned ideas, "Compressed plan" notice if applicable. |
| `/plan/budget` | Editable table + chart + totals + per-guest cost + reset. |
| `/plan/timeline` | Grouped milestones (by phase), progress, add/edit/delete, run-of-show, ICS export. |
| `/plan/vendors` | Category cards: status select, questions list, contract checkboxes, deposit date, notes. |
| `/plan/ideas` | Refine controls (radio group or select + "Regenerate"), idea cards, pin buttons, status/notice region. |
| `/plan/assistant` | `role="log"` conversation, textarea with label, send button, suggested starter questions, suggested-task "Add to timeline" buttons. |
| `/plan/print` | Linear, print-optimized plan. `@media print` hides nav/buttons. Auto-opens print dialog only on explicit button press. |

If no plan exists, any `/plan/*` route redirects to `/plan/new` with a message.

### 8.3 Design system (`globals.css` tokens)
- Tokens: `--color-bg`, `--color-surface`, `--color-text`, `--color-text-muted`, `--color-primary`, `--color-primary-contrast`, `--color-accent`, `--color-danger`, `--color-warning`, `--color-success`, `--color-focus`, spacing scale `--space-1…8`, radius, font sizes with `clamp()`.
- Palette: warm, celebratory but restrained (e.g., deep indigo primary, saffron accent, soft ivory background). **Compute and record contrast ratios** for every text/background pair in `docs/ARCHITECTURE.md`; all ≥ 4.5:1 (UI components/large text ≥ 3:1) in both themes.
- System font stack (no web-font downloads). Base font ≥ 16 px; line-height ≥ 1.5. Minimum target size 44×44 px for primary controls (24×24 px absolute minimum).
- Focus: `:focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px; }`. Never remove outlines.
- `@media (prefers-reduced-motion: reduce)` disables transitions/animations. `@media (prefers-color-scheme: dark)` redefines tokens. `@media print` rules.

### 8.4 Accessibility implementation details
- `layout.tsx`: `<html lang="en">`, `<SkipLink href="#main">`, `<header>`, `<nav aria-label="Primary">`, `<main id="main" tabIndex={-1}>`, `<footer>` with privacy note.
- On route change, move focus to `<h1>` (or `main`) and update `document.title` (`"Budget · Jashn"`). Implement in a small `RouteAnnouncer` component with a polite live region.
- Forms: `Field` component renders `<label for>`, hint (`aria-describedby`), error (`aria-describedby` + `aria-invalid`). `ErrorSummary` has `role="alert"` + `tabIndex={-1}` and receives focus on failed submit; each error is an `<a href="#field-id">`.
- Tables: real `<table>` with `<caption>`, `<th scope>`; editable cells are inputs with explicit labels (e.g., "Planned amount for Venue").
- Chart: SVG with `role="img"` + `aria-labelledby`, plus the data table directly beneath (not hidden). No information by color alone — use patterns/labels.
- Dialogs: native `<dialog>` via `showModal()`; focus returns to the trigger on close; Escape closes.
- Live regions: single `LiveRegion` component (`aria-live="polite"`, `aria-atomic="true"`) used for save status, progress, AI loading/finished, and new assistant messages.
- Status/priority badges include text (e.g., "Over budget", "Overdue") and an icon with `aria-hidden`.
- Write `docs/A11Y_MANUAL_CHECKLIST.md` (keyboard path per route, zoom 200%, 320 px reflow, high-contrast/forced-colors check, screen reader smoke test steps for VoiceOver/NVDA) and tick it with notes in the verification report.

### 8.5 Performance implementation
- Server Components for static pages (`/`, layouts); client components only where state/interaction is needed.
- Code-split heavy routes (`/plan/assistant`, `/plan/print`) with `next/dynamic` only if bundle budget requires it.
- No images except an inline SVG logo/favicon. No web fonts. No third-party scripts.
- Memoize expensive derived data (`useMemo` for `summarizeBudget`) only where profiling or obviously repeated work justifies it.
- `next.config.ts`: `output: 'standalone'`, `poweredByHeader: false`, `reactStrictMode: true`, compression on.

## 9. Security implementation

| Control | Implementation |
|---|---|
| **CSP** | `middleware.ts` generates a per-request nonce; header: `default-src 'self'; script-src 'self' 'nonce-<n>' 'strict-dynamic'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`. Development may add `'unsafe-eval'`; production must not. If Next.js requires an inline-style exception, add the narrowest one and record it in `DECISIONS.md`. |
| **Other headers** | `Strict-Transport-Security: max-age=63072000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`, `Cross-Origin-Opener-Policy: same-origin`, `X-Frame-Options: DENY` (legacy). |
| **Input validation** | zod on every boundary; strict objects (`.strict()`) so unknown keys are rejected; max lengths; enum whitelists. |
| **Body limits** | Read body as text with a byte cap (8–16 KB) before parsing JSON; reject early with 413. |
| **Output encoding** | React escapes by default; no raw HTML; assistant text is rendered with CSS `white-space: pre-wrap`. |
| **Prompt injection** | See `PROMPT_CONTRACTS.md`. Delimiters, schema-constrained output, no tools, scope guard, output guard, canary string, tests. |
| **Resource abuse** | Rate limit, `maxOutputTokens`, history cap, timeouts, capped Cloud Run instances. |
| **Secrets** | `.env.local` only; `.env.example` has placeholders; Cloud Run uses Secret Manager or env vars; CI has secret-scan step (`gitleaks` if available, otherwise a grep for `AIza` and `-----BEGIN`). |
| **Dependencies** | Pinned lockfile, `npm audit --omit=dev --audit-level=high` in verify, Dependabot config (`.github/dependabot.yml`). |
| **Client storage** | Only the plan JSON; no tokens. Validate on load; size cap; "Clear my data" control. |
| **Error handling** | `error.tsx` + route `try/catch`; generic messages; request id shown to user for support. |
| **Container** | Multi-stage build, `node:*-alpine` or distroless, runs as non-root, no dev dependencies, `HEALTHCHECK`. |

## 10. Phases (execute in order)

Each phase lists tasks and its **Done when**. After each phase run `npm run verify` and commit.

### Phase 0 — Scaffold & hygiene
1. Create Next.js TypeScript app in repo root (App Router, `src/` dir, no Tailwind, ESLint on). Remove boilerplate.
2. Configure `tsconfig` strict flags, ESLint (`next`, `jsx-a11y/recommended`, complexity ≤ 10, `max-lines` 300, `max-lines-per-function` 40, `no-explicit-any`), Prettier, Vitest (jsdom, coverage thresholds), Playwright (chromium, webServer = `npm run build && npm run start` in CI, `npm run dev` locally).
3. Scripts in `package.json`: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:coverage`, `test:e2e`, `audit:prod`, `verify` (= `lint && typecheck && test:coverage && build && audit:prod`).
4. Add `.gitignore`, `.dockerignore`, `.env.example`, `LICENSE`, `README` skeleton, `.github/workflows/ci.yml`, `.github/dependabot.yml`, empty `docs/DECISIONS.md` with header.
5. Copy the kit docs into `docs/` unchanged.
**Done when:** `npm run verify` passes on an empty-but-configured project; CI file valid.

### Phase 1 — Domain core (tests first)
1. `schemas.ts`, `types.ts`, `constants.ts`.
2. `money.ts` + tests (incl. `fast-check` for `distribute`).
3. `dates.ts` + tests (leap, DST via TZ env, boundaries).
4. `data/*` templates + data-completeness tests (weights sum to 100, ≥5 questions, no URLs/brands, ids unique).
5. `budget.ts`, `timeline.ts`, `checklist.ts`, `ics.ts`, `plan.ts`, `digest.ts` + tests.
**Done when:** domain coverage ≥ 90% lines / 85% branches; property tests green; zero imports of `react`/`next` in `lib/domain`.

### Phase 2 — Persistence & state
1. `plan-store.ts`, `migrations.ts`, reducer, `PlanProvider`.
2. Tests: corrupt JSON, wrong version, oversized payload, quota error, reducer transitions.
**Done when:** persistence tests green; app survives garbage in `localStorage`.

### Phase 3 — AI services & API
1. `server/*` helpers (env, http, rate-limit, lru-cache, logger, request-id) + tests.
2. `ai/sanitize.ts`, `output-guard.ts`, `fallback.ts` (+ `fallback-ideas.ts` data: ≥ 12 ideas per event type) + tests.
3. `gemini-client.ts`, `ideas-service.ts`, `assist-service.ts` + tests with mocked client (success, malformed JSON, timeout, quota, missing key, injection cases).
4. Route handlers `ideas`, `assist`, `health` + API tests (400/405/413/415/429/200/fallback).
5. `middleware.ts` + header tests.
**Done when:** the whole API works offline with mocks; with a real key in `.env.local`, a manual call to `/api/ideas` returns valid ideas (record sample output in `VERIFICATION_REPORT.md`, redacted).

### Phase 4 — UI foundations & wizard
1. Design tokens, `globals.css`, layout, skip link, nav, footer, `RouteAnnouncer`, `LiveRegion`.
2. `components/ui/*` with component tests for Field/ErrorSummary/Dialog.
3. Landing page; `BriefWizard` with 3 steps; submit → `createPlan` → navigate to `/plan`.
**Done when:** wizard completes by keyboard only; validation errors accessible; axe = 0 on `/` and `/plan/new`.

### Phase 5 — Plan views
1. Overview, Budget (table+chart), Timeline (+ run-of-show), Vendors.
2. Ideas panel (fetch, loading, refine, pin, fallback notice) and Assistant chat (log region, suggested tasks).
3. Export menu: ICS, JSON export/import, print view, clear data (dialog).
**Done when:** every FR marked **M** in PRD §5 is demonstrably working in the browser.

### Phase 6 — Hardening
1. Run the security checklist (`DOD.md §Security`), fix gaps; verify headers on the production build.
2. Run Lighthouse (mobile) and fix to targets; check bundle sizes from `next build` output.
3. Complete `A11Y_MANUAL_CHECKLIST.md` and fix findings; verify 200% zoom and 320 px.
**Done when:** `DOD.md` Security, Accessibility and Efficiency gates are all green.

### Phase 7 — Testing completion
1. Fill gaps until coverage targets hold; add component tests for each interactive view.
2. Playwright: happy path ×3 event types, keyboard-only path, AI-down fallback path, corrupt-storage path, mobile viewport, axe on every route in light/dark.
3. Run unit tests under two `TZ` values.
**Done when:** `npm run test:coverage` and `npm run test:e2e` green; thresholds enforced.

### Phase 8 — Deployment & docs
1. `Dockerfile` (multi-stage, standalone output, non-root, `HEALTHCHECK`), build and run locally.
2. Deploy to Cloud Run:
   ```
   gcloud run deploy jashn --source . --region <region> --allow-unauthenticated \
     --max-instances 3 --memory 512Mi --cpu 1 \
     --set-env-vars GEMINI_MODEL=<model>,AI_ENABLED=true \
     --set-secrets GEMINI_API_KEY=<secret-name>:latest
   ```
   (If the human has not provided GCP access, produce the exact commands in `README.md` and mark the live-URL item as pending in the report.)
3. `README.md` (see §11), `ARCHITECTURE.md` (diagram, layer rules, contrast table, decisions), final `DECISIONS.md`.
**Done when:** container runs and `/api/health` is 200; docs complete.

### Phase 9 — Final verification & submission kit
1. Run every command in `DOD.md §Evidence` and paste summarized results into `docs/VERIFICATION_REPORT.md`.
2. Re-read `EVAL_STRATEGY.md`; fix any row that lacks evidence.
3. Fill `SUBMISSION_KIT.md` placeholders (live URL, repo URL, screenshots).
**Done when:** all `DOD.md` boxes checked.

## 11. README requirements (judges read this first)

Sections, in order: one-paragraph pitch + live demo link · screenshots (≤ 3, compressed) · features mapped to the problem statement (budget, timeline, vendors, ideas, assistant) · **how AI is used and how it is kept safe** · architecture diagram (ASCII or Mermaid) · quick start (`npm ci`, `.env.local`, `npm run dev`; works without a key) · scripts table · testing summary with coverage numbers · accessibility summary · security summary · performance numbers · deployment instructions · project structure · limitations and roadmap · license.

## 12. `.env.example`

```
# Server-only. Never expose to the browser.
GEMINI_API_KEY=
# Verify the currently available model name in the official Gemini docs.
GEMINI_MODEL=gemini-2.5-flash
AI_ENABLED=true
RATE_LIMIT_PER_MIN=20
LOG_LEVEL=info
```

## 13. CI (`.github/workflows/ci.yml`)

Jobs on push/PR: checkout → setup Node (active LTS) with npm cache → `npm ci` → `npm run lint` → `npm run typecheck` → `TZ=Asia/Kolkata npm run test:coverage` → `TZ=America/New_York npm run test` → `npm run build` → `npm run audit:prod` → install Playwright chromium → `npm run test:e2e` → upload coverage/report artifacts. Add secret-scan step. Keep the workflow under 80 lines.
