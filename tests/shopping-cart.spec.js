const { test, expect } = require('@playwright/test');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const appUrl = pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;

test.beforeEach(async ({ page }) => {
  // Open the shopping-cart application before each test
  await page.goto(appUrl);
});

test('adds a product and displays its quantity and total', async ({ page }) => {
  const productA = page.locator('.product').filter({ hasText: 'Product A' });

  // Add Product A to the cart
  await productA.getByRole('button', { name: 'Add to Cart' }).click();

  // Find Product A in the cart
  const cartItem = page.locator('.cart-item').filter({ hasText: 'Product A' });

  // Verify quantity, line total, and subtotal
  await expect(cartItem).toContainText('Quantity: 1');
  await expect(cartItem).toContainText('Line total: ₹1000.00');
  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹1000.00');
});

test('updates the subtotal when quantity changes', async ({ page }) => {
  const productA = page.locator('.product').filter({ hasText: 'Product A' });

  // Add Product A twice
  await productA.getByRole('button', { name: 'Add to Cart' }).click();
  await productA.getByRole('button', { name: 'Add to Cart' }).click();

  const cartItem = page.locator('.cart-item').filter({ hasText: 'Product A' });

  // Verify quantity and updated totals
  await expect(cartItem).toContainText('Quantity: 2');
  await expect(cartItem).toContainText('Line total: ₹2000.00');
  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹2000.00');
});

test('removes a product and shows the empty-cart message', async ({ page }) => {
  const productA = page.locator('.product').filter({ hasText: 'Product A' });

  // Add Product A
  await productA.getByRole('button', { name: 'Add to Cart' }).click();

  // Find Product A in the cart and remove it
  const cartItem = page.locator('.cart-item').filter({ hasText: 'Product A' });
  await cartItem.getByRole('button', { name: 'Remove' }).click();

  // Verify the cart is empty and subtotal is zero
  await expect(page.locator('.empty')).toHaveText('Your cart is empty.');
  await expect(page.locator('#subtotal')).toHaveText('Subtotal: ₹0.00');
});