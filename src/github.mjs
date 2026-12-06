import { readFile } from "node:fs/promises";
import { config, hasGitHubConfig } from "./config.mjs";
import { paths } from "./paths.mjs";

const GITHUB_API = "https://api.github.com";

/**
 * Fetch the mock/target issue. When GitHub credentials are configured the issue
 * is read from the GitHub REST API; otherwise the bundled fixture is used so the
 * agent is runnable without secrets.
 */
export async function getIssue() {
  if (!hasGitHubConfig()) {
    return readFixtureIssue("No GitHub credentials configured - using bundled mock issue.");
  }

  const url = `${GITHUB_API}/repos/${config.githubOwner}/${config.githubRepo}/issues/${config.githubIssueNumber}`;
  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${config.githubToken}`,
      "X-GitHub-Api-Version": "2022-11-28"
    }
  });

  if (!response.ok) {
    throw new Error(`GitHub request failed: ${response.status} ${response.statusText} - ${await response.text()}`);
  }

  const issue = await response.json();
  return {
    title: issue.title,
    body: issue.body || "",
    labels: (issue.labels || []).map((label) => (typeof label === "string" ? label : label.name)).filter(Boolean),
    url: issue.html_url,
    source: "github"
  };
}

async function readFixtureIssue(reason) {
  const raw = await readFile(paths.fixtureIssue, "utf8");
  const title = (raw.match(/^\*\*Title:\*\*\s*(.+)$/m) || [])[1]?.trim() || "Mock GitHub issue";
  const labelsLine = (raw.match(/^\*\*Labels:\*\*\s*(.+)$/m) || [])[1] || "";
  const labels = labelsLine
    .split(",")
    .map((label) => label.replace(/`/g, "").trim())
    .filter(Boolean);

  return {
    title,
    body: raw,
    labels,
    url: "fixtures/mock-issue.md",
    source: "fixture",
    note: reason
  };
}

export function isReadyForQA(issue) {
  const wanted = config.readyLabel.toLowerCase();
  return (issue.labels || []).some((label) => {
    const normalized = String(label).toLowerCase().trim();
    return normalized === wanted || normalized === "rfqa" || normalized === "ready-for-qa";
  });
}

export function assertReadyForQA(issue) {
  if (!isReadyForQA(issue)) {
    throw new Error(
      `Issue "${issue.title}" is not in the Ready for QA state. ` +
        `Found labels: [${(issue.labels || []).join(", ") || "none"}]. Expected "${config.readyLabel}".`
    );
  }
}

/** Parse `- **AC1** text` style acceptance criteria out of an issue body. */
export function parseAcceptanceCriteria(body) {
  const criteria = [];
  const regex = /^-\s*\*\*(AC\d+)\*\*\s*(.+)$/gm;
  let match;
  while ((match = regex.exec(body || "")) !== null) {
    criteria.push({ id: match[1], text: match[2].trim() });
  }
  if (criteria.length) {
    return criteria.sort((a, b) => Number(a.id.slice(2)) - Number(b.id.slice(2)));
  }

  const section = String(body || "").match(
    /(?:^|\n)Acceptance criteria\s*\n([\s\S]*?)(?=\n(?:QA notes|Automation trigger|Out of scope)\b|$)/i
  );
  const items = (section?.[1] || "")
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*-\s*(?:\[[ xX]\]\s*)?(.+?)\s*$/)?.[1])
    .filter(Boolean);

  return items.map((text, index) => {
    const value = text.toLowerCase();
    let id;
    if (/add an available product|add.*product to the cart/.test(value)) id = "AC1";
    else if (/displays?.*(name|unit price|quantity|line total)|name.*unit price.*quantity.*line total/.test(value)) id = "AC2";
    else if (/increase or decrease|change.*quantity|quantity.*increase|quantity.*decrease/.test(value)) id = "AC3";
    else if (/line total.*updates?.*quantity|line total.*changes?/.test(value)) id = "AC4";
    else if (/subtotal.*sum of all line totals|subtotal.*sum/.test(value)) id = "AC5";
    else if (/quantity cannot.*below 1|minimum quantity|quantity.*reduced below 1/.test(value)) id = "AC6";
    else if (/remove.*product|remove.*item/.test(value)) id = "AC7";
    else if (/empty.cart message|empty cart.*message/.test(value)) id = "AC8";
    else if (/subtotal.*updates?.*after.*remov|subtotal.*correctly.*remov/.test(value)) id = "AC9";
    else id = `AC${index + 1}`;
    return { id, text };
  }).sort((a, b) => Number(a.id.slice(2)) - Number(b.id.slice(2)));
}
