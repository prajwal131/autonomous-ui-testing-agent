import { generateJson } from "../llm.mjs";
import { resolveTarget, countMatches } from "./locator.mjs";
import { summarizeObservation } from "./observer.mjs";

const ALLOWED_ACTIONS = new Set(["click", "assertRegionText", "assertPageText", "assertCount", "finish"]);

/** Human-readable "why" for a planned action, used in the agent log. */
export function describeAction(action, observation) {
  switch (action.action) {
    case "click": {
      const { element } = resolveTarget(observation, action.target || {});
      if (!element) {
        return `I need to click "${action.target?.name}" in "${action.target?.region || "the page"}" but I cannot see it yet; I will re-scan.`;
      }
      const candidates = countMatches(observation, {
        role: action.target?.role,
        name: action.target?.name
      });
      return `I see ${candidates} "${element.name}" control(s) in "${element.region}". I will click the one inside "${action.target?.context || "the page"}".`;
    }
    case "assertRegionText":
      return `I will verify the "${action.region}" region contains "${action.value}".`;
    case "assertPageText":
      return `I will verify the page contains "${action.value}".`;
    case "assertCount":
      return `I will verify there are ${action.value} "${action.target?.name || "matching"}" element(s).`;
    case "finish":
    case "done":
      return action.reason || "The scenario is complete.";
    default:
      return `I will run "${action.action}".`;
  }
}

/**
 * Deterministic policy: replays the generated plan. Targets are still resolved
 * semantically against the live page at execution time.
 */
export class ScriptedPolicy {
  constructor(scenario) {
    this.scenario = scenario;
    this.name = "scripted";
  }

  async next(observation, state) {
    if (state.stepIndex >= this.scenario.steps.length) {
      return {
        action: { action: "finish", passed: true, reason: "All planned steps completed and every assertion passed." },
        thought: "The plan is complete; every planned assertion passed."
      };
    }

    const step = this.scenario.steps[state.stepIndex];
    return { action: step, thought: describeAction(step, observation) };
  }
}

const LLM_SYSTEM = `You are an autonomous QA agent controlling a real Chromium browser through a tiny action API.
You receive a semantic snapshot of the page (accessible roles, names, region headings, nearby card text) and
must return exactly ONE JSON object per turn:

{"thought": "one short sentence", "action": {...}}

Allowed actions:
- {"action":"click","target":{"role":"button","name":"Add to Cart","region":"Products","context":"Product A"}}
- {"action":"assertRegionText","region":"Your Cart","value":"Subtotal: ₹1000.00"}
- {"action":"assertPageText","value":"some visible text"}
- {"action":"assertCount","target":{"role":"button","name":"Remove"},"value":1}
- {"action":"finish","passed":true|false,"reason":"..."}

Hard rules (guardrails):
- Never invent elements. Only target controls that appear in the observation.
- Prefer role + accessible name over positional assumptions. Never emit CSS/XPath.
- One action per turn. Do not repeat an action that just failed with the same target.
- If the same action has already succeeded, move on to the next planned check.
- You have a hard step budget shown in the prompt. If it is nearly exhausted, return finish with passed=false.
- If an assertion cannot be verified from the observation, do not claim success.
- Base pass/fail only on observed page content.`;

/** LLM-driven policy: decides each next action from the live observation. */
export class LlmPolicy {
  constructor(scenario) {
    this.scenario = scenario;
    this.name = "llm";
    this.fallback = new ScriptedPolicy(scenario);
  }

  async next(observation, state) {
    const remainingPlan = this.scenario.steps
      .slice(state.stepIndex)
      .map((step, index) => `${index + 1}. ${JSON.stringify(step)}`)
      .join("\n");

    const history = state.history.length
      ? state.history
          .slice(-8)
          .map((entry) => `- ${JSON.stringify(entry.action)} => ${entry.result}`)
          .join("\n")
      : "(no actions yet)";

    const prompt = `Scenario ${this.scenario.id}: ${this.scenario.title}
Acceptance criteria: ${(this.scenario.acceptanceCriteria || []).join(", ") || "see scenario"}
Remaining plan (guidance, adapt if the UI differs):
${remainingPlan || "(plan exhausted - verify and finish)"}

Step budget remaining: ${state.remainingSteps}

Recent history:
${history}

Current page observation:
${JSON.stringify(summarizeObservation(observation))}

Visible page text (truncated):
${observation.text.slice(0, 2500)}

Choose the single next action.`;

    try {
      const result = await generateJson(prompt, { systemInstruction: LLM_SYSTEM, temperature: 0.1 });
      const action = result?.action;
      if (!action || !ALLOWED_ACTIONS.has(action.action)) {
        return this.fallback.next(observation, state);
      }
      return {
        action,
        thought: result.thought || describeAction(action, observation)
      };
    } catch (error) {
      const fallback = await this.fallback.next(observation, state);
      return {
        action: fallback.action,
        thought: `LLM call failed (${error.message}); falling back to the deterministic plan.`
      };
    }
  }
}

export { ALLOWED_ACTIONS };
