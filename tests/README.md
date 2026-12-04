# Tests

The project documentation lives at the repository root:

- [`../README.md`](../README.md) — setup, commands, architecture
- [`../TEST_PLAN.md`](../TEST_PLAN.md) — test strategy and guardrails
- [`../SCENARIOS.md`](../SCENARIOS.md) — generated scenarios and acceptance criteria

This folder contains the Playwright specs:

| File | Purpose |
|---|---|
| `shopping-cart.spec.js` | Hand-written regression tests |
| `ai-generated.spec.js` | Tests generated from `SCENARIOS.md` |

Run them from the repository root:

```bash
npm test
npx playwright test tests/shopping-cart.spec.js
npx playwright test tests/ai-generated.spec.js
```

The autonomous agent itself is run with `npm run agent`; its evidence is written to
`../evidence/`.
