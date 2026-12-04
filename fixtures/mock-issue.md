# Mock GitHub Issue (simulated "Ready for QA")

**Title:** Build a shopping cart with quantity updates and total calculation

**Labels:** `ready for QA`, `feature`

**Column / state:** Ready for QA (RFQA)

## User story

As a shopper, I want to add products to a cart, change quantities, and see accurate
totals so that I can review my order before checkout.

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

## Out of scope

- Checkout, payments, authentication, persistence across reloads.
