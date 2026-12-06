# Autonomous UI Testing Agent

An autonomous QA agent that reads a **Ready for QA** GitHub issue, generates functional test
scenarios with Gemini, drives a real Chromium browser through Playwright using **semantic element
targets**, and produces a pass/fail report with logs, screenshots, and video evidence.

> Target app: a small shopping cart (`index.html`, `script.js`) used as the mock feature under test.

---
## Repository

GitHub: https://github.com/prajwal131/autonomous-ui-testing-agent

## Live deployment

The shopping-cart app is deployed at https://autonomous-ui-testing-agent.vercel.app.

To run the agent against the public app from PowerShell:

```powershell
$env:BASE_URL="https://autonomous-ui-testing-agent.vercel.app"
npm run agent
```

Set `AGENT_POLICY="llm"` as well when you want to require Gemini; `auto` uses Gemini when an API
key is configured and otherwise uses the deterministic policy. If `BASE_URL` is unset, the agent
starts a local static server for development.

## How it works

```
GitHub issue (Ready for QA)
        |
        v
Issue ingestion  ──────────────►  AC parsed (AC1..AC9)
        |
        v
Planner (Gemini, or deterministic fallback)
        |
        v
SCENARIOS.md + executable plan
        |
        v
Agent loop (observe -> decide -> act -> verify)
        |
        v
evidence/  logs + screenshots + video + TEST_EXECUTION_REPORT.md
```

The loop never relies on hardcoded app CSS. Each turn it takes a semantic snapshot of the page
(accessible role, name, section heading, nearby card text), resolves the target, acts, and asserts
against observed content.

---

## Quick start (under 5 minutes, no API keys required)

```bash
npm install
npx playwright install chromium
cp .env.example .env        # Windows: copy .env.example .env

npm run agent
```

Without credentials the agent uses the bundled mock issue (`fixtures/mock-issue.md`) and the
deterministic plan (`plans/shopping-cart.plan.json`), then writes:

- `evidence/TEST_EXECUTION_REPORT.md`
- `evidence/logs/TS-00*.log.md`
- `evidence/screenshots/TS-00*/`
- `evidence/videos/TS-00*.webm`
- `evidence/results.json`

### Enable the LLM

Add a key to `.env`:

```env
GEMINI_API_KEY=your_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

`AGENT_POLICY=auto` (default) then uses Gemini for **both** planning and the per-step policy.
Use `AGENT_POLICY=scripted` to force deterministic execution, or `AGENT_POLICY=llm` to require it.

### Use a real GitHub issue

Create `.env` from the template (`Copy-Item .env.example .env` in PowerShell), then fill in:

```env
GITHUB_TOKEN=your_token
GITHUB_OWNER=your_user
GITHUB_REPO=your_repo
GITHUB_ISSUE_NUMBER=123
```

The issue must carry the `ready for QA` label (or `RFQA` / `ready-for-qa`). Otherwise the agent
refuses to run.

For GitHub Actions, add `GEMINI_API_KEY` as a repository Actions secret. The workflow uses
GitHub's provided `GITHUB_TOKEN` to read the triggering issue; no personal access token is needed
for that workflow.

---

## Commands

| Command | What it does |
|---|---|
| `npm run agent` | Full run: issue -> plan -> browser execution -> evidence |
| `npm run plan` | Regenerate `SCENARIOS.md` from the issue |
| `npm run generate:tests` | Regenerate `tests/ai-generated.spec.js` (needs Gemini) |
| `npm test` | Run the Playwright specs in `tests/` |
| `npm run webhook` | Start the GitHub webhook listener |
| `npm run verify:gemini` | Check the Gemini key/model |

---

## Agent design

### Semantic element identification

`src/agent/observer.mjs` snapshots every visible interactive element with:

- `role` (explicit ARIA role or derived from the tag)
- `name` (aria-label / visible text / placeholder / title)
- `region` (containing section heading, e.g. "Your Cart"; article heading is the fallback)
- `context` (text of the card/item containing the control, e.g. "Product A ... Add to Cart")

Targets look like:

```json
{ "role": "button", "name": "Add to Cart", "region": "Products", "context": "Product A" }
```

No CSS selectors or XPath are used for business actions. A transient `data-agent-id` is attached
only to hand the resolved node to Playwright for the current turn.

### Guardrails against runaway LLM loops

- Hard cap of `AGENT_MAX_STEPS` (default 30) actions per scenario.
- Per-step retry cap (`AGENT_MAX_RETRIES`, default 1) with re-observation.
- Scenario wall-clock timeout (default 90 s).
- Duplicate-action guard: the same action repeated more than 3 times aborts the scenario.
- The policy prompt receives the remaining step budget and must `finish( passed:false )` when low.
- Invalid/unsupported LLM actions fail visibly rather than being reported as LLM-driven success.
- A pass requires an explicit `passed: true`, at least one passing assertion, and no failed assertions.
- The planner rejects scenarios without assertions and any unknown action before execution.

### Self-healing

If a target is not found, the agent re-observes the DOM, relaxes `context` -> `region` -> fuzzy
name matching, and retries once. Assertions are also retried once to absorb async rendering.
Every healed step is marked in the log and the report.

---

## Evidence

The assignment asks for logs, visual proof, and a final report. A run produces all three:

```
evidence/
  TEST_EXECUTION_REPORT.md   # pass/fail summary + per-step thoughts/actions
  results.json               # machine-readable results
  logs/TS-001.log.md         # agent thought process
  screenshots/TS-001/*.png   # sequential screenshots
  videos/TS-001.webm         # screen recording
```

---

## GitHub automation (bonus)

### Webhook

```bash
npm run webhook
# POST http://127.0.0.1:3000/webhook
```

Set `GITHUB_WEBHOOK_SECRET` to verify `X-Hub-Signature-256`. The listener starts the agent when an
`issues` event adds the Ready for QA label (also handles `project_v2_item` status changes).

### GitHub Action

`.github/workflows/qa-agent.yml` runs the agent on `issues: [labeled, opened, reopened, edited]`
whenever the issue carries `ready for QA`; it can also be started manually with `workflow_dispatch`.
It targets the public deployment and uploads `evidence/` as a `qa-evidence` artifact. Configure
`GEMINI_API_KEY` in the repository's Actions secrets to require a real Gemini run.

---

## Project structure

```
.
|-- src/
|   |-- agent/
|   |   |-- observer.mjs      # semantic page snapshot
|   |   |-- locator.mjs       # target resolution + self-healing
|   |   |-- policy.mjs        # scripted + LLM policies
|   |   `-- runner.mjs        # agent loop, screenshots, video
|   |-- config.mjs
|   |-- github.mjs            # issue ingestion + RFQA check
|   |-- llm.mjs               # Gemini wrapper
|   |-- planner.mjs           # AC -> plan -> SCENARIOS.md
|   |-- report.mjs            # evidence report
|   |-- server.mjs            # static server for the target app
|   |-- paths.mjs             # shared repository/evidence paths
|   `-- orchestrator.mjs
|-- scripts/run-agent.mjs
|-- plans/
|   `-- shopping-cart.plan.json # deterministic fallback plan
|-- fixtures/mock-issue.md
|-- tests/
|-- index.html / script.js / style.css
|-- vercel.json / .vercelignore
|-- SCENARIOS.md / TEST_PLAN.md / README.md
`-- webhook-server.mjs
```

---

## Tests

```bash
npm test                          # all specs
npx playwright test tests/shopping-cart.spec.js
npx playwright test tests/ai-generated.spec.js
```

All three specs resolve the app relative to the repo by default, so they run on any machine.
Set `BASE_URL` to run the generated scenarios against the public deployment.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Executable doesn't exist` | `npx playwright install chromium` |
| Agent exits with "not in the Ready for QA state" | Add the label to the issue, or run without GitHub creds to use the fixture |
| `AGENT_POLICY=llm requires GEMINI_API_KEY` | Add a key or set `AGENT_POLICY=scripted` |
| No video files | Ensure ffmpeg is installed by Playwright (`npx playwright install ffmpeg`) |

---

## Notes and limitations

- The public target is https://autonomous-ui-testing-agent.vercel.app. When `BASE_URL` is unset,
  the bundled app is served locally as a development fallback.
- Checkout/payment/auth are out of scope for the mock feature.
- Gemini runs require network access and a valid key; deterministic planning/execution remains
  available when running without an API key.
- Screenshots/videos are committed as evidence, so reruns will change them.

## Security

- Secrets live in `.env`, which is gitignored.
- API keys are never written to evidence or reports.
- Webhook payloads are HMAC-verified when a secret is configured.
