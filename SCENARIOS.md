# Functional Test Scenarios

Source issue: Build a shopping cart with quantity updates and total calculation

Issue state: Ready for QA
Labels: Ready for QA

## Acceptance Criteria (mapped from the mock GitHub issue)

- **AC1** A shopper can add an available product to the cart.
- **AC2** The cart displays each added product’s name, unit price, quantity, and line total.
- **AC3** The shopper can increase or decrease a product’s quantity.
- **AC4** The line total updates when the quantity changes.
- **AC5** The cart subtotal equals the sum of all line totals.
- **AC6** Quantity cannot be reduced below 1; use a remove action to delete the item.
- **AC7** The shopper can remove a product from the cart.
- **AC8** The cart displays an empty-cart message when no products remain.
- **AC9** The cart subtotal updates correctly after a product is removed.

## Scenario 1: Add product to cart and verify details

- **Scenario ID:** TS-001
- **Scenario title:** Add product to cart and verify details
- **Preconditions:** The shopping cart is empty and the app is loaded.

**Test steps:**

1. Add Product A to the shopping cart
2. Verify product name is displayed
3. Verify unit price is displayed
4. Verify quantity is displayed
5. Verify line total is displayed
6. Verify subtotal equals line total

**Expected result:**
All assertions pass: Product A; ₹1000.00; Quantity: 1; Line Total: ₹1000.00; Subtotal: ₹1000.00.

**Acceptance criteria covered:**

- **AC1** A shopper can add an available product to the cart.
- **AC2** The cart displays each added product’s name, unit price, quantity, and line total.
- **AC5** The cart subtotal equals the sum of all line totals.

---

## Scenario 2: Update product quantity and verify line and subtotal updates

- **Scenario ID:** TS-002
- **Scenario title:** Update product quantity and verify line and subtotal updates
- **Preconditions:** The shopping cart is empty and the app is loaded.

**Test steps:**

1. Add Product A to the cart
2. Increase quantity of Product A
3. Verify quantity increased to 2
4. Verify line total updated
5. Verify subtotal updated to match line total
6. Decrease quantity of Product A
7. Verify quantity decreased back to 1
8. Verify line total reverted
9. Verify subtotal reverted

**Expected result:**
All assertions pass: Quantity: 2; Line Total: ₹2000.00; Subtotal: ₹2000.00; Quantity: 1; Line Total: ₹1000.00; Subtotal: ₹1000.00.

**Acceptance criteria covered:**

- **AC3** The shopper can increase or decrease a product’s quantity.
- **AC4** The line total updates when the quantity changes.
- **AC5** The cart subtotal equals the sum of all line totals.

---

## Scenario 3: Enforce minimum quantity of 1

- **Scenario ID:** TS-003
- **Scenario title:** Enforce minimum quantity of 1
- **Preconditions:** The shopping cart is empty and the app is loaded.

**Test steps:**

1. Add Product A to the cart
2. Attempt to decrease quantity below 1
3. Verify quantity remains at 1

**Expected result:**
All assertions pass: Quantity: 1.

**Acceptance criteria covered:**

- **AC6** Quantity cannot be reduced below 1; use a remove action to delete the item.

---

## Scenario 4: Remove product and verify empty cart state and subtotal

- **Scenario ID:** TS-004
- **Scenario title:** Remove product and verify empty cart state and subtotal
- **Preconditions:** The shopping cart is empty and the app is loaded.

**Test steps:**

1. Add Product A to the cart
2. Verify subtotal before removal
3. Remove Product A from the cart
4. Verify empty cart message
5. Verify subtotal is zero

**Expected result:**
All assertions pass: Subtotal: ₹1000.00; Your cart is empty.; Subtotal: ₹0.00.

**Acceptance criteria covered:**

- **AC7** The shopper can remove a product from the cart.
- **AC8** The cart displays an empty-cart message when no products remain.
- **AC9** The cart subtotal updates correctly after a product is removed.

---

## Scenario 5: Manage multiple products, subtotals, and empty cart progression

- **Scenario ID:** TS-005
- **Scenario title:** Manage multiple products, subtotals, and empty cart progression
- **Preconditions:** The shopping cart is empty and the app is loaded.

**Test steps:**

1. Add Product A
2. Add Product B
3. Add Product C
4. Verify Product A is present
5. Verify Product B is present
6. Verify Product C is present
7. Verify line total for Product A
8. Verify line total for Product B
9. Verify line total for Product C
10. Verify combined subtotal of all products
11. Remove Product C
12. Verify subtotal after removing Product C
13. Remove Product B
14. Verify subtotal after removing Product B
15. Remove Product A
16. Verify final empty-cart message
17. Verify final zero subtotal

**Expected result:**
All assertions pass: Product A; Product B; Product C; ₹1000.00; ₹500.00; ₹250.00; Subtotal: ₹1750.00; Subtotal: ₹1500.00; Subtotal: ₹1000.00; Your cart is empty.; Subtotal: ₹0.00.

**Acceptance criteria covered:**

- **AC5** The cart subtotal equals the sum of all line totals.
- **AC8** The cart displays an empty-cart message when no products remain.
- **AC9** The cart subtotal updates correctly after a product is removed.

---
