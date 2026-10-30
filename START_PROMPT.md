# START_PROMPT — paste this into Google Antigravity (agent mode)

Before pasting: create an empty project folder, copy this whole kit into it (so `AGENTS.md`, `GEMINI.md`, and `docs/` sit at the root), open the folder in Antigravity, and put your key in `.env.local` as `GEMINI_API_KEY=...` (the agent must never ask you to paste it into code).

---

```
You are the lead engineer building "Jashn", a GenAI Celebration & Event Planner for the Google PromptWars (Virtual) challenge. A different AI evaluator will score the finished repository on: Code Quality, Security, Efficiency, Testing, Accessibility, and Problem Statement Alignment. Your job is to ship a COMPLETE, clean, secure, accessible, well-tested app and prove it with evidence.

STEP 1 — READ (do not write any code yet)
Open and read these files completely, in this order:
  1. AGENTS.md
  2. docs/PRD.md
  3. docs/IMPLEMENTATION.md
  4. docs/PROMPT_CONTRACTS.md
  5. docs/TEST_PLAN.md
  6. docs/DOD.md
  7. docs/EVAL_STRATEGY.md
If two documents conflict, follow this precedence: DOD.md > PRD.md > IMPLEMENTATION.md > the rest, and log the conflict in docs/DECISIONS.md.

STEP 2 — CONFIRM UNDERSTANDING
Reply with a brief plan (max ~25 lines): the stack, the 10 phases (Phase 0 to Phase 9) from docs/IMPLEMENTATION.md §10, the three biggest risks, and any assumptions you will log. Do not ask me questions unless you are blocked by missing credentials. Then continue immediately.

STEP 3 — BUILD, PHASE BY PHASE
Execute Phase 0 through Phase 9 in order, exactly as specified in docs/IMPLEMENTATION.md. Rules:
  - Write tests first for domain logic (budget, timeline, checklist, ICS, sanitizers), then the code.
  - At the end of EVERY phase: run `npm run verify`, fix every error and warning, then make a Conventional Commit. Do not start the next phase while verify is red.
  - Verify library APIs, versions and the Gemini model name against current official documentation or `npm view` before using them. Never rely on memory for SDK details.
  - Deterministic logic (money, dates, budgets, timelines, checklists) runs client-side in the pure `src/lib/domain` layer. Gemini is used only for ideas and the planning assistant, behind validated, rate-limited server routes with structured JSON output, input sanitization, output guards and curated fallbacks.
  - NEVER let the AI invent vendors, phone numbers, URLs or exact prices. Never use dangerouslySetInnerHTML, eval, or expose GEMINI_API_KEY to the client.
  - No stubs, TODO/FIXME, commented-out code, console.log, `any`, or placeholder data on production paths. If something is out of scope, leave it out entirely.
  - Complete the core end-to-end flow (wizard -> plan -> budget/timeline/vendors/ideas/assistant -> export) BEFORE polishing. Do not build "Could" items until all gates in docs/DOD.md pass.
  - Keep dependencies to the approved list in AGENTS.md. Any addition needs a docs/DECISIONS.md entry.
  - Accessibility is a requirement, not a polish step: semantic HTML, keyboard operability, visible focus, labelled forms with error summary, live regions, contrast in light and dark themes, chart + data table, reduced-motion and forced-colors support.
  - Tests must run offline with no API key (Gemini is always mocked). Everything must work with no key: AI features fall back to curated content with a visible notice.

STEP 4 — PROVE IT
After Phase 9, run every command in docs/DOD.md §I and write docs/VERIFICATION_REPORT.md (use the template in §J) with real results: coverage, test counts, axe violations, Lighthouse scores, bundle sizes, audit result, header checks, repo size. Check every box in docs/DOD.md only with evidence. If a gate fails, fix the cause; never weaken a threshold, delete a test, or suppress a lint rule to pass.
Deployment: if you have access, deploy to Google Cloud Run and verify GET /api/health returns 200. If not, put the exact commands in README.md and mark ONLY the live-URL item as "pending human credentials".

STEP 5 — FINAL SUMMARY
Print: what was built (mapped to PRD requirement IDs), how to run it locally (with and without a key), what was verified (with numbers), known limitations, and what the human must do next (set secrets, deploy if pending, fill docs/SUBMISSION_KIT.md placeholders, publish blog and LinkedIn post).

Begin with STEP 1 now.
```

---

## Optional follow-up prompts

**Resume after interruption**
```
Re-read AGENTS.md and docs/DOD.md. Inspect the repo and git log, determine which phase of docs/IMPLEMENTATION.md §10 is incomplete, run `npm run verify`, and continue from there. Do not redo completed phases.
```

**Audit pass (run when you think you're done)**
```
Act as the evaluator. Using docs/EVAL_STRATEGY.md §4 and docs/DOD.md, audit the repository criterion by criterion (Code Quality, Security, Efficiency, Testing, Accessibility, Problem Alignment). For each, list concrete gaps with file paths, fix them, re-run `npm run verify` and `npm run test:e2e`, and update docs/VERIFICATION_REPORT.md. Also grep for TODO/FIXME/console.log/any/dangerouslySetInnerHTML and confirm none remain.
```

**Security-only pass**
```
Review the repo against docs/DOD.md Gate 3 and docs/PROMPT_CONTRACTS.md §5. Try each injection case against the services and API routes using the mocked model, verify headers on the production build, confirm GEMINI_API_KEY is absent from .next/static, and fix anything that fails. Add tests for each fix.
```

**Accessibility-only pass**
```
Review the app against docs/DOD.md Gate 5 and docs/A11Y_MANUAL_CHECKLIST.md. Run axe on all routes in light, dark and mobile; test keyboard-only flows; check 320px reflow and 400% zoom; fix every issue and add regression tests. Record results in docs/VERIFICATION_REPORT.md.
```

**Submission pass**
```
Using docs/SUBMISSION_KIT.md, fill every {{placeholder}} you can from docs/VERIFICATION_REPORT.md, draft the blog post (outline in §3) as docs/BLOG_DRAFT.md using real code excerpts and real numbers, and draft the LinkedIn post. List anything the human still needs to supply.
```
