# Functional Test Scenarios

Source issue: Build a shopping cart with quantity updates and total calculation

### Scenario 1: Add an available product to the cart
- **Scenario ID:** TS-001
- **Scenario title:** Add an available product to the cart
- **Preconditions:** The shopping cart is empty, and at least one available product is displayed.
- **Test steps:**
  1. Select an available product.
  2. Trigger the action to add the product to the cart.
  3. Navigate to or view the shopping cart.
- **Expected result:** The added product appears in the cart displaying its name, unit price, quantity, and line total. The cart subtotal reflects the product's line total.
- **Acceptance criteria covered:**
  - A shopper can add an available product to the cart.
  - The cart displays each added product’s name, unit price, quantity, and line total.

---

### Scenario 2: Increase and decrease product quantity and verify line total updates
- **Scenario ID:** TS-002
- **Scenario title:** Update product quantity and verify line total and subtotal updates
- **Preconditions:** A product is already added to the shopping cart with a quantity of 1.
- **Test steps:**
  1. Increase the product's quantity (e.g., from 1 to 2).
  2. Observe the line total and subtotal.
  3. Decrease the product's quantity back to 1.
  4. Observe the line total and subtotal.
- **Expected result:** The line total updates correctly when the quantity increases and decreases. The cart subtotal updates to equal the sum of all line totals.
- **Acceptance criteria covered:**
  - The shopper can increase or decrease a product’s quantity.
  - The line total updates when the quantity changes.
  - The cart subtotal equals the sum of all line totals.

---

### Scenario 3: Prevent reducing quantity below 1
- **Scenario ID:** TS-003
- **Scenario title:** Attempt to reduce product quantity below 1
- **Preconditions:** A product is in the shopping cart with a quantity of 1.
- **Test steps:**
  1. Attempt to decrease the product's quantity below 1 (e.g., click decrease when quantity is 1, or type 0).
- **Expected result:** The quantity cannot be reduced below 1 (Needs clarification: exact UI prevention mechanism, such as disabled button or validation error message).
- **Acceptance criteria covered:**
  - Quantity cannot be reduced below 1; use a remove action to delete the item.

---

### Scenario 4: Remove a product from the cart and verify subtotal and empty-cart behavior
- **Scenario ID:** TS-004
- **Scenario title:** Remove a product from the cart and verify subtotal and empty-cart message
- **Preconditions:** Exactly one product is in the shopping cart.
- **Test steps:**
  1. Trigger the remove action for the product in the cart.
  2. Observe the cart contents, subtotal, and messages displayed.
- **Expected result:** The product is removed from the cart, the cart subtotal updates correctly (to zero or removes the total), and an empty-cart message is displayed.
- **Acceptance criteria covered:**
  - The shopper can remove a product from the cart.
  - The cart displays an empty-cart message when no products remain.
  - The cart subtotal updates correctly after a product is removed.

---

### Scenario 5: Cart calculations with multiple products
- **Scenario ID:** TS-005
- **Scenario title:** Verify line totals and subtotal with multiple products in the cart
- **Preconditions:** The shopping cart is empty.
- **Test steps:**
  1. Add multiple distinct available products to the cart.
  2. Modify the quantity of at least one product.
  3. Observe each product's line total and the cart subtotal.
- **Expected result:** Each product displays its correct name, unit price, quantity, and line total. The cart subtotal equals the sum of all line totals.
- **Acceptance criteria covered:**
  - The cart displays each added product’s name, unit price, quantity, and line total.
  - The line total updates when the quantity changes.
  - The cart subtotal equals the sum of all line totals.
