import { readFile } from "node:fs/promises";
import { hasLlm } from "./config.mjs";
import { parseAcceptanceCriteria } from "./github.mjs";
import { generateJson } from "./llm.mjs";
import { paths } from "./paths.mjs";

const ALLOWED_ACTIONS = new Set([
  "click",
  "assertRegionText",
  "assertPageText",
  "assertCount",
  "finish",
  "done"
]);

const PLANNER_SYSTEM = `You are a senior QA engineer. You turn a GitHub issue's acceptance criteria into
an executable UI test plan for a browser agent. You never invent features that are not in the issue.
You only use semantic targets (accessible role, name, region heading, nearby context text) - never CSS
selectors or XPath. Every assertion must trace back to an acceptance criterion.`;

export function validatePlan(plan) {
  if (!plan || typeof plan !== "object") return "plan is not an object";
  if (!Array.isArray(plan.scenarios) || plan.scenarios.length === 0) return "plan has no scenarios";
  for (const scenario of plan.scenarios) {
    if (!scenario.id || !scenario.title) return "a scenario is missing id/title";
    if (!Array.isArray(scenario.steps) || scenario.steps.length === 0) {
      return `scenario ${scenario.id} has no steps`;
    }
    for (const step of scenario.steps) {
      if (!ALLOWED_ACTIONS.has(step.action)) {
        return `scenario ${scenario.id} uses unsupported action "${step.action}"`;
      }
      if (step.action === "click" && (!step.target || !step.target.name)) {
        return `scenario ${scenario.id} has a click without a target name`;
      }
      if (step.action === "assertRegionText" && (!step.region || !step.value)) {
        return `scenario ${scenario.id} has assertRegionText without region/value`;
      }
    }
  }
  return null;
}

function buildPlannerPrompt(issue, criteria) {
  return `Issue title: ${issue.title}

Issue body / acceptance criteria:
${issue.body}

Parsed acceptance criteria:
${criteria.map((c) => `${c.id}: ${c.text}`).join("\n")}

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

  try {
    const generated = await generateJson(buildPlannerPrompt(issue, criteria), {
      systemInstruction: PLANNER_SYSTEM,
      temperature: 0.2
    });

    const problem = validatePlan(generated);
    if (problem) throw new Error(problem);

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
    `Issue state: Ready for QA (simulated${issue.source === "fixture" ? " mock issue" : ""})`,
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
