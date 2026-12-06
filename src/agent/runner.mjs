import { chromium } from "playwright";
import { promises as fs } from "node:fs";
import path from "node:path";
import { config } from "../config.mjs";
import { paths } from "../paths.mjs";
import { observe } from "./observer.mjs";
import { resolveTarget, findRegion, countMatches } from "./locator.mjs";
import { LlmPolicy, ScriptedPolicy, describeAction } from "./policy.mjs";

class StepFailure extends Error {}

const ASSERTION_ACTIONS = new Set(["assertRegionText", "assertPageText", "assertCount"]);
const safeName = (value) => String(value).replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 40);

function describeMissing(target = {}) {
  const parts = [];
  if (target.role) parts.push(`role=${target.role}`);
  if (target.name) parts.push(`name="${target.name}"`);
  if (target.region) parts.push(`region="${target.region}"`);
  if (target.context) parts.push(`context="${target.context}"`);
  return parts.join(", ") || "element";
}

function suggestVisible(observation) {
  return observation.elements
    .slice(0, 8)
    .map((element) => `${element.role} "${element.name}" (${element.region})`)
    .join("; ");
}

export async function executeAction(page, observation, action, assertions = { ran: 0, passed: 0, failed: 0 }) {
  switch (action.action) {
    case "click": {
      const { element, healed } = resolveTarget(observation, action.target || {});
      if (!element) {
        throw new StepFailure(
          `Could not find ${describeMissing(action.target)}. Visible controls: ${suggestVisible(observation) || "none"}.`
        );
      }
      const locator = page.locator(`[data-agent-id="${element.id}"]`);
      await locator.click({ timeout: config.actionTimeoutMs });
      await page.waitForTimeout(120);
      return {
        ok: true,
        detail: `Clicked "${element.name}" in "${element.region}"${healed ? " (self-healed with a relaxed match)" : ""}.`,
        healed
      };
    }

    case "assertRegionText": {
      const region = findRegion(observation, action.region);
      if (!region) {
        throw new StepFailure(
          `Region "${action.region}" was not found. Known regions: ${Object.keys(observation.regions).join(", ")}.`
        );
      }
      const actual = String(region.text || "");
      if (!actual.toLowerCase().includes(String(action.value).toLowerCase())) {
        throw new StepFailure(
          `Expected "${region.name}" to contain "${action.value}", but it contained "${actual.slice(0, 240)}".`
        );
      }
      return { ok: true, detail: `"${region.name}" contains "${action.value}".` };
    }

    case "assertPageText": {
      if (!String(observation.text || "").toLowerCase().includes(String(action.value).toLowerCase())) {
        throw new StepFailure(
          `Expected the page to contain "${action.value}". Visible text: "${observation.text.slice(0, 240)}".`
        );
      }
      return { ok: true, detail: `Page contains "${action.value}".` };
    }

    case "assertCount": {
      const count = countMatches(observation, action.target || {});
      if (Number(action.value) !== count) {
        throw new StepFailure(
          `Expected ${action.value} ${describeMissing(action.target)} element(s), found ${count}.`
        );
      }
      return { ok: true, detail: `Found exactly ${count} matching element(s).` };
    }

    case "finish":
    case "done":
      if (typeof action.passed !== "boolean") {
        return {
          ok: true,
          terminal: true,
          passed: false,
          detail: "Finish action rejected: passed must be explicitly true or false."
        };
      }
      if (action.passed && (assertions.passed < 1 || assertions.failed > 0)) {
        return {
          ok: true,
          terminal: true,
          passed: false,
          detail: `Finish action rejected: a pass requires at least one passing assertion and no failed assertions (passed ${assertions.passed}, failed ${assertions.failed}).`
        };
      }
      return {
        ok: true,
        terminal: true,
        passed: action.passed,
        detail: action.reason || (action.passed ? "Agent finished after passing assertions." : "Agent marked the scenario as failed.")
      };

    default:
      throw new StepFailure(`Unsupported action "${action.action}".`);
  }
}

/** Execute one action, re-observing and retrying once on failure (self-healing). */
async function executeWithRecovery(page, action, logger, assertions) {
  let lastError;

  for (let attempt = 0; attempt <= config.maxRetriesPerStep; attempt += 1) {
    const observation = await observe(page);
    try {
      const outcome = await executeAction(page, observation, action, assertions);
      if (ASSERTION_ACTIONS.has(action.action)) {
        assertions.ran += 1;
        assertions.passed += 1;
      }
      return { ...outcome, healed: Boolean(outcome.healed) || attempt > 0 };
    } catch (error) {
      lastError = error;
      if (attempt < config.maxRetriesPerStep) {
        logger(`Step failed: ${error.message} Self-healing: re-observing the UI and retrying once.`);
        await page.waitForTimeout(400);
      }
    }
  }

  if (ASSERTION_ACTIONS.has(action.action)) {
    assertions.ran += 1;
    assertions.failed += 1;
  }
  throw lastError;
}

async function screenshot(page, scenarioDir, name) {
  const file = path.join(scenarioDir, `${safeName(name)}.png`);
  try {
    await page.screenshot({ path: file, fullPage: true });
    return file;
  } catch {
    return null;
  }
}

/**
 * Run one scenario with a fresh browser context (and video recording).
 */
export async function runScenario(browser, scenario, { baseUrl, policyKind }) {
  const startedAt = Date.now();
  const scenarioDir = path.join(paths.screenshots, safeName(scenario.id) || "scenario");
  await fs.rm(scenarioDir, { recursive: true, force: true });
  await fs.mkdir(scenarioDir, { recursive: true });

  const context = await browser.newContext({
    viewport: config.viewport,
    recordVideo: { dir: paths.videos, size: config.viewport }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(config.actionTimeoutMs);

  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(String(error)));

  const logLines = [
    `# Agent log - ${scenario.id}: ${scenario.title}`,
    "",
    `- Started: ${new Date().toISOString()}`,
    `- Policy: ${policyKind}`,
    `- Acceptance criteria: ${(scenario.acceptanceCriteria || []).join(", ") || "n/a"}`,
    ""
  ];
  const steps = [];
  const assertions = { ran: 0, passed: 0, failed: 0 };
  const state = { stepIndex: 0, history: [], remainingSteps: config.maxStepsPerScenario };
  const policy = policyKind === "llm" ? new LlmPolicy(scenario) : new ScriptedPolicy(scenario);

  let status = "failed";
  let failureReason = "";
  let videoPath = null;
  let lastSignature = "";
  let repeated = 0;

  const log = (message) => logLines.push(message);

  try {
    await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.waitForTimeout(200);
    await screenshot(page, scenarioDir, "00-initial");

    for (let stepNumber = 1; stepNumber <= config.maxStepsPerScenario; stepNumber += 1) {
      if (Date.now() - startedAt > config.scenarioTimeoutMs) {
        throw new StepFailure(`Scenario timed out after ${config.scenarioTimeoutMs} ms.`);
      }

      const observation = await observe(page);
      const decision = await policy.next(observation, {
        ...state,
        remainingSteps: config.maxStepsPerScenario - stepNumber + 1
      });
      const action = decision.action;
      const thought = decision.thought || describeAction(action, observation);

      // Loop guard: identical action repeated without progress.
      if (!["finish", "done"].includes(action.action)) {
        const signature = JSON.stringify({
          action: action.action,
          target: action.target,
          region: action.region,
          value: action.value
        });
        repeated = signature === lastSignature ? repeated + 1 : 1;
        lastSignature = signature;
        if (repeated > 3) {
          throw new StepFailure(
            `Loop guard triggered: the same "${action.action}" action repeated ${repeated} times without progress.`
          );
        }
      }

      log(`## Step ${stepNumber}`);
      log("");
      log(`**Thought:** ${thought}`);
      log("");
      log("**Action:** \`" + JSON.stringify(action) + "\`");
      log("");

      let outcome;
      try {
        outcome = await executeWithRecovery(page, action, log, assertions);
      } catch (error) {
        const failureShot = await screenshot(page, scenarioDir, `${String(stepNumber).padStart(2, "0")}-failed`);
        steps.push({
          step: stepNumber,
          thought,
          action,
          result: `FAILED: ${error.message}`,
          status: "failed",
          screenshot: failureShot ? path.relative(paths.evidence, failureShot).replaceAll("\\", "/") : null
        });
        log(`**Result:** FAILED - ${error.message}`);
        log("");
        if (failureShot) log(`**Screenshot:** [failure](../screenshots/${scenario.id}/${path.basename(failureShot)})`);
        log("");
        throw error;
      }

      const shot = await screenshot(page, scenarioDir, `${String(stepNumber).padStart(2, "0")}-${safeName(action.action)}`);
      const relativeShot = shot ? path.relative(paths.evidence, shot).replaceAll("\\", "/") : null;

      const stepPassed = !outcome.terminal || outcome.passed === true;
      steps.push({
        step: stepNumber,
        thought,
        action,
        result: outcome.detail,
        status: stepPassed ? "passed" : "failed",
        healed: Boolean(outcome.healed),
        screenshot: relativeShot
      });

      log(`**Result:** ${stepPassed ? "PASS" : "FAIL"} - ${outcome.detail}`);
      if (outcome.healed) log("");
      if (outcome.healed) log("_Self-healing was used for this step._");
      if (relativeShot) log(`**Screenshot:** [${path.basename(relativeShot)}](../screenshots/${scenario.id}/${path.basename(relativeShot)})`);
      log("");

      if (outcome.terminal) {
        status = outcome.passed === true ? "passed" : "failed";
        failureReason = outcome.passed === true ? "" : outcome.detail;
        break;
      }

      state.stepIndex += 1;
      state.remainingSteps -= 1;
      state.history.push({ action, result: outcome.detail });
    }

    if (status === "failed" && !failureReason) {
      failureReason = `Step budget of ${config.maxStepsPerScenario} exhausted before the scenario finished.`;
      log(`**Result:** FAILED - ${failureReason}`);
    }
  } catch (error) {
    status = "failed";
    failureReason = error.message;
    log(`## Scenario failed`);
    log("");
    log(`**Reason:** ${error.message}`);
    log("");
  } finally {
    try {
      await page.screenshot({ path: path.join(scenarioDir, "zz-final.png"), fullPage: true });
    } catch {
      /* page may already be closed */
    }

    const video = page.video();
    await context.close();
    try {
      const original = await video?.path();
      if (original) {
        const destination = path.join(paths.videos, `${scenario.id}.webm`);
        await fs.rm(destination, { force: true });
        await fs.rename(original, destination);
        videoPath = `videos/${scenario.id}.webm`;
      }
    } catch {
      videoPath = null;
    }
  }

  if (consoleErrors.length) {
    log("## Browser console errors");
    log("");
    for (const error of consoleErrors) log(`- ${error}`);
    log("");
  }

  const logFile = path.join(paths.logs, `${scenario.id}.log.md`);
  await fs.writeFile(logFile, logLines.join("\n"), "utf8");

  return {
    id: scenario.id,
    title: scenario.title,
    acceptanceCriteria: scenario.acceptanceCriteria || [],
    status,
    failureReason,
    assertions,
    durationMs: Date.now() - startedAt,
    steps,
    video: videoPath,
    consoleErrors,
    log: `logs/${scenario.id}.log.md`
  };
}

export async function launchBrowser() {
  return chromium.launch({ headless: config.headless });
}
