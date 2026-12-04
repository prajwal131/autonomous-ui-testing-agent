import { promises as fs } from "node:fs";
import { getIssue, assertReadyForQA, parseAcceptanceCriteria } from "./src/github.mjs";
import { getPlan, renderScenariosMarkdown } from "./src/planner.mjs";
import { paths } from "./src/paths.mjs";

async function main() {
  const issue = await getIssue();
  assertReadyForQA(issue);

  const criteria = parseAcceptanceCriteria(issue.body);
  const { plan, source } = await getPlan(issue);

  const markdown = renderScenariosMarkdown(plan, issue, criteria);
  await fs.writeFile(paths.scenarios, markdown, "utf8");

  console.log(`[plan] Issue: ${issue.title}`);
  console.log(`[plan] Ready for QA: yes (${issue.labels.join(", ")})`);
  console.log(`[plan] Planner: ${source}`);
  console.log(`[plan] Wrote ${plan.scenarios.length} scenarios to ${paths.scenarios}`);
  for (const scenario of plan.scenarios) {
    console.log(`  - ${scenario.id}: ${scenario.title} (${scenario.steps.length} steps)`);
  }
}

main().catch((error) => {
  console.error(`[plan] ${error.message}`);
  process.exitCode = 1;
});
