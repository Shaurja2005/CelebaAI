# SUBMISSION KIT — Jashn

PromptWars asks for **code + live preview**, plus a build-in-public **technical blog and LinkedIn post** that are reviewed manually for depth (Top-50 stage). Fill placeholders in `{{double braces}}` from `docs/VERIFICATION_REPORT.md` and `docs/DECISIONS.md`. Keep claims **evidence-backed**; reviewers can check.

## 1. Submission checklist

- [ ] Public repo URL: `{{repo_url}}` (clean tree, README complete, no secrets)
- [ ] Live preview URL: `{{live_url}}` (opens without login; `/api/health` = 200)
- [ ] Evidence that Google Antigravity was used (agent session screenshots saved outside the repo or ≤ 3 compressed images in `docs/`)
- [ ] Blog published: `{{blog_url}}`
- [ ] LinkedIn post published: `{{linkedin_url}}`
- [ ] Portal requirements re-read (repo size, fields, deadlines, tags/hashtags required)

## 2. 90-second demo script

1. (0:00) "Planning a celebration is overwhelming — Jashn turns a short brief into a full plan." Show landing page.
2. (0:10) Wizard: wedding, 300 guests, ₹18 lakh, outdoor, traditional vibe. Mention keyboard operation.
3. (0:30) Instant plan: budget with priorities applied; contingency; per-guest cost.
4. (0:40) Timeline: 52-week plan; switch to a short-notice date to show **compressed plan**.
5. (0:50) Vendors: catering questions adapted to dietary needs; "no invented vendors" point.
6. (1:00) Ideas: Gemini ideas, refine "more traditional", pin one. Show fallback notice by disabling AI (optional).
7. (1:10) Assistant: ask "We're 6 weeks out and over budget on decor — what should we cut?"; add a suggested task.
8. (1:20) Export ICS/print; mention tests, axe = 0, Lighthouse numbers.
9. (1:30) Close: deterministic core + AI edge; secure, accessible, tested.

## 3. Blog outline (≈ 1,200–1,800 words; technical and honest)

**Title ideas:** "I built an AI event planner where the AI isn't allowed to do the math" · "Deterministic core, generative edge: building Jashn with Gemini and Antigravity".

1. **Hook & problem** — the real pain of planning a wedding/birthday/community event (2–3 short paragraphs, one concrete story).
2. **What I built** — 4 pillars + assistant; screenshot/GIF; live link.
3. **Key design decision** — why budgets/timelines/checklists are deterministic and the LLM only does ideas/advice (testability, cost, safety). Include a small code excerpt: largest-remainder budget allocation and the property test that proves `sum === total`.
4. **Working with Gemini safely** — structured output + zod, delimiters, canary token, output guard, fallback; show 2 injection test cases and what happened.
5. **Building with Google Antigravity** — how I fed the agent the PRD / implementation / DoD files, what worked, what I had to correct; 2–3 candid lessons (e.g., agent tends to over-add dependencies; DoD gates kept it honest).
6. **Accessibility as a feature** — error summary, live regions, chart + table, forced-colors; axe result; one thing a screen-reader pass revealed.
7. **Testing & quality numbers** — coverage, test counts, Lighthouse, bundle size, zero warnings.
8. **Trade-offs & limitations** — per-instance rate limiting, estimates only, English-only, localStorage persistence.
9. **What's next** — multi-plan, shareable links, more event types, localized UI.
10. **Links** — repo, live demo.

Tone: first person, specific, numbers over adjectives, show failures and fixes.

## 4. LinkedIn post template (≈ 150–220 words)

```
I just built Jashn — a GenAI planner for weddings, birthdays and community events — during Google PromptWars (Virtual). 🎉

The idea: let AI be creative where it helps (ideas, advice) and keep everything that must be correct — budgets, dates, checklists — deterministic and tested.

What it does:
• Budget that always adds up (property-tested), with contingency
• Backward-planned timeline that compresses for short-notice events
• Vendor checklists with the questions people forget to ask (no made-up vendors!)
• Personalized ideas + a planning assistant powered by Gemini, with prompt-injection defenses and graceful fallback

By the numbers: {{coverage}}% coverage · {{tests}} tests · axe: 0 violations · Lighthouse a11y 100 · {{kb}} KB first-load JS.

Built with Google Antigravity, Next.js, TypeScript, Gemini, Cloud Run.

Live: {{live_url}}
Code: {{repo_url}}
Write-up: {{blog_url}}

What would you want an event planner to do for you?

#PromptWars #GoogleAntigravity #Gemini #GenAI #Accessibility #BuildInPublic
```

(Adjust hashtags to those required by the portal.)

## 5. Screenshot list (compress to WebP ≤ 80 KB each; ≤ 3 in repo)

1. Plan overview (desktop, light theme).
2. Budget page with chart + accessible table.
3. Ideas page showing "AI-generated suggestion" labels and refine control.
Optional (blog only, not in repo): mobile view, dark theme, axe/Lighthouse reports, test output, keyboard focus ring.

## 6. Talking points for manual review

- Complete journey for three event types, not a demo of one.
- AI used where it adds value; deterministic where correctness matters.
- Security and responsible-AI measures are implemented *and tested*.
- Accessibility is built in and verified (automated + manual notes).
- Honest limitations section.
