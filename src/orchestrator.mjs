import { promises as fs } from "node:fs";
import { config, hasLlm } from "./config.mjs";
import { getIssue, assertReadyForQA } from "./github.mjs";
import { getPlan } from "./planner.mjs";
import { paths } from "./paths.mjs";
import { startStaticServer } from "./server.mjs";
import { launchBrowser, runScenario } from "./agent/runner.mjs";
import { writeReport } from "./report.mjs";

function resolvePolicy(override) {
  const requested = String(override || config.policy || "auto").toLowerCase();

  if (requested === "auto") return hasLlm() ? "llm" : "scripted";
  if (requested === "llm" && !hasLlm()) {
    throw new Error("AGENT_POLICY=llm requires GEMINI_API_KEY. Add it to .env or use AGENT_POLICY=scripted.");
  }
  if (!["llm", "scripted"].includes(requested)) {
    throw new Error(`Unknown AGENT_POLICY "${requested}". Use auto, llm or scripted.`);
  }
  return requested;
}

async function ensureDirectories() {
  for (const directory of [paths.evidence, paths.screenshots, paths.videos, paths.logs]) {
    await fs.mkdir(directory, { recursive: true });
  }
}

/**
 * End-to-end agent run: issue -> plan -> browser execution -> evidence report.
 */
export async function runAgent({ policy: policyOverride } = {}) {
  const startedAt = new Date();
  await ensureDirectories();

  let issue = null;
  let plan = null;
  let planSource = null;
  let criteria = [];
  let policyKind = "scripted";
  let baseUrl = null;
  let server = null;
  let browser = null;
  let fatalError = null;
  const results = [];

  try {
    policyKind = resolvePolicy(policyOverride);

    issue = await getIssue();
    assertReadyForQA(issue);

    console.log(`[agent] Issue: ${issue.title} (${issue.labels.join(", ")})`);

    const planned = await getPlan(issue);
    plan = planned.plan;
    planSource = planned.source;
    criteria = planned.criteria;

    console.log(`[agent] Plan: ${planSource}`);
    console.log(`[agent] Policy: ${policyKind}`);

    if (config.baseUrl) {
      baseUrl = config.baseUrl;
    } else {
      server = await startStaticServer(paths.root);
      baseUrl = server.url;
    }

    console.log(`[agent] Target: ${baseUrl}`);
    browser = await launchBrowser();

    for (const scenario of plan.scenarios) {
      console.log(`[agent] Running ${scenario.id}: ${scenario.title}`);
      const result = await runScenario(browser, scenario, { baseUrl, policyKind });
      results.push(result);
      console.log(`[agent] ${scenario.id} -> ${result.status.toUpperCase()} (${result.steps.length} steps)`);
    }
  } catch (error) {
    fatalError = error.message;
    console.error(`[agent] Blocked: ${error.message}`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await server.close().catch(() => {});
  }

  const report = await writeReport({
    issue,
    plan,
    planSource,
    criteria,
    policyKind,
    model: config.model,
    baseUrl,
    startedAt,
    results,
    fatalError,
    maxStepsPerScenario: config.maxStepsPerScenario,
    maxRetriesPerStep: config.maxRetriesPerStep
  });

  return { ...report, results, fatalError };
}
