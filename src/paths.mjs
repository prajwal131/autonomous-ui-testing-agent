import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const paths = {
  root: ROOT,
  index: path.join(ROOT, "index.html"),
  evidence: path.join(ROOT, "evidence"),
  screenshots: path.join(ROOT, "evidence", "screenshots"),
  videos: path.join(ROOT, "evidence", "videos"),
  logs: path.join(ROOT, "evidence", "logs"),
  report: path.join(ROOT, "evidence", "TEST_EXECUTION_REPORT.md"),
  results: path.join(ROOT, "evidence", "results.json"),
  fallbackPlan: path.join(ROOT, "plans", "shopping-cart.plan.json"),
  fixtureIssue: path.join(ROOT, "fixtures", "mock-issue.md"),
  scenarios: path.join(ROOT, "SCENARIOS.md")
};
