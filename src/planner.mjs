import { readFile } from "node:fs/promises";
import { hasLlm } from "./config.mjs";
import { parseAcceptanceCriteria } from "./github.mjs";
import { generateJson } from "./llm.mjs";
import { paths } from "./paths.mjs";

const ALLOWED_ACTIONS = new Set([
  "click",
  "assertRegionText",
  "assertPageText",
  "assertCount"
]);

const CART_SCENARIO_CRITERIA = [
  ["TS-001", ["AC1", "AC2", "AC5"]],
  ["TS-002", ["AC3", "AC4", "AC5"]],
  ["TS-003", ["AC6"]],
  ["TS-004", ["AC7", "AC8", "AC9"]],
  ["TS-005", ["AC5", "AC8", "AC9"]]
];
const ASSERTION_ACTIONS = new Set(["assertRegionText", "assertPageText", "assertCount"]);

function inferCriterionId(text, index) {
  const value = text.toLowerCase();
  if (/add an available product|add.*product to the cart/.test(value)) return "AC1";
  if (/displays?.*(name|unit price|quantity|line total)|name.*unit price.*quantity.*line total/.test(value)) return "AC2";
  if (/increase or decrease|change.*quantity|quantity.*increase|quantity.*decrease/.test(value)) return "AC3";
  if (/line total.*updates?.*quantity|line total.*changes?/.test(value)) return "AC4";
  if (/subtotal.*sum of all line totals|subtotal.*sum/.test(value)) return "AC5";
  if (/quantity cannot.*below 1|minimum quantity|quantity.*reduced below 1/.test(value)) return "AC6";
  if (/remove.*product|remove.*item/.test(value)) return "AC7";
  if (/empty.cart message|empty cart.*message/.test(value)) return "AC8";
  if (/subtotal.*updates?.*after.*remov|subtotal.*correctly.*remov/.test(value)) return "AC9";
  return `AC${index + 1}`;
}

const PLANNER_SYSTEM = `You are a senior QA engineer. You turn a GitHub issue's acceptance criteria into
an executable UI test plan for a browser agent. You never invent features that are not in the issue.
You only use semantic targets (accessible role, name, region heading, nearby context text) - never CSS
selectors or XPath. Every assertion must trace back to an acceptance criterion.`;

export function validatePlan(plan, criteria = []) {
  if (!plan || typeof plan !== "object") return "plan is not an object";
  if (!Array.isArray(plan.scenarios) || plan.scenarios.length === 0) return "plan has no scenarios";
  const scenarioIds = new Set();
  for (const scenario of plan.scenarios) {
    if (
      typeof scenario.id !== "string" ||
      !/^[a-z0-9_-]+$/i.test(scenario.id) ||
      typeof scenario.title !== "string" ||
      !scenario.title
    ) {
      return "a scenario has an invalid or missing id/title";
    }
    if (scenarioIds.has(scenario.id)) return `duplicate scenario id "${scenario.id}"`;
    scenarioIds.add(scenario.id);
    if (!Array.isArray(scenario.steps) || scenario.steps.length === 0) {
      return `scenario ${scenario.id} has no steps`;
    }
    if (!Array.isArray(scenario.acceptanceCriteria)) {
      return `scenario ${scenario.id} has no acceptance criteria mapping`;
    }
    if (!scenario.steps.some((step) => step && ASSERTION_ACTIONS.has(step.action))) {
      return `scenario ${scenario.id} has no assertion steps`;
    }
    for (const step of scenario.steps) {
      if (!step || !ALLOWED_ACTIONS.has(step.action)) {
        return `scenario ${scenario.id} uses unsupported action "${step?.action}"`;
      }
      if (step.action === "click" && (!step.target || !step.target.name)) {
        return `scenario ${scenario.id} has a click without a target name`;
      }
      if (step.action === "assertRegionText" && (!step.region || !step.value)) {
        return `scenario ${scenario.id} has assertRegionText without region/value`;
      }
      if (step.action === "assertPageText" && !step.value) {
        return `scenario ${scenario.id} has assertPageText without a value`;
      }
      if (
        step.action === "assertCount" &&
        (!step.target || !Number.isInteger(Number(step.value)) || Number(step.value) < 0)
      ) {
        return `scenario ${scenario.id} has assertCount without a target and non-negative integer value`;
      }
      if (typeof step.value === "string" && /\$\d/.test(step.value)) {
        return `scenario ${scenario.id} uses dollar currency in an assertion`;
      }
    }
  }

  const criterionIds = new Set(criteria.map((criterion) => criterion.id));
  if (["AC1", "AC2", "AC3", "AC4", "AC5", "AC6", "AC7", "AC8", "AC9"].every((id) => criterionIds.has(id))) {
    if (plan.scenarios.length !== CART_SCENARIO_CRITERIA.length) {
      return `shopping-cart plan must contain exactly ${CART_SCENARIO_CRITERIA.length} scenarios`;
    }
    for (const [id, expectedCriteria] of CART_SCENARIO_CRITERIA) {
      const scenario = plan.scenarios.find((item) => item.id === id);
      if (!scenario) return `shopping-cart plan is missing ${id}`;
      const actual = [...scenario.acceptanceCriteria].sort();
      if (JSON.stringify(actual) !== JSON.stringify([...expectedCriteria].sort())) {
        return `${id} must map to ${expectedCriteria.join(", ")}`;
      }
    }

    const stepsFor = (id) => plan.scenarios.find((scenario) => scenario.id === id).steps;
    const valuesFor = (id) => stepsFor(id).map((step) => String(step.value || ""));
    const clicksFor = (id) => stepsFor(id).filter((step) => step.action === "click");
    const hasAssertionValue = (id, value) =>
      valuesFor(id).some((actual) => actual.toLowerCase().includes(value.toLowerCase()));
    const hasEmptyCartAssertion = (id) =>
      valuesFor(id).some((actual) => actual.toLowerCase().includes("your cart is empty"));

    if (!hasAssertionValue("TS-001", "₹1000.00")) return "TS-001 must assert the ₹1000.00 product total";
    if (!clicksFor("TS-002").some((step) => step.target?.name === "+") || !hasAssertionValue("TS-002", "₹2000.00")) {
      return "TS-002 must increase quantity and assert ₹2000.00";
    }
    if (
      !clicksFor("TS-003").some((step) => step.target?.name === "−") ||
      !hasAssertionValue("TS-003", "Quantity: 1")
    ) {
      return "TS-003 must attempt to decrease quantity and assert it remains 1";
    }
    if (!clicksFor("TS-004").some((step) => step.target?.name === "Remove")) {
      return "TS-004 must click the button named Remove";
    }
    if (!hasEmptyCartAssertion("TS-004")) return "TS-004 must assert the empty-cart message";
    if (!hasAssertionValue("TS-004", "Subtotal: ₹0.00")) {
      return "TS-004 must assert Subtotal: ₹0.00 after removal";
    }
    if (!clicksFor("TS-005").some((step) => step.target?.context?.includes("Product C"))) {
      return "TS-005 must add Product C";
    }
    if (!hasAssertionValue("TS-005", "₹250.00")) return "TS-005 must assert Product C at ₹250.00";
    const ts005Steps = stepsFor("TS-005");
    const productPrices = { "Product A": 1000, "Product B": 500, "Product C": 250 };
    const addedProducts = new Set(
      clicksFor("TS-005")
        .filter((step) => step.target?.name === "Add to Cart")
        .flatMap((step) => Object.keys(productPrices).filter((name) => step.target?.context?.includes(name)))
    );
    if (Object.keys(productPrices).some((name) => !addedProducts.has(name))) {
      return "TS-005 must add Products A, B, and C before asserting the combined subtotal";
    }

    let remainingSubtotal = 1750;
    let sawCombinedSubtotal = false;
    const removedProducts = new Set();
    for (let index = 0; index < ts005Steps.length; index += 1) {
      const step = ts005Steps[index];
      if (step.action === "assertRegionText" && step.value === "Subtotal: ₹1750.00") {
        sawCombinedSubtotal = true;
      }
      if (step.action !== "click" || step.target?.name !== "Remove") continue;
      const productName = Object.keys(productPrices).find((name) => step.target?.context?.includes(name));
      if (!productName || removedProducts.has(productName)) {
        return "TS-005 must remove each product using its matching item context";
      }
      removedProducts.add(productName);
      remainingSubtotal -= productPrices[productName];

      const nextRemoval = ts005Steps.findIndex(
        (candidate, candidateIndex) => candidateIndex > index && candidate.action === "click" && candidate.target?.name === "Remove"
      );
      const endIndex = nextRemoval === -1 ? ts005Steps.length : nextRemoval;
      const expectedSubtotal = `Subtotal: ₹${remainingSubtotal.toFixed(2)}`;
      const subtotalAfterRemoval = ts005Steps
        .slice(index + 1, endIndex)
        .some((candidate) => ASSERTION_ACTIONS.has(candidate.action) && candidate.value === expectedSubtotal);
      if (!subtotalAfterRemoval) {
        return `TS-005 must assert ${expectedSubtotal} after removing ${productName}`;
      }
    }
    if (!sawCombinedSubtotal) return "TS-005 must assert Subtotal: ₹1750.00 before removals";
    if (removedProducts.size !== 3 || remainingSubtotal !== 0) {
      return "TS-005 must remove all three products";
    }
    if (!hasEmptyCartAssertion("TS-005")) return "TS-005 must assert the empty-cart message";
    if (!hasAssertionValue("TS-005", "Subtotal: ₹0.00")) {
      return "TS-005 must assert Subtotal: ₹0.00 after removing all products";
    }
  }
  return null;
}

function buildPlannerPrompt(issue, criteria, feedback = "") {
  return `Issue title: ${issue.title}

Issue body / acceptance criteria:
${issue.body}

Parsed acceptance criteria:
${criteria.map((c) => `${c.id}: ${c.text}`).join("\n")}

${feedback ? `Correction required: ${feedback}\n` : ""}

Return ONE JSON object with this exact shape:
{
  "version": 2,
  "app": { "entry": "index.html" },
  "scenarios": [
    {
      "id": "TS-001",
      "title": "short scenario title",
      "acceptanceCriteria": ["AC1"],
      "steps": [
        { "action": "click", "target": { "role": "button", "name": "Add to Cart", "region": "Products", "context": "Product A" }, "description": "why" },
        { "action": "assertRegionText", "region": "Your Cart", "value": "Quantity: 1", "description": "verify AC4" }
      ]
    }
  ]
}

Rules:
- Use only these actions: click, assertRegionText, assertPageText, assertCount.
- Targets are semantic: role + accessible name, optionally region (section heading) and context
  (text of the card/item containing the control). No CSS, no XPath, no nth-child.
- Cover every acceptance criterion with at least one scenario.
- Keep each scenario focused and under 20 steps.
- Every scenario must contain at least one assertion step. Never return finish/done actions in a plan.
- For this shopping-cart issue, return exactly these five scenarios and criterion mappings:
  TS-001 add product: AC1, AC2, AC5
  TS-002 update quantity: AC3, AC4, AC5
  TS-003 enforce minimum quantity of 1: AC6
  TS-004 remove product: AC7, AC8, AC9
  TS-005 multiple products: AC5, AC8, AC9
- TS-003 must click the button named "−" for Product A, then assert Your Cart contains "Quantity: 1".
- TS-004 must add Product A, assert "Subtotal: ₹1000.00", click the button named "Remove" for
  Product A, then assert "Your cart is empty." and "Subtotal: ₹0.00".
- TS-005 must add Product A, Product B, and Product C; assert all three are present, assert their
  line totals include ₹1000.00, ₹500.00, and ₹250.00, and assert "Subtotal: ₹1750.00". Remove all
  three in any order, asserting the correct remaining subtotal after each removal. For example,
  after removing C the subtotal is ₹1500.00; after B it is ₹1000.00; after A it is ₹0.00. Finish
  by asserting the empty-cart message and zero subtotal.
- Use the exact visible button names "Add to Cart", "+", "−", and "Remove" in targets.
- Use app prices in rupees: Product A ₹1000.00, Product B ₹500.00, Product C ₹250.00.
- Output JSON only.`;
}

export async function getPlan(issue) {
  const criteria = parseAcceptanceCriteria(issue.body);
  const fallback = JSON.parse(await readFile(paths.fallbackPlan, "utf8"));

  if (!hasLlm()) {
    return {
      plan: fallback,
      source: "deterministic plan (no GEMINI_API_KEY configured)",
      criteria
    };
  }

  let feedback = "";
  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const generated = await generateJson(buildPlannerPrompt(issue, criteria, feedback), {
        systemInstruction: PLANNER_SYSTEM,
        temperature: 0.2
      });

      const problem = validatePlan(generated, criteria);
      if (problem) {
        feedback = `The previous JSON plan was rejected because ${problem}. Correct it and return the complete plan.`;
        continue;
      }

      return {
        plan: {
          version: 2,
          source: { kind: "gemini", title: issue.title, labels: issue.labels || [] },
          app: generated.app || { entry: "index.html" },
          scenarios: generated.scenarios
        },
        source: `Gemini plan (${generated.scenarios.length} scenarios)`,
        criteria
      };
    }

    throw new Error(feedback || "Gemini did not return a valid test plan.");
  } catch (error) {
    console.warn(`[planner] Gemini plan rejected (${error.message}); using deterministic plan.`);
    return { plan: fallback, source: `deterministic plan (LLM fallback: ${error.message})`, criteria };
  }
}

function describeStep(step) {
  if (step.description) return step.description;
  if (step.action === "click") return `Click "${step.target?.name}" in ${step.target?.region || "the page"}.`;
  if (step.action === "assertRegionText") return `Verify ${step.region} contains "${step.value}".`;
  if (step.action === "assertPageText") return `Verify the page contains "${step.value}".`;
  return step.action;
}

export function renderScenariosMarkdown(plan, issue, criteria) {
  const lines = [
    "# Functional Test Scenarios",
    "",
    `Source issue: ${issue.title}`,
    "",
    `Issue state: Ready for QA${issue.source === "fixture" ? " (mock fixture)" : ""}`,
    `Labels: ${(issue.labels || []).join(", ")}`,
    ""
  ];

  if (criteria.length) {
    lines.push("## Acceptance Criteria (mapped from the mock GitHub issue)", "");
    for (const criterion of criteria) lines.push(`- **${criterion.id}** ${criterion.text}`);
    lines.push("");
  }

  plan.scenarios.forEach((scenario, index) => {
    const covered = (scenario.acceptanceCriteria || [])
      .map((id) => criteria.find((criterion) => criterion.id === id) || { id, text: "" })
      .filter(Boolean);

    lines.push(`## Scenario ${index + 1}: ${scenario.title}`, "");
    lines.push(`- **Scenario ID:** ${scenario.id}`);
    lines.push(`- **Scenario title:** ${scenario.title}`);
    lines.push(`- **Preconditions:** ${scenario.preconditions || "The shopping cart is empty and the app is loaded."}`);
    lines.push("", "**Test steps:**", "");
    scenario.steps.forEach((step, stepIndex) => lines.push(`${stepIndex + 1}. ${describeStep(step)}`));
    lines.push("");
    lines.push("**Expected result:**");
    const assertions = scenario.steps
      .filter((step) => String(step.action).startsWith("assert"))
      .map((step) => (step.value ? String(step.value) : `${step.target?.name || "element"} count is ${step.value}`));
    lines.push(
      assertions.length
        ? `All assertions pass: ${assertions.join("; ")}.`
        : "All planned UI interactions complete without errors."
    );
    lines.push("", "**Acceptance criteria covered:**", "");
    if (covered.length) {
      for (const criterion of covered) {
        lines.push(`- **${criterion.id}** ${criterion.text}`.trim());
      }
    } else {
      lines.push("- None mapped.");
    }
    lines.push("", "---", "");
  });

  return lines.join("\n");
}
