# Test Execution Report

**Overall result:** PASSED

- Generated: 2026-12-04T08:40:22.422Z
- Duration: 11.1 s
- Scenarios: 5 passed / 0 failed / 5 total
- Policy: scripted
- Target: http://127.0.0.1:60288/

## Source

- Issue: **Build a shopping cart with quantity updates and total calculation**
- Source: fixture (fixtures/mock-issue.md)
- Labels: ready for QA, feature
- Test plan: deterministic plan (no GEMINI_API_KEY configured)
- Scenarios: TS-001, TS-002, TS-003, TS-004, TS-005

## Acceptance criteria

- **AC1** A shopper can add an available product to the cart.
- **AC2** The cart displays each added product's name, unit price, quantity, and line total.
- **AC3** The shopper can increase or decrease a product's quantity.
- **AC4** The line total updates when the quantity changes.
- **AC5** The cart subtotal equals the sum of all line totals.
- **AC6** Quantity cannot be reduced below 1; use a remove action to delete the item.
- **AC7** The shopper can remove a product from the cart.
- **AC8** The cart displays an empty-cart message when no products remain.
- **AC9** The cart subtotal updates correctly after a product is removed.

## Summary

| Scenario | Title | Status | Steps | Duration |
|---|---|---|---|---|
| TS-001 | Add an available product to the cart | **PASSED** | 8 | 2.2 s |
| TS-002 | Update product quantity and verify line total and subtotal updates | **PASSED** | 13 | 3.9 s |
| TS-003 | Attempt to reduce product quantity below 1 | **PASSED** | 7 | 1.4 s |
| TS-004 | Remove a product from the cart and verify subtotal and empty-cart message | **PASSED** | 6 | 1.1 s |
| TS-005 | Verify line totals and subtotal with multiple products in the cart | **PASSED** | 14 | 2.1 s |

## Scenario details

### TS-001 - Add an available product to the cart

**Status:** PASS  
**Duration:** 2.2 s  
**Acceptance criteria:** AC1, AC2, AC5  
**Video:** [TS-001.webm](./videos/TS-001.webm)  
**Agent log:** [TS-001.log.md](./logs/TS-001.log.md)

| # | Agent thought | Action | Result | Evidence |
|---|---|---|---|---|
| 1 | I will verify the "Your Cart" region contains "Your cart is empty.". | assertRegionText Your Cart Your cart is empty. | "Your Cart" contains "Your cart is empty.". | [screenshot](./screenshots/TS-001/01-assertRegionText.png) |
| 2 | I see 3 "Add to Cart" control(s) in "Products". I will click the one inside "Product A". | click "Add to Cart" | Clicked "Add to Cart" in "Products". | [screenshot](./screenshots/TS-001/02-click.png) |
| 3 | I will verify the "Your Cart" region contains "Product A". | assertRegionText Your Cart Product A | "Your Cart" contains "Product A". | [screenshot](./screenshots/TS-001/03-assertRegionText.png) |
| 4 | I will verify the "Your Cart" region contains "Unit price: ₹1000.00". | assertRegionText Your Cart Unit price: ₹1000.00 | "Your Cart" contains "Unit price: ₹1000.00". | [screenshot](./screenshots/TS-001/04-assertRegionText.png) |
| 5 | I will verify the "Your Cart" region contains "Quantity: 1". | assertRegionText Your Cart Quantity: 1 | "Your Cart" contains "Quantity: 1". | [screenshot](./screenshots/TS-001/05-assertRegionText.png) |
| 6 | I will verify the "Your Cart" region contains "Line total: ₹1000.00". | assertRegionText Your Cart Line total: ₹1000.00 | "Your Cart" contains "Line total: ₹1000.00". | [screenshot](./screenshots/TS-001/06-assertRegionText.png) |
| 7 | I will verify the "Your Cart" region contains "Subtotal: ₹1000.00". | assertRegionText Your Cart Subtotal: ₹1000.00 | "Your Cart" contains "Subtotal: ₹1000.00". | [screenshot](./screenshots/TS-001/07-assertRegionText.png) |
| 8 | The plan is complete; every planned assertion passed. | finish | All planned steps completed and every assertion passed. | [screenshot](./screenshots/TS-001/08-finish.png) |

### TS-002 - Update product quantity and verify line total and subtotal updates

**Status:** PASS  
**Duration:** 3.9 s  
**Acceptance criteria:** AC3, AC4, AC5  
**Video:** [TS-002.webm](./videos/TS-002.webm)  
**Agent log:** [TS-002.log.md](./logs/TS-002.log.md)

| # | Agent thought | Action | Result | Evidence |
|---|---|---|---|---|
| 1 | I see 3 "Add to Cart" control(s) in "Products". I will click the one inside "Product A". | click "Add to Cart" | Clicked "Add to Cart" in "Products". | [screenshot](./screenshots/TS-002/01-click.png) |
| 2 | I will verify the "Your Cart" region contains "Quantity: 1". | assertRegionText Your Cart Quantity: 1 | "Your Cart" contains "Quantity: 1". | [screenshot](./screenshots/TS-002/02-assertRegionText.png) |
| 3 | I will verify the "Your Cart" region contains "Line total: ₹1000.00". | assertRegionText Your Cart Line total: ₹1000.00 | "Your Cart" contains "Line total: ₹1000.00". | - |
| 4 | I will verify the "Your Cart" region contains "Subtotal: ₹1000.00". | assertRegionText Your Cart Subtotal: ₹1000.00 | "Your Cart" contains "Subtotal: ₹1000.00". | [screenshot](./screenshots/TS-002/04-assertRegionText.png) |
| 5 | I see 1 "+" control(s) in "Your Cart". I will click the one inside "Product A". | click "+" | Clicked "+" in "Your Cart". | [screenshot](./screenshots/TS-002/05-click.png) |
| 6 | I will verify the "Your Cart" region contains "Quantity: 2". | assertRegionText Your Cart Quantity: 2 | "Your Cart" contains "Quantity: 2". | [screenshot](./screenshots/TS-002/06-assertRegionText.png) |
| 7 | I will verify the "Your Cart" region contains "Line total: ₹2000.00". | assertRegionText Your Cart Line total: ₹2000.00 | "Your Cart" contains "Line total: ₹2000.00". | [screenshot](./screenshots/TS-002/07-assertRegionText.png) |
| 8 | I will verify the "Your Cart" region contains "Subtotal: ₹2000.00". | assertRegionText Your Cart Subtotal: ₹2000.00 | "Your Cart" contains "Subtotal: ₹2000.00". | [screenshot](./screenshots/TS-002/08-assertRegionText.png) |
| 9 | I see 1 "−" control(s) in "Your Cart". I will click the one inside "Product A". | click "−" | Clicked "−" in "Your Cart". | [screenshot](./screenshots/TS-002/09-click.png) |
| 10 | I will verify the "Your Cart" region contains "Quantity: 1". | assertRegionText Your Cart Quantity: 1 | "Your Cart" contains "Quantity: 1". | [screenshot](./screenshots/TS-002/10-assertRegionText.png) |
| 11 | I will verify the "Your Cart" region contains "Line total: ₹1000.00". | assertRegionText Your Cart Line total: ₹1000.00 | "Your Cart" contains "Line total: ₹1000.00". | - |
| 12 | I will verify the "Your Cart" region contains "Subtotal: ₹1000.00". | assertRegionText Your Cart Subtotal: ₹1000.00 | "Your Cart" contains "Subtotal: ₹1000.00". | [screenshot](./screenshots/TS-002/12-assertRegionText.png) |
| 13 | The plan is complete; every planned assertion passed. | finish | All planned steps completed and every assertion passed. | [screenshot](./screenshots/TS-002/13-finish.png) |

### TS-003 - Attempt to reduce product quantity below 1

**Status:** PASS  
**Duration:** 1.4 s  
**Acceptance criteria:** AC6  
**Video:** [TS-003.webm](./videos/TS-003.webm)  
**Agent log:** [TS-003.log.md](./logs/TS-003.log.md)

| # | Agent thought | Action | Result | Evidence |
|---|---|---|---|---|
| 1 | I see 3 "Add to Cart" control(s) in "Products". I will click the one inside "Product A". | click "Add to Cart" | Clicked "Add to Cart" in "Products". | [screenshot](./screenshots/TS-003/01-click.png) |
| 2 | I will verify the "Your Cart" region contains "Quantity: 1". | assertRegionText Your Cart Quantity: 1 | "Your Cart" contains "Quantity: 1". | [screenshot](./screenshots/TS-003/02-assertRegionText.png) |
| 3 | I see 1 "−" control(s) in "Your Cart". I will click the one inside "Product A". | click "−" | Clicked "−" in "Your Cart". | [screenshot](./screenshots/TS-003/03-click.png) |
| 4 | I will verify the "Your Cart" region contains "Quantity: 1". | assertRegionText Your Cart Quantity: 1 | "Your Cart" contains "Quantity: 1". | [screenshot](./screenshots/TS-003/04-assertRegionText.png) |
| 5 | I will verify the "Your Cart" region contains "Line total: ₹1000.00". | assertRegionText Your Cart Line total: ₹1000.00 | "Your Cart" contains "Line total: ₹1000.00". | [screenshot](./screenshots/TS-003/05-assertRegionText.png) |
| 6 | I will verify the "Your Cart" region contains "Subtotal: ₹1000.00". | assertRegionText Your Cart Subtotal: ₹1000.00 | "Your Cart" contains "Subtotal: ₹1000.00". | [screenshot](./screenshots/TS-003/06-assertRegionText.png) |
| 7 | The plan is complete; every planned assertion passed. | finish | All planned steps completed and every assertion passed. | [screenshot](./screenshots/TS-003/07-finish.png) |

### TS-004 - Remove a product from the cart and verify subtotal and empty-cart message

**Status:** PASS  
**Duration:** 1.1 s  
**Acceptance criteria:** AC7, AC8, AC9  
**Video:** [TS-004.webm](./videos/TS-004.webm)  
**Agent log:** [TS-004.log.md](./logs/TS-004.log.md)

| # | Agent thought | Action | Result | Evidence |
|---|---|---|---|---|
| 1 | I see 3 "Add to Cart" control(s) in "Products". I will click the one inside "Product A". | click "Add to Cart" | Clicked "Add to Cart" in "Products". | [screenshot](./screenshots/TS-004/01-click.png) |
| 2 | I will verify the "Your Cart" region contains "Subtotal: ₹1000.00". | assertRegionText Your Cart Subtotal: ₹1000.00 | "Your Cart" contains "Subtotal: ₹1000.00". | [screenshot](./screenshots/TS-004/02-assertRegionText.png) |
| 3 | I see 1 "Remove" control(s) in "Your Cart". I will click the one inside "Product A". | click "Remove" | Clicked "Remove" in "Your Cart". | [screenshot](./screenshots/TS-004/03-click.png) |
| 4 | I will verify the "Your Cart" region contains "Your cart is empty.". | assertRegionText Your Cart Your cart is empty. | "Your Cart" contains "Your cart is empty.". | [screenshot](./screenshots/TS-004/04-assertRegionText.png) |
| 5 | I will verify the "Your Cart" region contains "Subtotal: ₹0.00". | assertRegionText Your Cart Subtotal: ₹0.00 | "Your Cart" contains "Subtotal: ₹0.00". | [screenshot](./screenshots/TS-004/05-assertRegionText.png) |
| 6 | The plan is complete; every planned assertion passed. | finish | All planned steps completed and every assertion passed. | [screenshot](./screenshots/TS-004/06-finish.png) |

### TS-005 - Verify line totals and subtotal with multiple products in the cart

**Status:** PASS  
**Duration:** 2.1 s  
**Acceptance criteria:** AC2, AC4, AC5  
**Video:** [TS-005.webm](./videos/TS-005.webm)  
**Agent log:** [TS-005.log.md](./logs/TS-005.log.md)

| # | Agent thought | Action | Result | Evidence |
|---|---|---|---|---|
| 1 | I see 3 "Add to Cart" control(s) in "Products". I will click the one inside "Product A". | click "Add to Cart" | Clicked "Add to Cart" in "Products". | [screenshot](./screenshots/TS-005/01-click.png) |
| 2 | I see 3 "Add to Cart" control(s) in "Products". I will click the one inside "Product B". | click "Add to Cart" | Clicked "Add to Cart" in "Products". | [screenshot](./screenshots/TS-005/02-click.png) |
| 3 | I will verify the "Your Cart" region contains "Product A". | assertRegionText Your Cart Product A | "Your Cart" contains "Product A". | [screenshot](./screenshots/TS-005/03-assertRegionText.png) |
| 4 | I will verify the "Your Cart" region contains "Product B". | assertRegionText Your Cart Product B | "Your Cart" contains "Product B". | [screenshot](./screenshots/TS-005/04-assertRegionText.png) |
| 5 | I will verify the "Your Cart" region contains "Unit price: ₹1000.00". | assertRegionText Your Cart Unit price: ₹1000.00 | "Your Cart" contains "Unit price: ₹1000.00". | [screenshot](./screenshots/TS-005/05-assertRegionText.png) |
| 6 | I will verify the "Your Cart" region contains "Unit price: ₹500.00". | assertRegionText Your Cart Unit price: ₹500.00 | "Your Cart" contains "Unit price: ₹500.00". | [screenshot](./screenshots/TS-005/06-assertRegionText.png) |
| 7 | I will verify the "Your Cart" region contains "Line total: ₹1000.00". | assertRegionText Your Cart Line total: ₹1000.00 | "Your Cart" contains "Line total: ₹1000.00". | [screenshot](./screenshots/TS-005/07-assertRegionText.png) |
| 8 | I will verify the "Your Cart" region contains "Line total: ₹500.00". | assertRegionText Your Cart Line total: ₹500.00 | "Your Cart" contains "Line total: ₹500.00". | [screenshot](./screenshots/TS-005/08-assertRegionText.png) |
| 9 | I will verify the "Your Cart" region contains "Subtotal: ₹1500.00". | assertRegionText Your Cart Subtotal: ₹1500.00 | "Your Cart" contains "Subtotal: ₹1500.00". | [screenshot](./screenshots/TS-005/09-assertRegionText.png) |
| 10 | I see 2 "+" control(s) in "Your Cart". I will click the one inside "Product B". | click "+" | Clicked "+" in "Your Cart". | [screenshot](./screenshots/TS-005/10-click.png) |
| 11 | I will verify the "Your Cart" region contains "Quantity: 2". | assertRegionText Your Cart Quantity: 2 | "Your Cart" contains "Quantity: 2". | [screenshot](./screenshots/TS-005/11-assertRegionText.png) |
| 12 | I will verify the "Your Cart" region contains "Line total: ₹1000.00". | assertRegionText Your Cart Line total: ₹1000.00 | "Your Cart" contains "Line total: ₹1000.00". | [screenshot](./screenshots/TS-005/12-assertRegionText.png) |
| 13 | I will verify the "Your Cart" region contains "Subtotal: ₹2000.00". | assertRegionText Your Cart Subtotal: ₹2000.00 | "Your Cart" contains "Subtotal: ₹2000.00". | [screenshot](./screenshots/TS-005/13-assertRegionText.png) |
| 14 | The plan is complete; every planned assertion passed. | finish | All planned steps completed and every assertion passed. | [screenshot](./screenshots/TS-005/14-finish.png) |

## Artifacts

- `evidence/logs/*.log.md` - step-by-step agent thought process and actions
- `evidence/screenshots/<scenario>/` - sequential screenshots per step
- `evidence/videos/<scenario>.webm` - screen recording of each scenario
- `evidence/results.json` - machine-readable results

## Guardrails observed in this run

- Max 30 actions per scenario; max 1 self-healing retry per step.
- Loop guard aborts after the same action repeats more than three times.
- Pass/fail is derived only from assertions over observed page content; the agent cannot self-declare success without an explicit finish action.

## Environment

- Node: v24.16.0
- Platform: win32 x64
- Model: gemini-3.5-flash-lite
- Plan source: deterministic plan (no GEMINI_API_KEY configured)
