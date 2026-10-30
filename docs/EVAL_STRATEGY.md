# EVAL STRATEGY — How we win the AI evaluation

## 1. What we know (and don't) about the evaluation

**Official criteria (from the organizers):** Code Quality · Security · Efficiency · Testing · Accessibility · Problem Statement Alignment. Impact tiers (High / Medium / Low) exist, but **the mapping of tier → criterion was not included in the text we have**. Treat all six as scored, check the challenge portal for the mapping, and update §3 priorities if it differs.

**From public pages about PromptWars Virtual (promptwars.in, Internshala listing):**
- Build must be done with **Google Antigravity**.
- Submission = **code + live preview**, plus a "build-in-public" **technical blog / LinkedIn post** (manual review looks at "narrative depth").
- The leaderboard is **AI-evaluated**; reaching the **Top 50 needs manual review** of functionality, blog depth and LinkedIn post.
- Submissions are validated first; valid ones move up the leaderboard.

**Lessons from comparable AI-judged coding contests** (e.g., a published secure-coding tournament with automated scanning plus an LLM judge):
- Static analysis flagged vulnerabilities in roughly one in three AI-generated submissions — **assume the scanner will run on our code**.
- The weakest-scoring dimension was **problem adherence**; a winning entry was secure but **silently incomplete** (an endpoint that validated input but never did the real work). **Completeness beats partial perfection.**
- Functionality could outweigh a perfect security score. → **Finish the core flow first, then harden.**

**Unknown / verify on the portal before submitting:** repo size limit, public-repo requirement, exact submission fields, deadline timezone, whether the live URL must work without login, whether Antigravity usage evidence is required (keep screenshots of the agent session).

## 2. Our approach in one sentence

Ship a **complete, small, strongly-tested, secure-by-construction, fully accessible** app whose repository is trivially legible to an automated reviewer — and prove each claim with files and commands.

## 3. Priority order (default assumption; adjust if the portal says otherwise)

1. **Problem Statement Alignment** — all four pillars + GenAI assistant, three event types, visible personalization.
2. **Code Quality** — layering, strict types, small files, pure domain, consistency.
3. **Security** — validated boundaries, prompt-injection defenses, headers, no secrets, clean audit.
4. **Testing** — thresholds enforced, property tests, API/E2E/a11y tests.
5. **Accessibility** — WCAG 2.2 AA, axe zero, keyboard, screen reader notes.
6. **Efficiency** — client-side deterministic core, caching, small bundles.

(Tier labels still matter: whichever criteria are High need *zero visible gaps*; Low-impact items still need to be present for a perfect score — they are cheap here, so we do them all.)

## 4. Traceability matrix — criterion → what an AI reviewer looks for → what we do → where the evidence lives

| Criterion | Likely automated checks / reviewer questions | Our implementation | Evidence |
|---|---|---|---|
| **Problem alignment** | Does the code implement budgets, timelines, vendor checklists, personalized ideas for weddings, birthdays, community events? Is GenAI actually used? Anything stubbed? | Three event types on one engine; deterministic budget/timeline/vendors; Gemini ideas + assistant; no stubs | `README` feature table; PRD IDs referenced in tests; `src/lib/domain`, `src/lib/ai` |
| **Code quality** | Structure, naming, duplication, function size/complexity, type safety, comments, dead code, lint config | Layered architecture; strict TS; ESLint complexity/max-lines; pure domain; zod single source of truth; JSDoc; ADRs | `eslint.config.mjs`, `tsconfig.json`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` |
| **Security** | Hardcoded secrets, injection, XSS, unvalidated input, missing headers, insecure deps, error leakage, SSRF, rate limiting, LLM prompt injection/output handling | Strict zod at all boundaries; nonce CSP + headers; server-only key; rate limit; body caps; output guard; delimiter-wrapped user text; generic errors; audit clean; non-root Docker | `src/middleware.ts`, `src/lib/ai/*`, `src/lib/server/*`, security tests, `.env.example`, threat model in `ARCHITECTURE.md` |
| **Efficiency** | Unnecessary computation/network, caching, bundle size, algorithmic complexity, resource limits | Client-side deterministic core (0 API calls to build a plan); LRU cache; capped tokens; parallel calls; no heavy libs; standalone build; capped Cloud Run instances | Build output table, Lighthouse, cache tests, `next.config.ts`, `Dockerfile` |
| **Testing** | Presence/quality of tests, coverage, edge cases, determinism, CI | Unit + property + component + API + E2E + a11y; enforced thresholds; fixed clock/IDs; offline mocks; CI workflow | `tests/**`, `vitest.config.ts`, `.github/workflows/ci.yml`, coverage numbers in README |
| **Accessibility** | Semantic HTML, ARIA correctness, labels, contrast, keyboard, focus, alt text, reduced motion, lang, headings | Native elements first; skip link; error summary; live regions; dual themes with documented contrast; chart tables; forced-colors/reduced-motion support | `tests/e2e/a11y.spec.ts`, `docs/A11Y_MANUAL_CHECKLIST.md`, `globals.css` tokens |

## 5. "Evaluator-friendly" repository conventions

An LLM reviewer reads the README, file tree, config, then samples code and tests. Make that path effortless:

1. **README first impression:** problem → solution → live link → features-to-requirements table → AI safety summary → quick start that works without a key → test/coverage/a11y/security summaries with real numbers.
2. **Predictable tree** exactly as in `IMPLEMENTATION.md §3`; no stray files; no leftover scaffolding.
3. **Small, single-purpose files** (≤ 300 lines) with intention-revealing names; domain logic isolated and pure.
4. **Self-describing code:** JSDoc on exported functions, "why" comments at tricky spots (rounding, DST, compression, guards).
5. **Security visible, not implied:** `middleware.ts`, `output-guard.ts`, `sanitize.ts`, `rate-limit.ts` are small, named, and tested; threat model documented.
6. **Tests that read like a spec:** descriptive names tied to PRD IDs; table-driven injection cases; coverage thresholds in config.
7. **One-command verification:** `npm run verify`; CI mirrors it.
8. **Zero warnings:** lint, TypeScript, build and test output are clean.
9. **No red flags:** no `TODO`, `console.log`, `any`, disabled lint rules, committed secrets, `.env`, build output, or large binaries.
10. **Honest limitations section** (per-instance rate limiting, Gemini quota, estimates are approximate). Honesty reads as maturity.

## 6. Differentiators (cheap, high-signal)

- **Deterministic core + AI edge** — explain this design in README/blog; it is the reason the app is testable, cheap and safe.
- **Graceful AI degradation** with a visible notice and E2E test.
- **Prompt-injection test suite** and canary token — rare in submissions; very visible to security-minded reviewers.
- **Property-based tests** proving "budget always sums to total".
- **Compressed-timeline logic** for short-notice events — shows real planning intelligence.
- **Culturally aware but non-stereotyping** prompts; neutral wording; user's own words.
- **Accessibility depth:** error summary, live regions, chart tables, forced-colors support, screen-reader notes.

## 7. Pre-submission audit (run top to bottom)

1. Fresh clone → `npm ci && npm run dev` works with **no** `.env.local`; plan generation works; ideas show fallback notice.
2. With a real key: ideas and assistant produce valid, personalized output; injection cases 1–4 behave.
3. `npm run verify` and `npm run test:e2e` green; coverage numbers copied into README.
4. Lighthouse (mobile) on three pages; numbers copied into README.
5. `grep` checks from `DOD.md §I` clean; headers verified with `curl -I` on the **live** URL.
6. Live URL: open in a private window; complete the wizard on a phone-size viewport; run the keyboard-only path once.
7. README reads well in 60 seconds; links work; screenshots compressed.
8. Repo size and file list checked against the portal's limits.
9. Blog + LinkedIn post published using `SUBMISSION_KIT.md` (evidence-rich, not marketing fluff).
10. Submit early; leave time to fix validation issues.

## 8. Anti-patterns to avoid

- Declaring victory without evidence; weakening thresholds to make tests pass.
- Building Could-have features before every Gate passes.
- Letting the LLM produce anything that must be correct (money, dates, legal/safety claims).
- Silent failure paths (swallowed errors, endpoints that don't do the job).
- Over-engineering (state libraries, DBs, auth, microservices) — they add attack surface and review noise with no score benefit.
