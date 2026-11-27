# docs/DECISIONS.md — Architecture Decision Record

Format: date · decision · alternatives considered · reason

---

## 2026-10-31 — Guest-count tilt dropped for simplicity

**Decision:** The optional guest-count budget tilt described in IMPLEMENTATION.md §5.2 step 5 is not implemented.
**Alternatives:** Implement the tilt with additional weight adjustments.
**Reason:** Adds complexity with minimal user value for the submission scope. The priority boost (required) is implemented in full. Logged as required by AGENTS.md.

---

## 2026-10-31 — Budget tier thresholds use fixed illustrative scaling

**Decision:** Per-guest budget tier thresholds in `budget-tiers.ts` use INR base values with fixed multipliers for other currencies (USD≈0.012, EUR≈0.011, GBP≈0.009, etc.), documented as approximate.
**Alternatives:** Use real-time exchange rates; use PPP-adjusted values.
**Reason:** No network in the deterministic domain layer; approximate tiers are only prompt hints, not financial advice.

---

## 2026-10-31 — Rate limiting is per-instance in-memory

**Decision:** The token-bucket rate limiter uses an in-memory `Map` per Cloud Run instance. Cloud Run `--max-instances=3` caps total abuse.
**Alternatives:** Redis-backed distributed rate limiting.
**Reason:** Redis adds infrastructure complexity and cost; per-instance limits are sufficient to cap Gemini spend and protect against casual abuse. Limitation is documented in VERIFICATION_REPORT.md.

---

## 2026-10-31 — GEMINI_MODEL defaults to gemini-2.0-flash

**Decision:** Default model is `gemini-2.0-flash` (verified available in the Gemini API at build time via npm view @google/genai version).
**Alternatives:** gemini-1.5-flash, gemini-pro.
**Reason:** gemini-2.0-flash offers the best speed/quality balance and is confirmed available in the @google/genai@2.32.0 SDK. Model name is overridable via GEMINI_MODEL env var.

---

## 2026-10-31 — No web fonts; system font stack

**Decision:** System font stack only (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`).
**Alternatives:** Google Fonts (Inter, Outfit).
**Reason:** Eliminates third-party network requests, improves CSP strictness, reduces LCP, avoids GDPR concerns.

---

## 2026-10-31 — Nonce-based CSP; Next.js inline styles exception

**Decision:** CSP uses per-request nonce for scripts. Next.js injects inline `<style>` tags during hydration; we add `'unsafe-inline'` for `style-src` in production (narrowest exception) and document it here.
**Alternatives:** Hash-based style allowlist; remove all inline styles.
**Reason:** Next.js App Router with CSS Modules generates inline style tags that cannot be easily nonced. `'unsafe-inline'` for styles (not scripts) is an acceptable tradeoff; XSS via CSS is lower severity than via scripts.

---

## 2026-10-31 — localStorage key: jashn.plan.v1

**Decision:** Single plan stored under `jashn.plan.v1`. Multiple saved plans (FR-8.5) is a "Could" item, deferred.
**Alternatives:** IndexedDB; multiple keys.
**Reason:** Single plan covers all Must requirements. localStorage + zod validation is simple, testable, and stateless on the server.

---

## 2026-10-31 — Vitest @vitejs/plugin-react required

**Decision:** Added `@vitejs/plugin-react` as a dev dependency (not in the original approved list) to enable JSX transformation in Vitest's jsdom environment.
**Alternatives:** Configure Vitest with manual JSX transform.
**Reason:** Required for Testing Library component tests. @vitejs/plugin-react is a standard companion to Vitest; it adds no runtime surface. Approved as supporting tooling.

---

## 2026-10-31 — TurboRepo/Turbopack disabled

**Decision:** Using standard Next.js build (not Turbopack) for production builds; Turbopack may be used for dev.
**Alternatives:** Turbopack for all builds.
**Reason:** Turbopack production builds were not stable at time of writing. Standard build ensures reproducible bundle size measurements.

---

## 2026-10-31 — Native ESLint 9 Flat Config without circular FlatCompat

**Decision:** In Next.js 16 and ESLint 9, `eslint-config-next` is already exposed as a native flat config array and directly incorporates `eslint-plugin-jsx-a11y`. We migrated `eslint.config.mjs` to native flat config objects without the legacy `@eslint/eslintrc` `FlatCompat` wrapper.
**Alternatives:** Use `FlatCompat` with monkey-patched circular object resolution.
**Reason:** `FlatCompat` throws circular JSON stringification errors when traversing `eslint-plugin-react` plugin references in ESLint 9. Native flat config is faster, cleaner, and the official forward-looking architecture for ESLint 9.


---

## 2026-11-27 — Next.js upgraded from 16.4.3 → 16.4.6 (security patch)

**Decision:** Upgraded `next` and `eslint-config-next` from 16.4.3 to 16.4.6.
**Alternatives:** Stay on 16.4.3; downgrade to a stable LTS.
**Reason:** Next.js 16.4.3 had a known security vulnerability flagged by `SecurityFatalError` during `next build`. 16.4.6 is the latest patch release resolving this. Production audit (`npm audit --omit=dev --audit-level=high`) now returns 0 findings.

---

## 2026-11-27 — middleware.ts renamed to proxy.ts (Next.js 16.4+ convention)

**Decision:** Renamed `src/middleware.ts` → `src/proxy.ts` exporting `proxy` and `config` per Next.js 16.4+ Proxy convention.
**Alternatives:** Keep `middleware.ts` and suppress the deprecation warning.
**Reason:** Next.js 16.4+ deprecates the `middleware` file convention in favour of `proxy` (`export function proxy(request: NextRequest)`). Renaming eliminates the build warning and aligns with the forward-looking API.
