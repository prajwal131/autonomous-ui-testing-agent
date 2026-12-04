import "dotenv/config";

const asBool = (value, fallback) => {
  if (value === undefined || value === "") return fallback;
  return String(value).toLowerCase() !== "false";
};

export const config = {
  // GitHub issue ingestion
  githubToken: process.env.GITHUB_TOKEN || "",
  githubOwner: process.env.GITHUB_OWNER || "",
  githubRepo: process.env.GITHUB_REPO || "",
  githubIssueNumber: process.env.GITHUB_ISSUE_NUMBER || "",
  readyLabel: process.env.READY_LABEL || "ready for qa",

  // LLM
  geminiKey: process.env.GEMINI_API_KEY || "",
  model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",

  // Agent
  policy: (process.env.AGENT_POLICY || "auto").toLowerCase(),
  headless: asBool(process.env.AGENT_HEADLESS, true),
  baseUrl: process.env.BASE_URL || "",
  appEntry: "index.html",
  // Hard guardrail against runaway LLM loops (see TEST_PLAN.md).
  maxStepsPerScenario: Number(process.env.AGENT_MAX_STEPS || 0) || 30,
  maxRetriesPerStep: Number(process.env.AGENT_MAX_RETRIES || 1),
  actionTimeoutMs: Number(process.env.AGENT_ACTION_TIMEOUT_MS || 5000),
  scenarioTimeoutMs: Number(process.env.AGENT_SCENARIO_TIMEOUT_MS || 90000),
  viewport: { width: 1280, height: 850 }
};

export const hasGitHubConfig = () =>
  Boolean(config.githubToken && config.githubOwner && config.githubRepo && config.githubIssueNumber);

export const hasLlm = () => Boolean(config.geminiKey);
