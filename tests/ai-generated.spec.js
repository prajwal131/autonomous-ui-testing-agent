const { test, expect } = require('@playwright/test');

const appUrl = require('node:url').pathToFileURL(require('node:path').resolve(__dirname, '..', 'index.html')).href;

test.beforeEach(async ({ page }) => {
  await page.goto(appUrl);
});

test('TS-001: Add available product to the cart and verify details', async ({ page }) => {
  const productSection = page.locator('.product', { hasText: 'Product A' });
  await productSection.getByRole('button', { name: 'Add to Cart' }).click();

  const cartItem = page.locator('.cart-item');
  await expect(cartItem.getByRole('heading', { name: 'Product A' })).toBeVisible();
  await expect(cartItem.getByText('Unit price: ₹1000.00')).toBeVisible();
  await expect(cartItem.getByText('Quantity: 1')).toBeVisible();
  await expect(cartItem.getByText('Line total: ₹1000.00')).toBeVisible();
});

test('TS-002: Update product quantity and verify line total and subtotal', async ({ page }) => {
  const productSection = page.locator('.product', { hasText: 'Product A' });
  await productSection.getByRole('button', { name: 'Add to Cart' }).click();

  const cartItem = page.locator('.cart-item');
  await cartItem.getByRole('button', { name: '+' }).click();

  await expect(cartItem.getByText('Quantity: 2')).toBeVisible();
  await expect(cartItem.getByText('Line total: ₹2000.00')).toBeVisible();
  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹2000.00');
});

test('TS-003: Remove product from cart and check empty state and subtotal update', async ({ page }) => {
  const productSection = page.locator('.product', { hasText: 'Product A' });
  await productSection.getByRole('button', { name: 'Add to Cart' }).click();

  const cartItem = page.locator('.cart-item');
  await cartItem.getByRole('button', { name: 'Remove' }).click();

  await expect(page.locator('#cart')).toHaveText('Your cart is empty.');
  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹0.00');
});

test('TS-004: Enforce minimum quantity limit of 1', async ({ page }) => {
  const productSection = page.locator('.product', { hasText: 'Product A' });
  await productSection.getByRole('button', { name: 'Add to Cart' }).click();

  const cartItem = page.locator('.cart-item');
  await cartItem.getByRole('button', { name: '−' }).click();

  await expect(cartItem.getByText('Quantity: 1')).toBeVisible();
});