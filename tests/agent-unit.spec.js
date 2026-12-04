const { test, expect } = require('@playwright/test');

const observation = {
  elements: [
    {
      id: 'agent-1',
      role: 'button',
      name: 'Add to Cart',
      region: 'Products',
      context: 'Product A Price: 1000 Add to Cart',
      disabled: false
    },
    {
      id: 'agent-2',
      role: 'button',
      name: 'Add to Cart',
      region: 'Products',
      context: 'Product B Price: 500 Add to Cart',
      disabled: false
    },
    {
      id: 'agent-3',
      role: 'button',
      name: 'Remove',
      region: 'Your Cart',
      context: 'Product A Unit price: 1000 Remove',
      disabled: false
    }
  ],
  regions: { Products: 'Product A Product B', 'Your Cart': 'Your cart is empty.' }
};

test('semantic resolver disambiguates same-name controls by card context', async () => {
  const { resolveTarget } = await import('../src/agent/locator.mjs');

  const result = resolveTarget(observation, {
    role: 'button',
    name: 'Add to Cart',
    region: 'Products',
    context: 'Product B'
  });

  expect(result.element.id).toBe('agent-2');
  expect(result.healed).toBe(false);
});

test('self-healing relaxes a stale region and still resolves the control', async () => {
  const { resolveTarget } = await import('../src/agent/locator.mjs');

  // The app renamed the "Products" section, so the stored region is stale.
  const result = resolveTarget(observation, {
    role: 'button',
    name: 'Add to Cart',
    region: 'Catalogue',
    context: 'Product A'
  });

  expect(result.element.id).toBe('agent-1');
  expect(result.healed).toBe(true);
});

test('region lookup ignores heading whitespace and casing', async () => {
  const { findRegion } = await import('../src/agent/locator.mjs');

  const region = findRegion(observation, '  your   cart ');
  expect(region.text).toContain('Your cart is empty.');
});
