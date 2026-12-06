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

test('observer keeps cart item context while using its section as the region', async ({ page }) => {
  await page.setContent(`
    <section aria-labelledby="cart-heading">
      <h2 id="cart-heading">Your Cart</h2>
      <article aria-labelledby="a-heading">
        <h3 id="a-heading">Product A</h3><p>Unit price: ₹1000.00</p>
        <button>Remove</button>
      </article>
      <article aria-labelledby="b-heading">
        <h3 id="b-heading">Product B</h3><p>Unit price: ₹500.00</p>
        <button>Remove</button>
      </article>
      <article aria-labelledby="c-heading">
        <h3 id="c-heading">Product C</h3><p>Unit price: ₹250.00</p>
        <button>Remove</button>
      </article>
    </section>
  `);
  const { observe } = await import('../src/agent/observer.mjs');
  const { resolveTarget } = await import('../src/agent/locator.mjs');
  const snapshot = await observe(page);

  const result = resolveTarget(snapshot, {
    role: 'button',
    name: 'Remove',
    region: 'Your Cart',
    context: 'Product C Unit price: ₹250.00 Remove'
  });

  expect(result.element.region).toBe('Your Cart');
  expect(result.element.context).toContain('Product C');
  expect(result.healed).toBe(false);
});

test('finish without an explicit passed boolean cannot pass', async () => {
  const { executeAction } = await import('../src/agent/runner.mjs');

  const result = await executeAction(null, observation, { action: 'finish' }, {
    ran: 1,
    passed: 1,
    failed: 0
  });

  expect(result.terminal).toBe(true);
  expect(result.passed).toBe(false);
  expect(result.detail).toContain('passed must be explicitly true or false');
});

test('early finish cannot pass before any assertion', async () => {
  const { executeAction } = await import('../src/agent/runner.mjs');

  const result = await executeAction(null, observation, { action: 'finish', passed: true }, {
    ran: 0,
    passed: 0,
    failed: 0
  });

  expect(result.terminal).toBe(true);
  expect(result.passed).toBe(false);
  expect(result.detail).toContain('at least one passing assertion');
});

test('finish cannot pass when an assertion failed', async () => {
  const { executeAction } = await import('../src/agent/runner.mjs');

  const result = await executeAction(null, observation, { action: 'finish', passed: true }, {
    ran: 2,
    passed: 1,
    failed: 1
  });

  expect(result.passed).toBe(false);
});

test('plan without assertions is rejected', async () => {
  const { validatePlan } = await import('../src/planner.mjs');

  const problem = validatePlan({
    scenarios: [{
      id: 'TS-001',
      title: 'Click without verification',
      acceptanceCriteria: ['AC1'],
      steps: [{ action: 'click', target: { name: 'Add to Cart' } }]
    }]
  });

  expect(problem).toContain('has no assertion steps');
});

test('plan with an unknown action is rejected', async () => {
  const { validatePlan } = await import('../src/planner.mjs');

  const problem = validatePlan({
    scenarios: [{
      id: 'TS-001',
      title: 'Unknown action',
      acceptanceCriteria: ['AC1'],
      steps: [
        { action: 'assertPageText', value: 'ready' },
        { action: 'typeText', value: 'unexpected' }
      ]
    }]
  });

  expect(problem).toContain('uses unsupported action "typeText"');
});
