# Jashn — Verification Report

**Date:** 2026-11-27  
**Node Version:** v24.14.0  
**OS:** Microsoft Windows NT 10.0.26300.0  
**Framework:** Next.js 16.4.6 (App Router, Standalone)  
**Verification Suite Status:** **ALL AUTOMATED GATES PASSED**

---

## 1. Definition of Done (DoD) Gate Verification Matrix

| Gate | Check Item | Result | Evidence / Command / Artifact |
|---|---|---|---|
| **Gate 1: Problem Statement Alignment** | Wedding, Birthday, Community event types supported | **PASS** | `tests/unit/budget.test.ts`, `tests/unit/timeline.test.ts`, `tests/unit/checklist.test.ts`, `tests/e2e/e2e.spec.ts` |
| | Budget allocation, planned & actual editing, reset dialog, over-budget badges | **PASS** | `tests/components/BudgetPanel.test.tsx`, `src/components/BudgetPanel.tsx`, `src/lib/domain/budget.ts` |
| | Timeline backward planning, compression, add/edit/delete, run-of-show, ICS | **PASS** | `tests/unit/timeline.test.ts`, `tests/unit/ics.test.ts`, `tests/components/TimelinePanel.test.tsx` |
| | Vendor checklist with constraint adapters & authority notice | **PASS** | `tests/unit/checklist.test.ts`, `tests/components/VendorPanel.test.tsx` |
| | Gemini Ideas generation with 7 refine options, pinning & fallback | **PASS** | `tests/unit/ai-security.test.ts`, `tests/integration/api-routes.test.ts`, `tests/components/IdeasPanel.test.tsx` |
| | Planning assistant with grounded Q&A, scope guard & suggested tasks | **PASS** | `tests/unit/ai-security.test.ts`, `tests/integration/api-routes.test.ts`, `tests/components/AssistantPanel.test.tsx` |
| | Client storage, corrupt recovery notice, JSON export/import, print view, clear-data dialog | **PASS** | `src/lib/storage/plan-storage.ts`, `src/app/plan/print/page.tsx`, `tests/e2e/e2e.spec.ts` |
| **Gate 2: Code Quality** | Pure domain layer (no React/Next imports in `lib/domain`) | **PASS** | Enforced by ESLint `no-restricted-imports` rule; `npm run lint` passes |
| | Strict TypeScript (`tsc --noEmit`) | **PASS** | `npm run typecheck` → 0 errors |
| | ESLint 9 (`--max-warnings 0`) | **PASS** | `npm run lint` → 0 errors, 0 warnings |
| | Modular file sizes & complexity bounds | **PASS** | `EventWizard`, `LandingSection`, `BudgetChart`, `TimelineItems`, `http.ts`, `prompts.ts`; Prettier check + ESLint clean |
| | Architecture and ADR documentation | **PASS** | `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` (12 entries) |
| **Gate 3: Security** | Zod input validation on all routes and storage | **PASS** | `src/lib/domain/schemas.ts`, `tests/unit/schemas.test.ts`, `tests/integration/api-routes.test.ts` |
| | Content-Type (415), body cap (413), method restriction (405 + `Allow: POST`), rate limit (429 + `Retry-After`) | **PASS** | `src/lib/server/http.ts`, `tests/integration/api-routes.test.ts` |
| | Zero API secrets in client bundle & git history | **PASS** | `.next/static` grep (`GEMINI_API_KEY`) → 0 matches; `git log -p` secret scan → 0 matches |
| | No unsafe sinks (`dangerouslySetInnerHTML`, `eval`, `new Function`, `.innerHTML`) | **PASS** | Grep scan on `src` returned 0 occurrences |
| | Security headers + Nonce-based CSP (`proxy.ts`) | **PASS** | `src/proxy.ts` enforces nonce CSP (no `unsafe-eval` in prod), HSTS, COOP, `nosniff`; tested in `api-routes.test.ts` |
| | Prompt-injection delimiters, input sanitization & output guard | **PASS** | `src/lib/server/prompts.ts`, `src/lib/server/sanitize.ts`, `tests/fixtures/injection-cases.ts`, `tests/unit/ai-security.test.ts` |
| | High-severity production audit & Dependabot | **PASS** | `npm run audit:prod` → 0 vulnerabilities; `.github/dependabot.yml` |
| | Multi-stage Docker container with non-root user & healthcheck | **PASS** | `Dockerfile` (`USER nextjs`, `HEALTHCHECK`) |
| **Gate 4: Testing** | Global coverage thresholds enforced (`80/80/75/80`) | **PASS** | **89.91% Stmts · 80.99% Branch · 89.40% Funcs · 91.94% Lines** |
| | Pure domain coverage enforced (`90% lines / 85% branches`) | **PASS** | `src/lib/domain/**`: **97.78% Lines · 85.63% Branch · 98.75% Funcs** |
| | Dual-timezone verification | **PASS** | `TZ=Asia/Kolkata` (257/257) and `TZ=America/New_York` (257/257) |
| | Offline execution without API key + `fast-check` property tests | **PASS** | `tests/unit/money.test.ts`, `budget.test.ts`, `timeline.test.ts`, `ics.test.ts` |
| | Playwright E2E across Chromium & Mobile Pixel 5 | **PASS** | `npm run test:e2e` → **18 passed (18)** in 12.7 s |
| **Gate 5: Accessibility** | Automated WCAG 2.2 AA (`axe-core`) | **PASS** | `tests/e2e/a11y.spec.ts` → **0 violations** across Light, Dark, Mobile, Overview, `/plan/print`, and `404` |
| | Contrast ratios (≥ 4.5:1 text, ≥ 3:1 UI) & Label-in-Name (WCAG 2.5.3) | **PASS** | Documented in `docs/ARCHITECTURE.md`; verified by axe-core |
| | Keyboard navigation, skip link, native `<dialog>`, `forced-colors` & `reduced-motion` | **PASS** | `ConfirmDialog.tsx`, `globals.css`, `tests/e2e/e2e.spec.ts`, `tests/e2e/a11y.spec.ts` |
| **Gate 6: Efficiency** | Client-side deterministic plan generation (`createPlan` < 50 ms for 5,000 guests) | **PASS** | `tests/unit/plan-reducer.test.ts`, E2E journey #1 asserts 0 `/api/` calls on plan creation |
| | AI response caching (LRU Cache) & no external web fonts | **PASS** | `tests/unit/server.test.ts`, `tests/unit/ai-security.test.ts`, system font stack in `globals.css` |
| **Gate 7: Delivery** | README, Architecture, Threat Model, ADRs, Health endpoint, License | **PASS** | `README.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `/api/health`, `LICENSE` |

---

## 2. Test Execution & Coverage Summary

- **Vitest (`npm run test:coverage`):** **18 test files passed (18) · 257 tests passed (257)**
- **Playwright (`npm run test:e2e`):** **18 tests passed (18)** across Chromium Desktop and Pixel 5 Mobile (E2E journeys + axe-core WCAG 2.2 AA scans)
- **Global Coverage:** **89.91% Statements · 80.99% Branches · 89.40% Functions · 91.94% Lines**
- **`src/lib/domain` Coverage:** **97.11% Statements · 85.63% Branches · 98.75% Functions · 97.78% Lines**
- **`src/lib/server` Coverage:** **89.71% Statements · 79.02% Branches · 94.00% Functions · 91.03% Lines**
- **Repo object size (`git count-objects -vH`):** 120 objects · 262.69 KiB

---

## 3. Production Build Output (`next build`)

```text
Route (app)
┌ ○ /
├ ○ /_not-found
├ ƒ /api/assist
├ ƒ /api/health
├ ƒ /api/ideas
└ ○ /plan/print

ƒ Proxy (Middleware)
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

---

## 4. Known Limitations & Pending Items

1. **Cloud Run Live URL:** Deployment to Cloud Run requires human GCP credentials and project provisioning (`gcloud run deploy` command documented in `README.md`).
2. **Docker Runtime & Lighthouse CLI:** Docker container execution (`docker build`/`run`) and Lighthouse mobile score capture were not executed in this local pass (pending Docker daemon / live deployment URL).
3. **In-Memory Rate Limiting:** Token-bucket limiting uses per-instance memory (20 req/min per IP); multi-instance scaling uses Cloud Run `--max-instances 3` and would use Redis in v1.1.
4. **Live Gemini Verification:** Automated tests run offline with mocked Gemini responses; manual live-key smoke tests should be run once `GEMINI_API_KEY` is supplied in `.env.local`.
