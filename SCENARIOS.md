# Functional Test Scenarios

Source issue: Build a shopping cart with quantity updates and total calculation

Issue state: Ready for QA (simulated)
Labels: Ready for QA

## Scenario 1: Add available product to the cart and verify details

- **Scenario ID:** TS-001
- **Scenario title:** Add available product to the cart and verify details
- **Preconditions:** The shopping cart is empty and the app is loaded.

**Test steps:**

1. Add an available product to the cart
2. Verify cart displays the product name
3. Verify cart displays the unit price
4. Verify cart displays the quantity
5. Verify cart displays the line total

**Expected result:**
All assertions pass: Product A; $10.00; 1; $10.00.

**Acceptance criteria covered:**

- **A shopper can add an available product to the cart.**
- **The cart displays each added product’s name, unit price, quantity, and line total.**

---

## Scenario 2: Update product quantity and verify line total and subtotal

- **Scenario ID:** TS-002
- **Scenario title:** Update product quantity and verify line total and subtotal
- **Preconditions:** The shopping cart is empty and the app is loaded.

**Test steps:**

1. Add product to cart
2. Increase the product quantity
3. Verify quantity is updated to 2
4. Verify line total updates to reflect new quantity
5. Verify cart subtotal equals the line total

**Expected result:**
All assertions pass: 2; $20.00; $20.00.

**Acceptance criteria covered:**

- **The shopper can increase or decrease a product’s quantity.**
- **The line total updates when the quantity changes.**
- **The cart subtotal equals the sum of all line totals.**

---

## Scenario 3: Remove product from cart and check empty state and subtotal update

- **Scenario ID:** TS-003
- **Scenario title:** Remove product from cart and check empty state and subtotal update
- **Preconditions:** The shopping cart is empty and the app is loaded.

**Test steps:**

1. Add product to cart
2. Remove the product from the cart
3. Verify empty-cart message is displayed
4. Verify cart subtotal updates to zero

**Expected result:**
All assertions pass: Your cart is empty; $0.00.

**Acceptance criteria covered:**

- **The shopper can remove a product from the cart.**
- **The cart displays an empty-cart message when no products remain.**
- **The cart subtotal updates correctly after a product is removed.**

---

## Scenario 4: Enforce minimum quantity limit of 1

- **Scenario ID:** TS-004
- **Scenario title:** Enforce minimum quantity limit of 1
- **Preconditions:** The shopping cart is empty and the app is loaded.

**Test steps:**

1. Add product to cart with quantity 1
2. Attempt to decrease quantity below 1
3. Verify quantity remains at 1

**Expected result:**
All assertions pass: 1.

**Acceptance criteria covered:**

- **Quantity cannot be reduced below 1; use a remove action to delete the item.**

---
