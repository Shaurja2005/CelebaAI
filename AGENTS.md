# AGENTS.md — Operating Rules for the AI Coding Agent

**Project:** Jashn — GenAI Celebration & Event Planner
**Context:** Google PromptWars (Virtual) submission. Built with Google Antigravity. Scored by an AI evaluator on:
Code Quality · Security · Efficiency · Testing · Accessibility · Problem Statement Alignment.

---

## 0. Read these first, in this order

1. `docs/PRD.md` — what we build and why. Source of truth for **scope**.
2. `docs/IMPLEMENTATION.md` — how we build it, phase by phase. Source of truth for **architecture and order**.
3. `docs/PROMPT_CONTRACTS.md` — Gemini prompts, JSON schemas, guardrails.
4. `docs/TEST_PLAN.md` — what to test and how.
5. `docs/DOD.md` — Definition of Done. **Nothing is done until it passes these gates.**
6. `docs/EVAL_STRATEGY.md` — how judges score us. Use it as a checklist, not as reading for pleasure.

**Precedence on conflict:** `DOD.md` > `PRD.md` > `IMPLEMENTATION.md` > everything else.
If two documents conflict, follow the higher one and record the conflict in `docs/DECISIONS.md`.

---

## 1. Operating principles

1. **Complete the core flow before polishing.** A secure but incomplete app loses to a complete, reasonably secure one.
   Order of value: working end-to-end flow → tests → security → accessibility → polish.
2. **No stubs.** No `TODO`, `FIXME`, placeholder endpoints, lorem ipsum, fake data on production paths, or commented-out code.
   If something is out of scope, it is not in the code at all.
3. **Work in phases** exactly as listed in `docs/IMPLEMENTATION.md`. At the end of each phase:
   run `npm run verify`, fix everything, then commit with a Conventional Commit message.
4. **Tests first for domain logic** (budget, timeline, checklist, ICS, sanitizers). Write the failing test, then the code.
5. **Decide, don't ask.** When something is ambiguous, pick the simplest option consistent with the docs and log it in
   `docs/DECISIONS.md` (format: date · decision · alternatives · reason). Ask the human only if blocked by missing credentials.
6. **Verify, don't assume.** Library APIs, model names and versions change. Before using a dependency or Gemini model name,
   check the current official docs or `npm view <pkg> version`. Pin exact versions via the lockfile.
7. **Evidence over claims.** Never write "done" without command output proving it. Final evidence goes into `docs/VERIFICATION_REPORT.md`.

---

## 2. Non-negotiable engineering rules

### Code quality
- TypeScript `strict: true`, `noUncheckedIndexedAccess: true`. No `any`, no `@ts-ignore` (use `@ts-expect-error` with a reason only if unavoidable).
- Files ≤ 300 lines. Functions ≤ 40 lines. Cyclomatic complexity ≤ 10 (ESLint rule enforced).
- Named exports only (except Next.js route files that require default exports).
- `src/lib/domain/**` is **pure**: no I/O, no `Date.now()` (inject `now`), no `Math.random()` (inject id generator), no imports from `next`/`react`.
- Comments explain **why**, not what. JSDoc on every exported function in `src/lib/**`.
- One responsibility per module. Dependency direction: `app → components → lib/domain`. `lib/domain` imports nothing from the other layers.
- Consistent naming: `camelCase` functions/vars, `PascalCase` components/types, `kebab-case` files, `SCREAMING_SNAKE` constants.

### Security (see `docs/IMPLEMENTATION.md §9`)
- All external input (request bodies, query strings, localStorage, imported JSON, **and LLM output**) is parsed with `zod` before use.
- `GEMINI_API_KEY` is server-only. Never prefix with `NEXT_PUBLIC_`. Never log it. Never return it.
- Never use `dangerouslySetInnerHTML`, `eval`, `new Function`, or string-built HTML. LLM output is rendered as plain text only.
- Every API route: schema validation, body-size limit, rate limit, generic error messages, no stack traces to clients.
- User text sent to the LLM is delimited and treated as data (see `PROMPT_CONTRACTS.md`).
- Security headers + nonce-based CSP via `src/middleware.ts`.

### Accessibility (WCAG 2.2 AA minimum)
- Semantic HTML first; ARIA only where HTML cannot express the semantics.
- Every interactive element is keyboard-reachable with a visible focus indicator (≥ 3:1 contrast, ≥ 2px).
- Every form control has a programmatic label; errors are linked via `aria-describedby` and summarized in an `aria-live` region; focus moves to the error summary on failed submit.
- Color is never the only signal. Text contrast ≥ 4.5:1 (3:1 for large text and UI components) in light **and** dark themes.
- Respect `prefers-reduced-motion` and `prefers-color-scheme`. Layout reflows at 320 px width and 200% zoom without horizontal scroll.
- Every chart has an equivalent data table.

### Efficiency
- Deterministic work (budget, timeline, checklists) runs **client-side, instantly, with no network**. The LLM is used only for ideas and the assistant.
- LLM calls: `maxOutputTokens` capped, timeout 15 s, ≤ 1 retry with jitter, identical requests served from an LRU cache, independent calls in parallel.
- No heavy UI/chart/date libraries. Prefer platform APIs (`Intl`, `<dialog>`, CSS). Budgets: see `docs/DOD.md`.
- Repo stays small: no binaries, no committed build output, ≤ 3 README images (≤ 80 KB each, WebP).

### Testing
- Vitest for unit/integration, Testing Library for components, Playwright + `@axe-core/playwright` for E2E and accessibility.
- `fast-check` property tests for money/budget invariants.
- The Gemini client is **always mocked** in automated tests. Tests must pass offline with no API key.
- Coverage thresholds are enforced in config and fail the build.

### Responsible AI
- The LLM must **never** invent named vendors, phone numbers, URLs, or exact prices. Ideas use cost *tiers*; vendors are *categories with questions to ask*.
- Every AI-generated surface is labelled "AI-generated suggestion" and every estimate is labelled "estimate".
- If AI is unavailable, the app falls back to curated content with a visible notice. The app never breaks because Gemini is down.

---

## 3. Approved dependencies (add others only with a `DECISIONS.md` entry)

| Purpose | Package |
|---|---|
| Framework | `next`, `react`, `react-dom` (latest stable) |
| Language | `typescript` |
| LLM SDK | `@google/genai` |
| Validation | `zod` |
| Unit/integration tests | `vitest`, `@vitest/coverage-v8`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`, `fast-check` |
| E2E / a11y | `@playwright/test`, `@axe-core/playwright` |
| Lint/format | `eslint`, `eslint-config-next`, `eslint-plugin-jsx-a11y`, `prettier` |

No CSS framework, no component library, no chart library, no date library, no state-management library, no ORM, no database.

---

## 4. Git conventions

- Single branch `main`. Small commits, one per task. Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`, `perf:`, `sec:`, `a11y:`).
- Never commit: `.env*` (except `.env.example`), `node_modules`, `.next`, `coverage`, `playwright-report`, `test-results`.
- Add `LICENSE` (MIT) and keep `.env.example` current.

---

## 5. Definition of finishing

You may declare the project finished only when **every box in `docs/DOD.md` is checked with evidence** and
`docs/VERIFICATION_REPORT.md` exists. Then print a final summary: what was built, how to run it, what was verified, known limitations.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
