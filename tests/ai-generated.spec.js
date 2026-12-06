const { test, expect } = require('@playwright/test');

const appUrl = process.env.BASE_URL || require('node:url').pathToFileURL(require('node:path').resolve(__dirname, '..', 'index.html')).href;

test.beforeEach(async ({ page }) => {
  await page.goto(appUrl);
});

test('TS-001: Add product to cart and verify details', async ({ page }) => {
  const productsRegion = page.getByRole('region', { name: 'Products' });
  await productsRegion.getByRole('article', { name: 'Product A' }).getByRole('button', { name: 'Add to Cart' }).click();

  const cartRegion = page.getByRole('region', { name: 'Your Cart' });
  const cartItem = cartRegion.getByRole('article', { name: 'Product A' });

  await expect(cartItem.getByRole('heading', { name: 'Product A' })).toBeVisible();
  await expect(cartItem.getByText('Unit price: ₹1000.00')).toBeVisible();
  await expect(cartItem.getByText('Line total: ₹1000.00')).toBeVisible();
  await expect(cartItem.getByText('Quantity: 1')).toBeVisible();

  await expect(page.getByText('Subtotal: ₹1000.00', { exact: true })).toBeVisible();
});

test('TS-002: Update product quantity and verify line total and subtotal', async ({ page }) => {
  const productsRegion = page.getByRole('region', { name: 'Products' });
  await productsRegion.getByRole('article', { name: 'Product A' }).getByRole('button', { name: 'Add to Cart' }).click();

  const cartRegion = page.getByRole('region', { name: 'Your Cart' });
  const cartItem = cartRegion.getByRole('article', { name: 'Product A' });

  await cartItem.getByRole('button', { name: '+' }).click();

  await expect(cartItem.getByText('Quantity: 2')).toBeVisible();
  await expect(cartItem.getByText('Line total: ₹2000.00')).toBeVisible();
  await expect(page.getByText('Subtotal: ₹2000.00', { exact: true })).toBeVisible();
});

test('TS-003: Enforce minimum quantity of 1', async ({ page }) => {
  const productsRegion = page.getByRole('region', { name: 'Products' });
  await productsRegion.getByRole('article', { name: 'Product A' }).getByRole('button', { name: 'Add to Cart' }).click();

  const cartRegion = page.getByRole('region', { name: 'Your Cart' });
  const cartItem = cartRegion.getByRole('article', { name: 'Product A' });

  await cartItem.getByRole('button', { name: '−' }).click();

  await expect(cartItem.getByText('Quantity: 1')).toBeVisible();
});

test('TS-004: Remove product from cart and display empty message', async ({ page }) => {
  const productsRegion = page.getByRole('region', { name: 'Products' });
  await productsRegion.getByRole('article', { name: 'Product A' }).getByRole('button', { name: 'Add to Cart' }).click();

  await expect(page.getByText('Subtotal: ₹1000.00', { exact: true })).toBeVisible();

  const cartRegion = page.getByRole('region', { name: 'Your Cart' });
  const cartItem = cartRegion.getByRole('article', { name: 'Product A' });
  await cartItem.getByRole('button', { name: 'Remove' }).click();

  await expect(page.getByText('Your cart is empty.')).toBeVisible();
  await expect(page.getByText('Subtotal: ₹0.00', { exact: true })).toBeVisible();
});

test('TS-005: Handle multiple products, subtotals, sequential removals, and empty cart', async ({ page }) => {
  const productsRegion = page.getByRole('region', { name: 'Products' });
  await productsRegion.getByRole('article', { name: 'Product A' }).getByRole('button', { name: 'Add to Cart' }).click();
  await productsRegion.getByRole('article', { name: 'Product B' }).getByRole('button', { name: 'Add to Cart' }).click();
  await productsRegion.getByRole('article', { name: 'Product C' }).getByRole('button', { name: 'Add to Cart' }).click();

  const cartRegion = page.getByRole('region', { name: 'Your Cart' });
  const itemA = cartRegion.getByRole('article', { name: 'Product A' });
  const itemB = cartRegion.getByRole('article', { name: 'Product B' });
  const itemC = cartRegion.getByRole('article', { name: 'Product C' });

  await expect(itemA.getByRole('heading', { name: 'Product A' })).toBeVisible();
  await expect(itemB.getByRole('heading', { name: 'Product B' })).toBeVisible();
  await expect(itemC.getByRole('heading', { name: 'Product C' })).toBeVisible();

  await expect(itemA.getByText('Line total: ₹1000.00')).toBeVisible();
  await expect(itemB.getByText('Line total: ₹500.00')).toBeVisible();
  await expect(itemC.getByText('Line total: ₹250.00')).toBeVisible();

  await expect(page.getByText('Subtotal: ₹1750.00', { exact: true })).toBeVisible();

  await itemC.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Subtotal: ₹1500.00', { exact: true })).toBeVisible();

  await itemB.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Subtotal: ₹1000.00', { exact: true })).toBeVisible();

  await itemA.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Your cart is empty.')).toBeVisible();
  await expect(page.getByText('Subtotal: ₹0.00', { exact: true })).toBeVisible();
});