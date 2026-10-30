# TEST PLAN — Jashn

Goal: prove every **Must** requirement in `PRD.md` works, stays safe, and stays accessible. Tests must run **offline with no API key** (Gemini is always mocked).

---

## 1. Test pyramid

| Layer | Tool | Scope | Target |
|---|---|---|---|
| Unit | Vitest | `lib/domain`, `lib/ai` (sanitize, guard, services with mocked client), `lib/server`, `lib/storage`, reducer | ≥ 90% lines / ≥ 85% branches in `lib/domain`; ≥ 80% overall |
| Property | fast-check (inside Vitest) | money, budget, timeline, ICS invariants | ≥ 200 runs per property |
| Component | Testing Library + jest-dom + user-event | wizard, budget table, timeline list, vendor list, ideas panel, assistant chat, dialog, error summary | every interactive component has ≥ 1 behaviour test |
| API integration | Vitest calling route handlers directly with `Request` objects | `/api/ideas`, `/api/assist`, `/api/health`, `middleware` headers | every status code path covered |
| E2E | Playwright (chromium; plus one mobile viewport project) | full journeys | see §5 |
| Accessibility | `@axe-core/playwright` + manual checklist | every route × light/dark × desktop/mobile | 0 violations |

## 2. Scripts & thresholds

- `npm test` → `vitest run`
- `npm run test:coverage` → `vitest run --coverage` with thresholds in `vitest.config.ts`:
  `lines 80, functions 80, branches 75, statements 80` globally and a **per-path override** for `src/lib/domain/**` of `lines 90, branches 85`.
- `npm run test:e2e` → `playwright test`.
- Run unit tests under two time zones: `TZ=Asia/Kolkata` and `TZ=America/New_York`.

## 3. Unit & property test catalogue

### 3.1 Money (`money.test.ts`)
- `toMinor`: 0.01, 1, 1234.56, boundary max; rejects NaN, Infinity, negative, >2 decimals, above cap.
- `formatMoney`: INR/USD/EUR for `en-IN`, `en-US`, `de-DE` — output contains the right symbol/grouping (assert with `Intl` rather than hard-coded strings where locale data may vary).
- **Property:** for any `total ≥ 0` and non-negative weights with positive sum, `sum(distribute(total, weights)) === total`, every part ≥ 0, parts are monotone in weights (a larger weight never gets fewer units than a smaller weight, tolerance 1 unit).

### 3.2 Budget (`budget.test.ts`)
- Each event type: weights sum to 100, ids unique, contingency present.
- No priorities → equals base percentages (within rounding).
- One/two/three priorities → prioritized lines gain share; contingency unchanged; no line < 1%.
- Duplicate/invalid priorities rejected by schema (not by budget code).
- **Property:** for random valid briefs: `sum(planned) === totalBudgetMinor`; contingency ≥ floor(5% total); deterministic (same input → deep-equal output).
- `summarizeBudget`: over-allocation, remaining, over-budget lines, per-guest cost; guestCount = 1 (no divide-by-zero issues).
- Reducer edits: editing `plannedMinor` updates totals; negative edits rejected.

### 3.3 Dates & timeline (`dates.test.ts`, `timeline.test.ts`)
- `parseISODate` rejects `2026-02-30`, `2026-13-01`, `26-1-1`, timestamps; accepts `2028-02-29`; rejects `2027-02-29`.
- `addDays` across month/year/leap boundaries; DST dates (2026-03-08 US, 2026-10-25 EU) produce exact day steps.
- Full-horizon wedding: first milestone date = event − 52 weeks; event-day milestone = event date; wrap-up after event.
- **Compression:** 3-week wedding → `compressed: true` on pre-event items; due dates ≥ today; non-decreasing; first item today or later; wrap-up not compressed.
- Event today → no crash, all pre-event items today, flagged.
- Past dates rejected by schema (not timeline code).
- **Property:** for random event dates (0–1100 days ahead) the output is sorted by `dueDate`, every `dueDate ≥ today` for pre-event items, and count equals template length.
- `isOverdue` semantics with `done` true/false.

### 3.4 Checklist & data (`checklist.test.ts`, `data.test.ts`)
- Every category has 5–8 questions and 4–6 contract checks; unique ids; no strings matching URL/phone/currency/brand-like patterns (reuse output-guard regexes).
- Adapters: dietary → catering gets dietary questions; accessibility → venue gets access questions; outdoor → weather contingency; kids → child-safety; community → safety always includes "confirm with your local authority".
- Adapters are idempotent (applying twice does not duplicate questions).

### 3.5 ICS (`ics.test.ts`)
- Starts with `BEGIN:VCALENDAR`, ends with `END:VCALENDAR\r\n`; every line CRLF-terminated; no line > 75 octets (fold check, including multibyte characters).
- Escapes `, ; \ \n` in summaries; completed milestones omitted; unique UIDs; valid `DTSTART;VALUE=DATE:YYYYMMDD`.
- **Property:** random titles (including emoji/unicode) never produce unfolded >75-octet lines or bare LF.

### 3.6 Schemas (`schemas.test.ts`)
- Boundary tests for each FR-1.2 rule (just inside / just outside).
- `.strict()` rejects unknown keys. Wrong enum values rejected. `priorities` ≤ 3, unique, and valid for the event type.
- `PlanSchema` round-trips a generated plan.

### 3.7 Sanitize & output guard (`sanitize.test.ts`, `output-guard.test.ts`)
- Control characters, zero-width, bidi overrides removed; NFKC applied; whitespace collapsed; truncation; delimiter-tag forgery neutralized (case-insensitive, with spaces/entities attempts).
- Output guard rejects URL/email/phone/currency/canary variants and accepts normal prose ("Plan for 150 guests in March" must pass; "150 guests" is not a phone number; "5 tables" is fine).
- Table-driven cases from `PROMPT_CONTRACTS.md §5`.

### 3.8 AI services (`ideas-service.test.ts`, `assist-service.test.ts`)
Mocked `generateJson` returns / throws:
- valid response → `source: 'ai'`, ids assigned, cached on second call (mock called once).
- malformed JSON, extra keys, too few ideas, invalid category id, URL in description, canary in text → fallback.
- timeout (abort), 429, 5xx → one retry then fallback; 4xx → no retry; missing key → fallback with notice.
- cache: different `refine` → different key; failed responses not cached; TTL expiry (fake timers).
- Assistant: off-topic mock → `inScope=false` and tasks forced empty; guard rejection → safe reply; history truncated to 10; prompt builder places free text only inside `<user_input>`/`<conversation>` (string assertions).

### 3.9 Server helpers (`rate-limit.test.ts`, `lru-cache.test.ts`, `http.test.ts`, `env.test.ts`)
- Token bucket: allows N, blocks N+1, refills over time (fake timers), separate keys independent, eviction at max keys.
- LRU: capacity eviction order, TTL expiry, get refreshes recency.
- `readJsonBody`: rejects over-limit (413), invalid JSON (400), wrong content type (415).
- `env`: defaults, invalid values rejected with readable error, missing key allowed (AI disabled).

### 3.10 Storage & reducer (`plan-store.test.ts`, `plan-reducer.test.ts`)
- Load: missing key, corrupt JSON, wrong `schemaVersion`, oversized payload, schema-invalid payload → `{status}` outcomes; never throws.
- Save: quota error handled; debounce behaviour.
- Migration function: v1 → v1 identity (placeholder tests for future versions are **not** allowed; only test what exists).
- Reducer: every action transition; unknown action rejected by exhaustiveness (TypeScript `never` check).

## 4. Component & API tests

### 4.1 Component tests (jsdom)
| Component | Behaviours |
|---|---|
| `BriefWizard` | Next disabled/blocked with errors; error summary receives focus and links to fields; step labels announced; back preserves entries; birthday-only field appears only for birthday; final submit calls `createPlan` once |
| `BudgetTable` | Editing planned/actual updates totals; over-budget text badge visible; reset requires dialog confirmation; inputs have accessible names |
| `BudgetChart` | Renders `role="img"` with label; table equivalent present |
| `TimelineList` | Toggle done updates progress text and live region; add/edit/delete; overdue flagged with text; sorted |
| `VendorList` | Status select changes; checks toggle; notes edit; progress summary |
| `IdeasPanel` | Loading `role="status"`; success renders cards with "AI-generated suggestion" label; fallback notice shown; pin/unpin; refine triggers request with right option (mock `fetch`) |
| `AssistantChat` | Sends message, shows reply in `role="log"`, input keeps focus, disabled state while pending, add-suggested-task adds milestone |
| `Dialog` | Opens/closes; focus restored; Escape closes |
| `ErrorSummary` | Focus on mount; link targets exist |

### 4.2 API tests
| Case | Expectation |
|---|---|
| `POST /api/ideas` valid | 200, schema-valid, `X-Request-Id`, `Cache-Control: no-store` |
| invalid body / unknown keys | 400 `invalid_request`, no stack, no echo of input |
| body > limit | 413 |
| wrong content type | 415 |
| `GET /api/ideas` | 405 with `Allow: POST` |
| rate limit exceeded | 429 + `Retry-After` |
| model failure | 200 with `source: 'fallback'` |
| `POST /api/assist` equivalents | same matrix + injection cases return 200 with safe shape |
| `GET /api/health` | 200 `{status:'ok', aiConfigured}`; no secrets |
| Security headers (via `middleware`) | CSP contains nonce and `frame-ancestors 'none'`; HSTS, nosniff, referrer-policy, permissions-policy present; CSP has no `unsafe-eval` in production mode |
| Logging | Log lines contain no body text (spy on logger) |

## 5. End-to-end journeys (Playwright)

1. **Wedding happy path:** landing → wizard (keyboard + mouse variants) → plan overview → budget edit → timeline tick → vendor status → ideas load (mock route returns AI ideas) → pin → export ICS download is non-empty and starts with `BEGIN:VCALENDAR`.
2. **Birthday path:** compressed timeline notice for a date 3 weeks out; kid-friendly refine request sent.
3. **Community path:** safety category present with "confirm with your local authority"; assistant suggests tasks and one is added.
4. **AI down:** mock `/api/ideas` and `/api/assist` failing → fallback notice visible; plan fully usable.
5. **Corrupt storage:** pre-seed `localStorage` with garbage → app shows notice and starts fresh; no console errors.
6. **Persistence & clear:** reload retains plan; "Clear my data" dialog clears and redirects.
7. **Keyboard only:** complete the wizard and one task per page without a pointer; focus order sensible; visible focus indicator on every stop; skip link works.
8. **Mobile viewport (Pixel 5):** no horizontal scroll at 320–390 px; primary actions reachable.
9. **Print view:** `/plan/print` renders all four sections and hides navigation under `print` media emulation.
10. **No console errors/warnings** and **no failed network requests** in any journey (assert via listeners).

## 6. Accessibility testing

### 6.1 Automated (`tests/e2e/a11y.spec.ts`)
For each route in `/`, `/plan/new`, `/plan`, `/plan/budget`, `/plan/timeline`, `/plan/vendors`, `/plan/ideas`, `/plan/assistant`, `/plan/print`, `/404` (seeded with a fixture plan):
run axe with tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice` in **light**, **dark** (`colorScheme` emulation) and **mobile**; fail on **any** violation. Also run once with `forcedColors: 'active'` and `reducedMotion: 'reduce'` and assert the page renders and remains operable.

### 6.2 Manual checklist (`docs/A11Y_MANUAL_CHECKLIST.md`)
Record pass/fail + notes for: keyboard-only completion of each route; visible focus; skip link; heading outline per page; landmarks; form labels/errors; live-region announcements (save, progress, AI loaded, new assistant message); 200% and 400% zoom; 320 px reflow; Windows High Contrast/forced colors; screen-reader smoke test (NVDA or VoiceOver) on wizard and budget table; color-contrast spot checks; touch target sizes.

### 6.3 Lighthouse
Run mobile Lighthouse on `/`, `/plan/new`, `/plan` (via `npx lighthouse` or Chrome DevTools). Record scores in the verification report.

## 7. Performance & efficiency checks
- `next build` output: record first-load JS per route; assert budgets from `DOD.md`.
- A unit benchmark (simple timing assertion with generous margin) that `createPlan` completes in < 50 ms for a 5 000-guest wedding.
- API test with fake timers verifying the single retry and 15 s timeout path do not hang.

## 8. Fixtures & mocks (`tests/fixtures`)
- `briefs.ts`: valid brief factory per event type + `makeBrief(overrides)`; boundary-case briefs.
- `gemini-mocks.ts`: `mockGenerateJson.success(ideas)`, `.malformed()`, `.timeout()`, `.quota()`, `.withUrl()`, `.withCanary()`.
- `injection-cases.ts`: the list in `PROMPT_CONTRACTS.md §5.1`.
- Deterministic `idGen` and fixed `now` helpers. No test may depend on the real clock, network, or randomness.

## 9. Quality rules for tests
- Descriptive names: `it('compresses the timeline when the event is closer than the horizon')`.
- Arrange–Act–Assert; one behaviour per test; no logic in tests beyond data tables.
- No snapshots of large DOM trees; assert on roles, names, and text (`getByRole`, `getByLabelText`).
- No `test.skip`/`it.only`/`xit` in the final repo (lint rule).
- Flake policy: Playwright `retries: 0` locally, `1` in CI; investigate any retry.
