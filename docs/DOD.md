# DEFINITION OF DONE — Jashn

Nothing is "done" until the relevant gates below pass **with evidence** (command output, test name, or file path).
Final evidence is summarized in `docs/VERIFICATION_REPORT.md`. This file has highest precedence in the kit.

Legend: `[ ]` = unchecked. Check a box only after verifying it.

---

## A. Task-level DoD (applies to every task/commit)

- [ ] Implements the referenced PRD requirement ID(s); acceptance criteria demonstrably met.
- [ ] Tests written first (domain) or alongside (UI/API); new code covered.
- [ ] `npm run verify` passes (lint, typecheck, tests with coverage, build, prod audit).
- [ ] No `TODO`/`FIXME`/commented-out code/`console.log`/`any`/`@ts-ignore`.
- [ ] File ≤ 300 lines, function ≤ 40 lines, complexity ≤ 10.
- [ ] Public functions in `src/lib/**` have JSDoc explaining intent.
- [ ] Inputs validated; errors handled; no secrets or PII logged.
- [ ] Accessible by keyboard with visible focus; labels/roles correct (UI tasks).
- [ ] Conventional Commit message; commit is small and focused.
- [ ] Ambiguities resolved and logged in `docs/DECISIONS.md`.

---

## B. Gate 1 — Problem Statement Alignment (Must)

- [ ] Wedding, birthday and community event types each produce a complete plan.
- [ ] **Budget:** allocation, editing, actuals, over-budget flags, per-guest cost (FR-2.x).
- [ ] **Timeline:** backward-planned milestones, compression, run-of-show, ICS (FR-3.x).
- [ ] **Vendor checklist:** per-category questions, contract checks, status workflow, constraint adapters (FR-4.x).
- [ ] **Personalized ideas:** Gemini-powered, schema-validated, refinable, pinnable, with fallback (FR-5.x).
- [ ] **Planning assistant:** context-grounded Q&A with scope guard and suggested tasks (FR-6.x).
- [ ] Persistence, export, print, clear-data, privacy note (FR-7.x).
- [ ] Every **Must** in `PRD.md §5` has at least one automated test referencing its ID in the test name or a comment.
- [ ] README opens by stating the problem and mapping features to the four pillars.
- [ ] The AI is meaningfully used (ideas + assistant) and visibly personalized to the brief.

## C. Gate 2 — Code Quality (High)

- [ ] Layout matches `IMPLEMENTATION.md §3`; dependency direction respected (`lib/domain` has no React/Next imports — verified by an ESLint `no-restricted-imports` rule).
- [ ] TypeScript strict flags on; `tsc --noEmit` = 0 errors.
- [ ] ESLint = 0 errors **and** 0 warnings (`--max-warnings 0`); Prettier check passes.
- [ ] No duplicated logic (shared helpers instead); constants centralised.
- [ ] Zod schemas are the single source of truth for types.
- [ ] Naming consistent; no dead code or unused exports (`ts-prune`-style check or manual review recorded).
- [ ] `docs/ARCHITECTURE.md` explains layers, data flow, and key decisions (≤ 2 pages).
- [ ] `docs/DECISIONS.md` has an entry for every non-obvious choice (≥ 8 entries expected).
- [ ] README quick start works from a clean clone: `npm ci && npm run dev` (verified in a fresh directory).

## D. Gate 3 — Security (High)

- [ ] All API inputs validated with strict zod schemas; unknown keys rejected.
- [ ] Body-size limits enforced (413), content-type enforced (415), methods restricted (405).
- [ ] Rate limiting active on AI routes (429 + `Retry-After`) and tested.
- [ ] `GEMINI_API_KEY` is server-only: not in client bundle (`grep -r "GEMINI_API_KEY" .next/static` returns nothing), not logged, not returned.
- [ ] No secrets in git history (`git log -p | grep -E "AIza|BEGIN (RSA|PRIVATE)"` returns nothing; secret scan step in CI).
- [ ] CSP with per-request nonce, `frame-ancestors 'none'`, `object-src 'none'`, no `unsafe-eval` in production; verified by a test on the production build or middleware unit test.
- [ ] HSTS, `nosniff`, Referrer-Policy, Permissions-Policy, COOP headers present (tested).
- [ ] No `dangerouslySetInnerHTML`, `eval`, `new Function`, `innerHTML` (ESLint rule + grep check).
- [ ] Prompt-injection defenses implemented and the full test set in `PROMPT_CONTRACTS.md §5` passes.
- [ ] Output guard blocks URLs/emails/phones/prices/canary from model output (tested).
- [ ] LLM resource bounds: token cap, 15 s timeout, ≤ 1 retry, history cap, cache.
- [ ] Error responses are generic (no stack, no internals) — tested.
- [ ] Logs contain no bodies/free text/headers — tested.
- [ ] `npm audit --omit=dev --audit-level=high` → 0 findings; Dependabot config present.
- [ ] Docker image runs as non-root; no dev dependencies; no secrets baked in.
- [ ] Privacy disclosure visible; "Clear my data" works.
- [ ] `docs/ARCHITECTURE.md` includes a short threat model (assets, threats, mitigations) mapped to OWASP Top 10 and LLM-specific risks (prompt injection, insecure output handling, excessive resource use, sensitive data disclosure, over-reliance).

## E. Gate 4 — Testing (Medium)

- [ ] `npm run test:coverage` passes; **thresholds enforced** in config: global lines/functions/statements ≥ 80, branches ≥ 75; `src/lib/domain/**` lines ≥ 90, branches ≥ 85.
- [ ] Property tests exist for money, budget, timeline, ICS (≥ 200 runs each).
- [ ] Component tests exist for every interactive component listed in `TEST_PLAN.md §4.1`.
- [ ] API tests cover every status path in `TEST_PLAN.md §4.2`.
- [ ] Playwright journeys 1–10 in `TEST_PLAN.md §5` pass (`npm run test:e2e`).
- [ ] Tests pass under `TZ=Asia/Kolkata` **and** `TZ=America/New_York`.
- [ ] Tests run offline without `GEMINI_API_KEY`.
- [ ] No `.only`/`.skip`; no network or real-clock dependence.
- [ ] CI workflow runs lint, typecheck, tests, build, audit, e2e.

## F. Gate 5 — Accessibility (Medium)

- [ ] axe-core: **0 violations** on all routes × (light, dark, mobile) (`tests/e2e/a11y.spec.ts`).
- [ ] Lighthouse accessibility = 100 on `/`, `/plan/new`, `/plan` (mobile).
- [ ] Keyboard-only journey passes (E2E #7); visible focus everywhere; no keyboard traps.
- [ ] Skip link, landmarks, one `h1` per page, logical heading order, `lang` set, unique page titles.
- [ ] Forms: labels, hints, error summary with focus management, `aria-invalid`/`aria-describedby`.
- [ ] Live regions announce: save status, progress changes, AI loading/complete, new assistant messages.
- [ ] Contrast ≥ 4.5:1 (text) / 3:1 (UI, large text) in both themes; ratios documented in `ARCHITECTURE.md`.
- [ ] Color never the only indicator (over-budget, overdue, status all have text).
- [ ] Reflow at 320 px and 400% zoom without two-dimensional scrolling; text resizes to 200% without loss.
- [ ] `prefers-reduced-motion`, `prefers-color-scheme`, and `forced-colors` respected.
- [ ] Charts have adjacent data tables; dialogs trap and restore focus; Escape works.
- [ ] Touch targets ≥ 24×24 px (primary controls ≥ 44×44 px).
- [ ] `docs/A11Y_MANUAL_CHECKLIST.md` completed with notes, including one screen-reader smoke test.

## G. Gate 6 — Efficiency (Medium)

- [ ] Deterministic plan generation is client-side: no network request occurs between "Create my plan" and the overview rendering (E2E asserts zero API calls).
- [ ] `createPlan` < 50 ms for a 5 000-guest wedding (test).
- [ ] `/api/ideas` identical request → served from cache (test); failed responses not cached.
- [ ] Independent LLM work is parallel; payloads minimal (no title, no PII).
- [ ] `next build`: first-load JS ≤ 150 KB gzip for `/`, ≤ 200 KB for each `/plan/*` route (recorded).
- [ ] No web fonts, no third-party scripts, no image assets beyond inline SVG; no chart/date/state libraries.
- [ ] Lighthouse mobile performance ≥ 90; LCP < 2.5 s; CLS < 0.1; TBT low (recorded).
- [ ] Docker image < 300 MB; Cloud Run `--max-instances` capped; memory ≤ 512 Mi.
- [ ] Repo is lean: `git count-objects -vH` size reported; no binaries; ≤ 3 README images each ≤ 80 KB.

## H. Gate 7 — Documentation & Delivery (Low, but required for a perfect score)

- [ ] README complete per `IMPLEMENTATION.md §11` with live link, screenshots, coverage numbers.
- [ ] `ARCHITECTURE.md`, `DECISIONS.md`, `A11Y_MANUAL_CHECKLIST.md`, `VERIFICATION_REPORT.md` exist and are accurate.
- [ ] `LICENSE` (MIT), `.env.example`, `.gitignore`, `.dockerignore` present and correct.
- [ ] Cloud Run deployment live (`/api/health` → 200) **or** exact deploy commands documented and the item flagged "pending human credentials".
- [ ] `SUBMISSION_KIT.md` placeholders filled (URLs, screenshots, metrics).
- [ ] Final git state: clean working tree, meaningful commit history, no large files.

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
