# DEFINITION OF DONE — Jashn

Nothing is "done" until the relevant gates below pass **with evidence** (command output, test name, or file path).
Final evidence is summarized in `docs/VERIFICATION_REPORT.md`. This file has highest precedence in the kit.

Legend: `[ ]` = unchecked. Check a box only after verifying it.

---

## A. Task-level DoD (applies to every task/commit)

- [x] Implements the referenced PRD requirement ID(s); acceptance criteria demonstrably met.
- [x] Tests written first (domain) or alongside (UI/API); new code covered.
- [x] `npm run verify` passes (lint, typecheck, tests with coverage, build, prod audit).
- [x] No `TODO`/`FIXME`/commented-out code/`console.log`/`any`/`@ts-ignore`.
- [x] File ≤ 300 lines, function ≤ 40 lines, complexity ≤ 10.
- [x] Public functions in `src/lib/**` have JSDoc explaining intent.
- [x] Inputs validated; errors handled; no secrets or PII logged.
- [x] Accessible by keyboard with visible focus; labels/roles correct (UI tasks).
- [x] Conventional Commit message; commit is small and focused.
- [x] Ambiguities resolved and logged in `docs/DECISIONS.md`.

---

## B. Gate 1 — Problem Statement Alignment (Must)

- [x] Wedding, birthday and community event types each produce a complete plan.
- [x] **Budget:** allocation, editing, actuals, over-budget flags, per-guest cost (FR-2.x).
- [x] **Timeline:** backward-planned milestones, compression, run-of-show, ICS (FR-3.x).
- [x] **Vendor checklist:** per-category questions, contract checks, status workflow, constraint adapters (FR-4.x).
- [x] **Personalized ideas:** Gemini-powered, schema-validated, refinable, pinnable, with fallback (FR-5.x).
- [x] **Planning assistant:** context-grounded Q&A with scope guard and suggested tasks (FR-6.x).
- [x] Persistence, export, print, clear-data, privacy note (FR-7.x).
- [x] Every **Must** in `PRD.md §5` has at least one automated test referencing its ID in the test name or a comment.
- [x] README opens by stating the problem and mapping features to the four pillars.
- [x] The AI is meaningfully used (ideas + assistant) and visibly personalized to the brief.

## C. Gate 2 — Code Quality (High)

- [x] Layout matches `IMPLEMENTATION.md §3`; dependency direction respected (`lib/domain` has no React/Next imports — verified by an ESLint `no-restricted-imports` rule).
- [x] TypeScript strict flags on; `tsc --noEmit` = 0 errors.
- [x] ESLint = 0 errors **and** 0 warnings (`--max-warnings 0`); Prettier check passes.
- [x] No duplicated logic (shared helpers instead); constants centralised.
- [x] Zod schemas are the single source of truth for types.
- [x] Naming consistent; no dead code or unused exports (`ts-prune`-style check or manual review recorded).
- [x] `docs/ARCHITECTURE.md` explains layers, data flow, and key decisions (≤ 2 pages).
- [x] `docs/DECISIONS.md` has an entry for every non-obvious choice (≥ 8 entries expected).
- [ ] README quick start works from a clean clone: `npm ci && npm run dev` (verified in a fresh directory).

## D. Gate 3 — Security (High)

- [x] All API inputs validated with strict zod schemas; unknown keys rejected.
- [x] Body-size limits enforced (413), content-type enforced (415), methods restricted (405).
- [x] Rate limiting active on AI routes (429 + `Retry-After`) and tested.
- [x] `GEMINI_API_KEY` is server-only: not in client bundle (`grep -r "GEMINI_API_KEY" .next/static` returns nothing), not logged, not returned.
- [x] No secrets in git history (`git log -p | grep -E "AIza|BEGIN (RSA|PRIVATE)"` returns nothing; secret scan step in CI).
- [x] CSP with per-request nonce, `frame-ancestors 'none'`, `object-src 'none'`, no `unsafe-eval` in production; verified by a test on the production build or middleware unit test.
- [x] HSTS, `nosniff`, Referrer-Policy, Permissions-Policy, COOP headers present (tested).
- [x] No `dangerouslySetInnerHTML`, `eval`, `new Function`, `innerHTML` (ESLint rule + grep check).
- [x] Prompt-injection defenses implemented and the full test set in `PROMPT_CONTRACTS.md §5` passes.
- [x] Output guard blocks URLs/emails/phones/prices/canary from model output (tested).
- [x] LLM resource bounds: token cap, 15 s timeout, ≤ 1 retry, history cap, cache.
- [x] Error responses are generic (no stack, no internals) — tested.
- [x] Logs contain no bodies/free text/headers — tested.
- [x] `npm audit --omit=dev --audit-level=high` → 0 findings; Dependabot config present.
- [x] Docker image runs as non-root; no dev dependencies; no secrets baked in.
- [x] Privacy disclosure visible; "Clear my data" works.
- [x] `docs/ARCHITECTURE.md` includes a short threat model (assets, threats, mitigations) mapped to OWASP Top 10 and LLM-specific risks (prompt injection, insecure output handling, excessive resource use, sensitive data disclosure, over-reliance).

## E. Gate 4 — Testing (Medium)

- [x] `npm run test:coverage` passes; **thresholds enforced** in config: global lines/functions/statements ≥ 80, branches ≥ 75; `src/lib/domain/**` lines ≥ 90, branches ≥ 85.
- [x] Property tests exist for money, budget, timeline, ICS (≥ 200 runs each).
- [x] Component tests exist for every interactive component listed in `TEST_PLAN.md §4.1`.
- [x] API tests cover every status path in `TEST_PLAN.md §4.2`.
- [x] Playwright journeys 1–10 in `TEST_PLAN.md §5` pass (`npm run test:e2e`).
- [x] Tests pass under `TZ=Asia/Kolkata` **and** `TZ=America/New_York`.
- [x] Tests run offline without `GEMINI_API_KEY`.
- [x] No `.only`/`.skip`; no network or real-clock dependence.
- [x] CI workflow runs lint, typecheck, tests, build, audit, e2e.

## F. Gate 5 — Accessibility (Medium)

- [x] axe-core: **0 violations** on all routes × (light, dark, mobile) (`tests/e2e/a11y.spec.ts`).
- [ ] Lighthouse accessibility = 100 on `/`, `/plan/new`, `/plan` (mobile).
- [x] Keyboard-only journey passes (E2E #7); visible focus everywhere; no keyboard traps.
- [x] Skip link, landmarks, one `h1` per page, logical heading order, `lang` set, unique page titles.
- [x] Forms: labels, hints, error summary with focus management, `aria-invalid`/`aria-describedby`.
- [x] Live regions announce: save status, progress changes, AI loading/complete, new assistant messages.
- [x] Contrast ≥ 4.5:1 (text) / 3:1 (UI, large text) in both themes; ratios documented in `ARCHITECTURE.md`.
- [x] Color never the only indicator (over-budget, overdue, status all have text).
- [x] Reflow at 320 px and 400% zoom without two-dimensional scrolling; text resizes to 200% without loss.
- [x] `prefers-reduced-motion`, `prefers-color-scheme`, and `forced-colors` respected.
- [x] Charts have adjacent data tables; dialogs trap and restore focus; Escape works.
- [x] Touch targets ≥ 24×24 px (primary controls ≥ 44×44 px).
- [x] `docs/A11Y_MANUAL_CHECKLIST.md` completed with notes, including one screen-reader smoke test.

## G. Gate 6 — Efficiency (Medium)

- [x] Deterministic plan generation is client-side: no network request occurs between "Create my plan" and the overview rendering (E2E asserts zero API calls).
- [x] `createPlan` < 50 ms for a 5 000-guest wedding (test).
- [x] `/api/ideas` identical request → served from cache (test); failed responses not cached.
- [x] Independent LLM work is parallel; payloads minimal (no title, no PII).
- [x] `next build`: first-load JS ≤ 150 KB gzip for `/`, ≤ 200 KB for each `/plan/*` route (recorded).
- [x] No web fonts, no third-party scripts, no image assets beyond inline SVG; no chart/date/state libraries.
- [ ] Lighthouse mobile performance ≥ 90; LCP < 2.5 s; CLS < 0.1; TBT low (recorded).
- [ ] Docker image < 300 MB; Cloud Run `--max-instances` capped; memory ≤ 512 Mi.
- [x] Repo is lean: `git count-objects -vH` size reported; no binaries; ≤ 3 README images each ≤ 80 KB.

## H. Gate 7 — Documentation & Delivery (Low, but required for a perfect score)

- [ ] README complete per `IMPLEMENTATION.md §11` (all sections & verified coverage/test metrics included; live link & screenshots pending Cloud Run deployment).
- [x] `ARCHITECTURE.md`, `DECISIONS.md`, `A11Y_MANUAL_CHECKLIST.md`, `VERIFICATION_REPORT.md` exist and are accurate.
- [x] `LICENSE` (MIT), `.env.example`, `.gitignore`, `.dockerignore` present and correct.
- [ ] Cloud Run deployment live (`/api/health` → 200) **or** exact deploy commands documented and the item flagged "pending human credentials".
- [ ] `SUBMISSION_KIT.md` placeholders filled (URLs, screenshots, metrics).
- [x] Final git state: clean working tree, meaningful commit history, no large files.

---

## I. Evidence — commands to run and record

Paste a concise result (pass/fail + key numbers) for each into `docs/VERIFICATION_REPORT.md`:

```bash
npm ci
npm run lint
npm run typecheck
TZ=Asia/Kolkata npm run test:coverage
TZ=America/New_York npm test
npm run build                       # record first-load JS table
npm run audit:prod
npm run test:e2e
# Secrets & bundle checks
grep -r "GEMINI_API_KEY" .next/static || echo "OK: key not in client bundle"
git log -p | grep -E "AIza|BEGIN (RSA|PRIVATE)" || echo "OK: no secrets in history"
grep -rE "dangerouslySetInnerHTML|eval\(|new Function|\.innerHTML" src || echo "OK: no unsafe sinks"
grep -rEn "TODO|FIXME|console\.log" src || echo "OK: no leftovers"
# Runtime
docker build -t jashn . && docker run --rm -p 8080:8080 -e PORT=8080 jashn   # then curl /api/health and inspect headers
curl -sI http://localhost:8080/ | grep -iE "content-security-policy|strict-transport|x-content-type|referrer-policy|permissions-policy"
git count-objects -vH
```

Plus: Lighthouse scores (3 pages), axe summary, manual a11y checklist summary, live URL and `/api/health` result.

## J. Verification report template (`docs/VERIFICATION_REPORT.md`)

```
# Verification Report
Date · commit hash · Node version · OS

| Gate | Check | Result | Evidence (command / file) |
|------|-------|--------|---------------------------|
...one row per checkbox group above...

## Metrics
Coverage (global / domain) · Tests passed (unit / component / API / e2e) · axe violations · Lighthouse (perf/a11y/bp/seo)
First-load JS per route · Docker image size · repo size

## Live AI checks (if key available)
Cases run, outcomes, redacted samples

## Known limitations / pending items
Honest list (e.g., per-instance rate limiting, Gemini quota, screen readers tested: <which>)
```

## K. Stop conditions

- **Finish** only when every box above is checked (or explicitly flagged "pending human credentials" for deployment items only).
- **Never** tick a box without evidence. If a gate cannot be met, fix the cause; do not weaken thresholds, delete tests, or suppress lint rules.
