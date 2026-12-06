import { promises as fs } from "node:fs";
import { paths } from "./paths.mjs";

const escapeCell = (value) => String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

function summaryOf(results) {
  const passed = results.filter((result) => result.status === "passed").length;
  return {
    total: results.length,
    passed,
    failed: results.length - passed,
    durationMs: results.reduce((total, result) => total + result.durationMs, 0)
  };
}

function formatDuration(ms) {
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

function renderScenario(result) {
  const lines = [];
  const icon = result.status === "passed" ? "PASS" : "FAIL";

  lines.push(`### ${result.id} - ${result.title}`, "");
  lines.push(`**Status:** ${icon}  `);
  lines.push(`**Duration:** ${formatDuration(result.durationMs)}  `);
  lines.push(`**Acceptance criteria:** ${result.acceptanceCriteria.join(", ") || "n/a"}  `);
  lines.push(
    `**Assertions:** ${result.assertions?.ran || 0} run; ${result.assertions?.passed || 0} passed / ${result.assertions?.failed || 0} failed  `
  );
  lines.push(`**Video:** ${result.video ? `[${result.id}.webm](./${result.video})` : "not captured"}  `);
  lines.push(`**Agent log:** [${result.id}.log.md](./${result.log})`);

  if (result.failureReason) {
    lines.push("", `> **Failure reason:** ${result.failureReason}`);
  }

  lines.push("", "| # | Agent thought | Action | Result | Evidence |", "|---|---|---|---|---|");
  for (const step of result.steps) {
    const action =
      step.action.action === "click"
        ? `click "${step.action.target?.name}"`
        : `${step.action.action} ${step.action.region || ""} ${step.action.value ?? ""}`.trim();
    const evidence = step.screenshot ? `[screenshot](./${step.screenshot})` : "-";
    lines.push(
      `| ${step.step} | ${escapeCell(step.thought)} | ${escapeCell(action)} | ${escapeCell(step.result)} | ${evidence} |`
    );
  }

  if (result.consoleErrors.length) {
    lines.push("", "**Browser console errors:**", "");
    for (const error of result.consoleErrors) lines.push(`- \`${error}\``);
  }

  lines.push("");
  return lines.join("\n");
}

export async function writeReport(meta) {
  const { issue, plan, planSource, criteria, policyKind, baseUrl, startedAt, results, fatalError } = meta;
  const summary = summaryOf(results);
  const finishedAt = new Date();
  const overall = fatalError ? "BLOCKED" : summary.failed === 0 ? "PASSED" : "FAILED";

  const payload = {
    run: {
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      durationMs: finishedAt - startedAt,
      policy: policyKind,
      model: policyKind === "llm" ? meta.model : null,
      baseUrl,
      planSource
    },
    issue: issue
      ? { title: issue.title, source: issue.source, labels: issue.labels, url: issue.url }
      : null,
    acceptanceCriteria: criteria || [],
    summary,
    scenarios: results,
    fatalError: fatalError || null
  };

  await fs.writeFile(paths.results, JSON.stringify(payload, null, 2), "utf8");

  const lines = [
    "# Test Execution Report",
    "",
    `**Overall result:** ${overall}`,
    "",
    `- Generated: ${finishedAt.toISOString()}`,
    `- Duration: ${formatDuration(finishedAt - startedAt)}`,
    `- Scenarios: ${summary.passed} passed / ${summary.failed} failed / ${summary.total} total`,
    `- Policy: ${policyKind}${policyKind === "llm" ? ` (${meta.model})` : ""}`,
    `- Target: ${baseUrl || "not started"}`,
    "",
    "## Source",
    ""
  ];

  if (issue) {
    lines.push(`- Issue: **${issue.title}**`);
    lines.push(`- Source: ${issue.source}${issue.url ? ` (${issue.url})` : ""}`);
    lines.push(`- Labels: ${(issue.labels || []).join(", ") || "none"}`);
  } else {
    lines.push("- Issue: not ingested");
  }
  lines.push(`- Test plan: ${planSource || "n/a"}`);
  if (plan) lines.push(`- Scenarios: ${plan.scenarios.map((scenario) => scenario.id).join(", ")}`);
  lines.push("");

  if (criteria?.length) {
    lines.push("## Acceptance criteria", "");
    for (const criterion of criteria) lines.push(`- **${criterion.id}** ${criterion.text}`);
    lines.push("");
  }

  lines.push("## Summary", "");
  lines.push("| Scenario | Title | Status | Steps | Duration |");
  lines.push("|---|---|---|---|---|");
  for (const result of results) {
    lines.push(
      `| ${result.id} | ${escapeCell(result.title)} | **${result.status.toUpperCase()}** | ${result.steps.length} | ${formatDuration(
        result.durationMs
      )} |`
    );
  }
  lines.push("");

  if (fatalError) {
    lines.push("## Blocking error", "", "```", fatalError, "```", "");
  }

  lines.push("## Scenario details", "");
  for (const result of results) lines.push(renderScenario(result));

  lines.push(
    "## Artifacts",
    "",
    "- `evidence/logs/*.log.md` - step-by-step agent thought process and actions",
    "- `evidence/screenshots/<scenario>/` - sequential screenshots per step",
    "- `evidence/videos/<scenario>.webm` - screen recording of each scenario",
    "- `evidence/results.json` - machine-readable results",
    "",
    "## Guardrails observed in this run",
    "",
    `- Max ${meta.maxStepsPerScenario} actions per scenario; max ${meta.maxRetriesPerStep} self-healing retry per step.`,
    "- Loop guard aborts after the same action repeats more than three times.",
    "- A finish action must provide an explicit boolean `passed` value.",
    "- A scenario can pass only after at least one assertion has passed and no assertion has failed.",
    "",
    "## Environment",
    "",
    `- Node: ${process.version}`,
    `- Platform: ${process.platform} ${process.arch}`,
    `- Model: ${policyKind === "llm" ? meta.model || "unknown" : "not used"}`,
    `- Plan source: ${planSource || "n/a"}`,
    ""
  );

  await fs.writeFile(paths.report, lines.join("\n"), "utf8");
  return { reportPath: paths.report, resultsPath: paths.results, summary, overall };
}
