# Test Plan & Strategy

Autonomous UI Test Execution Agent for a shopping-cart feature. This document describes the
architecture, the prompt strategy (including loop prevention), element identification, assertions,
error handling, and evidence.

---

## 1. Objective

When a GitHub issue moves to **Ready for QA (RFQA)**, the agent must:

1. ingest the issue and its acceptance criteria;
2. generate functional test steps;
3. launch a browser and execute the steps against the app;
4. decide pass/fail from the acceptance criteria;
5. emit logs, visual proof, and a final report.

Target app: a two-section shopping cart (`Products` and `Your Cart`) implemented in
`index.html` / `script.js`. Feature scope: add to cart, quantity +/-, remove, line totals, subtotal,
empty-cart message. Checkout is out of scope.

---

## 2. Architecture

```
┌────────────────────┐
│ GitHub issue (RFQA)│
└─────────┬──────────┘
          │ REST API (or bundled fixture without credentials)
          ▼
┌────────────────────┐    reject if label missing
│ src/github.mjs     │──────────────────────────────► stop
└─────────┬──────────┘
          │ title, body, labels, AC1..AC9
          ▼
┌────────────────────┐   Gemini (validated JSON) or deterministic plan
│ src/planner.mjs    │──────────────────────────────────────────┐
└─────────┬──────────┘                                          │
          │ plan { scenarios[].steps[] }                        │
          ▼                                                     ▼
┌──────────────────────────────────────────────────────────────────────┐
│ src/agent/runner.mjs  (agent loop)                                   │
│                                                                      │
│  observe ──► decide ──► act ──► verify ──► log/screenshot            │
│  (semantic    (scripted or   (Playwright)  (assertions)              │
│   snapshot)    LLM policy)                                           │
└─────────┬────────────────────────────────────────────────────────────┘
          │
          ▼
┌────────────────────┐
│ src/report.mjs     │  evidence/TEST_EXECUTION_REPORT.md + results.json
└────────────────────┘
```

### Components

| Component | File | Responsibility |
|---|---|---|
| Issue ingestion | `src/github.mjs` | GitHub REST read, RFQA label gate, AC parsing, fixture fallback |
| Planner | `src/planner.mjs` | AC -> scenarios/steps, JSON validation, `SCENARIOS.md` rendering |
| LLM client | `src/llm.mjs` | Gemini wrapper, JSON extraction, graceful no-key behaviour |
| Observer | `src/agent/observer.mjs` | Semantic snapshot: role/name/region/context |
| Locator | `src/agent/locator.mjs` | Target resolution, relaxed/fuzzy self-healing |
| Policy | `src/agent/policy.mjs` | `ScriptedPolicy` (plan replay) and `LlmPolicy` (per-step decision) |
| Runner | `src/agent/runner.mjs` | Loop, guardrails, retries, screenshots, video, logs |
| Reporter | `src/report.mjs` | Pass/fail summary + artifact index |
| Webhook | `webhook-server.mjs` | HMAC-verified RFQA trigger (bonus) |

---

## 3. Execution loop

```
state = { stepIndex: 0, history: [], remainingSteps: 30 }
goto(appUrl)
for step in 1..30:
    snapshot = observe(page)                 # accessible tree summary
    decision = policy.next(snapshot, state)  # exactly one action
    guard(decision)                          # duplicate / budget / timeout
    outcome  = executeWithRecovery(decision) # act or assert
    screenshot("NN-action.png")
    log(thought, action, result)
    if outcome.terminal: status = outcome.passed ? PASS : FAIL; break
    state.stepIndex += 1
```

Two interchangeable policies:

- **`LlmPolicy`** – Gemini receives the semantic snapshot, remaining plan, history, and step budget,
  and returns one JSON action. This is the default when `GEMINI_API_KEY` is set.
- **`ScriptedPolicy`** – replays the generated plan. It is the deterministic fallback and is used
  for CI/no-key runs. It still resolves every target against the live DOM, so a renamed/moved
  control is handled by the same locator/self-healing layer.

---

## 4. Prompt engineering strategy

### 4.1 Planner prompt (`src/planner.mjs`)

- Input restricted to the issue title/body and parsed AC.
- Hard rule: only use semantic targets (role, name, region, context); never CSS/XPath.
- Fixed action vocabulary (`click`, `assertRegionText`, `assertPageText`, `assertCount`).
- Every scenario must map to at least one AC; unclear requirements are marked, not invented.
- Output must be one JSON object; the result is schema-validated (`validatePlan`) before use.
- Any validation failure falls back to the committed plan instead of running bad tests.

### 4.2 Policy prompt (`src/agent/policy.mjs`)

- One action per turn, strict JSON.
- Must only target elements present in the observation.
- Must not repeat an action that just failed; must not redo a passed step.
- Receives `remainingSteps`; if the budget is low it must `finish` with `passed:false`.
- Must base success only on observed content (anti-hallucination rule).
- Invalid/unsupported output falls back to the deterministic plan for that step.

### 4.3 Loop prevention (explicit)

| Guard | Default | Behaviour |
|---|---|---|
| Per-scenario action cap | 30 | Stop and fail with "step budget exhausted" |
| Self-healing retries | 1 per step | Re-observe, relax target, retry once |
| Duplicate-action guard | 3 repeats | Abort as a probable loop |
| Scenario timeout | 90 s | Abort the scenario |
| Plan validation | — | Reject malformed LLM plans before execution |
| Action allow-list | 5 actions | Unknown actions rejected |
| Prompt budget signal | — | LLM is told the remaining budget and must stop |

---

## 5. Element identification

The agent does **not** depend on application CSS. `observer.mjs` builds:

- **role** – ARIA role or tag-derived (`button`, `link`, `textbox`, ...).
- **name** – aria-label, visible text, value, placeholder, or title.
- **region** – nearest `section`/`article`/`form` heading (e.g. "Products", "Your Cart").
- **context** – text of the nearest card/item containing the control (e.g. "Product A ... Add to Cart").

Resolution scores candidates: exact name > prefix > substring > token overlap, with region and
context narrowing. Ties prefer the shortest name (the most specific control).

If resolution fails, `locator.mjs` relaxes in order — drop `context`, drop `region`, then fuzzy
name — and marks the step `healed`. This is what allows the agent to survive minor UI changes.

A temporary `data-agent-id` is attached only after resolution so Playwright can click the exact node
for that turn; it carries no business meaning and is refreshed on every observation.

---

## 6. Assertions

- `assertRegionText` – the named region's text contains an expected value (used for cart contents,
  quantities, line totals, subtotal, empty-cart message).
- `assertPageText` – whole visible page contains a value.
- `assertCount` – number of semantic matches equals an expected count.
- Terminal `finish` – only after the plan's assertions pass; `passed:false` records the reason.

Assertions always run against a fresh observation, never against cached values, and re-run once on
failure to absorb async rendering. A failure message includes expected value and actual region text.

---

## 7. Error handling

| Failure | Agent behaviour | Evidence |
|---|---|---|
| Missing GitHub credentials | Use bundled fixture (still runs) | plan source in report |
| Issue not RFQA | Refuse to start, exit non-zero | report "Blocking error" |
| Missing Gemini key | Deterministic planner/policy | plan source in report |
| Invalid LLM JSON / action | Fall back to plan, continue | log line |
| Element not found | Relax + retry once, then fail with visible controls list | failure screenshot + log |
| Assertion mismatch | Retry once, then fail with expected vs actual | failure screenshot + log |
| Repeated action | Abort with loop-guard reason | log + report |
| Scenario timeout / step budget | Fail with explicit reason | log + report |
| Browser crash | Fatal error written to report | report |

The agent never marks a scenario passed unless its finish action is reached after assertions.

---

## 8. Evidence and reporting

Every run writes:

- `evidence/TEST_EXECUTION_REPORT.md` – overall PASSED/FAILED, per-scenario status and per-step
  thought/action/result table.
- `evidence/results.json` – machine-readable results.
- `evidence/logs/<scenario>.log.md` – chronological thought process.
- `evidence/screenshots/<scenario>/NN-*.png` – initial, per-step, failure, final.
- `evidence/videos/<scenario>.webm` – screen recording.

---

## 9. Scenario coverage

| Scenario | Acceptance criteria |
|---|---|
| TS-001 Add an available product | AC1, AC2, AC5 |
| TS-002 Increase/decrease quantity | AC3, AC4, AC5 |
| TS-003 Prevent quantity below 1 | AC6 |
| TS-004 Remove product / empty cart | AC7, AC8, AC9 |
| TS-005 Multiple products | AC2, AC4, AC5 |

---

## 10. Bonus features implemented

- **GitHub webhook** (`webhook-server.mjs`) – HMAC-verified `issues` / `project_v2_item` trigger.
- **GitHub Action** (`.github/workflows/qa-agent.yml`) – runs on RFQA label, uploads evidence.
- **Self-healing** – relaxed target resolution and one retry per step.

---

## 11. Limitations

- The bundled target is a local mock app served over localhost, not a public site
  (set `BASE_URL` to point at any deployed app).
- The deterministic plan is tied to the shopping-cart AC; an LLM key is needed to plan a brand-new
  feature automatically.
- No authentication/checkout coverage (out of scope for the mock feature).
- Video recording depends on Playwright's bundled ffmpeg.

## 12. Technology stack

Node.js 22+ · JavaScript (ESM) · Google Gemini (`@google/genai`) · GitHub REST API · Playwright
(Chromium) · Node `http` static server · GitHub Actions.
