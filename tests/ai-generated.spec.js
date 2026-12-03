const { test, expect } = require('@playwright/test');

const APP_URL = 'file:///C:/Users/prajw/shopping-cart-app/index.html';

test.beforeEach(async ({ page }) => {
  await page.goto(APP_URL);
});

test('TS-001: Add an available product to the cart', async ({ page }) => {
  await expect(page.locator('#cart')).toHaveText('Your cart is empty.');
  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹0.00');

  const productCard = page.locator('.product').filter({ hasText: 'Product A' });
  await productCard.getByRole('button', { name: 'Add to Cart' }).click();

  const cartItem = page.locator('.cart-item');
  await expect(cartItem.locator('h3')).toHaveText('Product A');
  await expect(cartItem).toContainText('Unit price: ₹1000.00');
  await expect(cartItem).toContainText('Quantity: 1');
  await expect(cartItem).toContainText('Line total: ₹1000.00');

  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹1000.00');
});

test('TS-002: Update product quantity and verify line total and subtotal updates', async ({ page }) => {
  const productCard = page.locator('.product').filter({ hasText: 'Product A' });
  await productCard.getByRole('button', { name: 'Add to Cart' }).click();

  const cartItem = page.locator('.cart-item');
  await expect(cartItem).toContainText('Quantity: 1');
  await expect(cartItem).toContainText('Line total: ₹1000.00');
  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹1000.00');

  await cartItem.getByRole('button', { name: '+' }).click();
  await expect(cartItem).toContainText('Quantity: 2');
  await expect(cartItem).toContainText('Line total: ₹2000.00');
  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹2000.00');

  await cartItem.getByRole('button', { name: '−' }).click();
  await expect(cartItem).toContainText('Quantity: 1');
  await expect(cartItem).toContainText('Line total: ₹1000.00');
  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹1000.00');
});

test('TS-003: Attempt to reduce product quantity below 1', async ({ page }) => {
  const productCard = page.locator('.product').filter({ hasText: 'Product A' });
  await productCard.getByRole('button', { name: 'Add to Cart' }).click();

  const cartItem = page.locator('.cart-item');
  await expect(cartItem).toContainText('Quantity: 1');

  await cartItem.getByRole('button', { name: '−' }).click();
  await expect(cartItem).toContainText('Quantity: 1');
  await expect(cartItem).toContainText('Line total: ₹1000.00');
  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹1000.00');
});

test('TS-004: Remove a product from the cart and verify subtotal and empty-cart message', async ({ page }) => {
  const productCard = page.locator('.product').filter({ hasText: 'Product A' });
  await productCard.getByRole('button', { name: 'Add to Cart' }).click();

  await expect(page.locator('.cart-item')).toHaveCount(1);
  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹1000.00');

  await page.locator('.cart-item').getByRole('button', { name: 'Remove' }).click();

  await expect(page.locator('.cart-item')).toHaveCount(0);
  await expect(page.locator('#cart')).toHaveText('Your cart is empty.');
  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹0.00');
});

test('TS-005: Verify line totals and subtotal with multiple products in the cart', async ({ page }) => {
  const productA = page.locator('.product').filter({ hasText: 'Product A' });
  const productB = page.locator('.product').filter({ hasText: 'Product B' });

  await productA.getByRole('button', { name: 'Add to Cart' }).click();
  await productB.getByRole('button', { name: 'Add to Cart' }).click();

  const cartItems = page.locator('.cart-item');
  await expect(cartItems).toHaveCount(2);

  const itemA = cartItems.filter({ hasText: 'Product A' });
  const itemB = cartItems.filter({ hasText: 'Product B' });

  await expect(itemA).toContainText('Unit price: ₹1000.00');
  await expect(itemA).toContainText('Quantity: 1');
  await expect(itemA).toContainText('Line total: ₹1000.00');

  await expect(itemB).toContainText('Unit price: ₹500.00');
  await expect(itemB).toContainText('Quantity: 1');
  await expect(itemB).toContainText('Line total: ₹500.00');

  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹1500.00');

  await itemB.getByRole('button', { name: '+' }).click();

  await expect(itemB).toContainText('Quantity: 2');
  await expect(itemB).toContainText('Line total: ₹1000.00');

  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹2000.00');
});