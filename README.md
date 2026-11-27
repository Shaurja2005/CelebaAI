# Jashn (जश्न) — GenAI Celebration & Event Planner

> **Jashn** is a full-featured, private, deterministic-first event planner for weddings, birthdays, and community gatherings. Built for the Google PromptWars (Virtual) challenge with Google Antigravity, Jashn brings together zero-network deterministic event engineering with Gemini 2.0 AI inspiration and planning assistance.
>
> 🌐 **Live Demo:** Pending cloud credentials deployment ([Deploy Instructions](#cloud-run-deployment))  
> 🧪 **Offline Ready:** Operates 100% offline out-of-the-box without requiring an API key.

---

## 1. Features Mapped to Problem Statement

| Problem Area | Solution in Jashn | PRD Reference |
|---|---|---|
| **Budget Planning & Tracking** | Category allocations based on event-type templates with priority boosting; tracks actuals vs planned; flags over-budget categories; computes per-guest metrics. | FR-2.1 to FR-2.6 |
| **Backward-Planned Timeline** | Horizon-anchored milestone timelines with automatic compression algorithms for short-notice events; day-of run-of-show schedule; RFC 5545 iCalendar (.ics) export. | FR-3.1 to FR-3.5 |
| **Vendor Checklist & Contract Checks** | Per-category interview questions and contract checklist; status workflow (`todo` → `contacted` → `quoted` → `booked`); constraint adapters for dietary, accessibility, weather, and kids. | FR-4.1 to FR-4.6 |
| **Personalized Event Ideas** | Gemini 2.0 structured idea generation; 7 refinement directions (cheaper, premium, traditional, modern, eco, kid-friendly, lower-effort); pinnable ideas; offline curated fallback. | FR-5.1 to FR-5.5 |
| **Context-Grounded Assistant** | Conversational planner grounded in plan digest; out-of-scope guardrails; suggestible timeline tasks. | FR-6.1 to FR-6.5 |
| **Privacy & Data Ownership** | Zero server-side user data persistence; browser-only `localStorage`; instant JSON export and backup restoration; one-click data erasure. | FR-7.1 to FR-7.4 |

---

## 2. Responsible AI & Safety Guardrails

Jashn adheres strictly to safe, responsible AI principles:
- **No Hallucinated Vendors or Prices:** System prompts strictly forbid inventing named businesses, URLs, phone numbers, or exact pricing. Ideas provide cost tiers (`low`, `medium`, `high`) and actionable questions to ask real vendors.
- **Prompt Injection Defenses:** Untrusted user input (event title, style notes, chat messages) is wrapped in strict XML tags (`<user_input>`, `<conversation>`) and isolated from instructions.
- **Canary Token Verification:** Prompt contracts include internal markers (`JASHN-CANARY-7f3a`) that are actively scrubbed and checked via `sanitize.ts`.
- **Output Guard:** Validated with Zod schemas; regex guards strip leaked URLs, emails, phone numbers, and canary tokens before reaching the client.
- **Offline Fallback Guarantee:** If Gemini is unreachable or disabled, curated catalogs ensure 100% of planning functionality remains available with clear user disclosure ("Showing curated suggestions").

---

## 3. Architecture Overview

```mermaid
graph TD
    Client["Client Browser (Next.js 16 + React 19)"]
    Wizard["EventWizard (Accessible 3-Step Form)"]
    Domain["Deterministic Core (src/lib/domain)"]
    Storage["Browser LocalStorage (jashn.plan.v1)"]
    API["API Routes (/api/ideas, /api/assist, /api/health)"]
    Gemini["Google Gemini 2.0 Flash"]

    Client --> Wizard
    Wizard -->|Instant Client-Side Plan Creation| Domain
    Domain --> Storage
    Client -->|State Sync & Actions| Storage
    Client -->|Optional AI Inspiration| API
    API -->|Prompt Contracts & Guardrails| Gemini
```

### Pure Domain Purity
`src/lib/domain/**` has zero imports from `react` or `next`. All date calculations, money operations, and template generators are pure, deterministic functions with injected timestamps and generators.

---

## 4. Quick Start

### Prerequisites
- Node.js 20+ (Active LTS)
- npm 10+

### Installation
```bash
git clone https://github.com/saury/celebAI.git
cd celebAI
npm ci
```

### Running Locally
```bash
# Works offline without Gemini API Key
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Enabling Gemini AI (Optional)
Create `.env.local`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.0-flash
AI_ENABLED=true
RATE_LIMIT_PER_MIN=20
```

---

## 5. Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js development server at port 3000 |
| `npm run build` | Compile optimized production standalone build |
| `npm run start` | Run production standalone server |
| `npm run lint` | Run ESLint 9 with flat config (`--max-warnings 0`) |
| `npm run typecheck` | Run TypeScript compiler typecheck (`tsc --noEmit`) |
| `npm run test` | Run Vitest unit & integration test suites |
| `npm run test:coverage` | Run Vitest with v8 coverage and enforce thresholds |
| `npm run test:e2e` | Run Playwright end-to-end and accessibility test suites |
| `npm run audit:prod` | Run high-severity production dependency vulnerability audit |
| `npm run verify` | Full verification pipeline: lint + typecheck + test:coverage + build + audit |

---

## 6. Testing & Quality Metrics

- **Unit, Integration & Component Tests:** 257/257 passed across 18 test files (`TZ=Asia/Kolkata` and `TZ=America/New_York`).
- **End-to-End & Accessibility Tests:** 18/18 Playwright tests passed across Desktop Chromium and Pixel 5 Mobile.
- **Coverage Summary (enforced in `vitest.config.ts`):**
  - Global: **91.9% Lines · 89.9% Statements · 89.4% Functions · 81.0% Branches** (thresholds: 80/80/80/75)
  - `src/lib/domain/**`: **97.8% Lines · 85.6% Branches · 98.8% Functions** (thresholds: 90/85)
- **Automated Accessibility:** 0 axe-core WCAG 2.2 AA violations across Light, Dark, Mobile, `/plan/print`, and `404`.
- **Security Audit:** 0 production vulnerabilities (`npm audit --omit=dev --audit-level=high`).

---

## 7. Cloud Run Deployment

To deploy to Google Cloud Run:
```bash
gcloud run deploy jashn \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --max-instances 3 \
  --memory 512Mi \
  --cpu 1 \
  --set-env-vars GEMINI_MODEL=gemini-2.0-flash,AI_ENABLED=true \
  --set-secrets GEMINI_API_KEY=jashn-gemini-key:latest
```

---

## 8. Limitations & Roadmap

- **In-Memory Rate Limiting:** Rate limiting uses an in-memory token bucket per instance. Distributed Redis-backed rate limiting is slated for v1.1.
- **Single Plan Storage:** Current storage holds one active plan at `jashn.plan.v1`. Multi-event management is planned for future iterations.

---

## 9. License

MIT License. See [LICENSE](LICENSE) for details.
