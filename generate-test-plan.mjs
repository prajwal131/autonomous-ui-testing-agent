import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import { writeFile } from "node:fs/promises";

const { GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO, GITHUB_ISSUE_NUMBER, GEMINI_API_KEY } =
  process.env;

if (!GITHUB_TOKEN || !GITHUB_OWNER || !GITHUB_REPO || !GITHUB_ISSUE_NUMBER) {
  throw new Error("One or more GitHub settings are missing from .env");
}

if (!GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing from .env");
}

// 1. Read the issue from GitHub
const issueUrl =
  `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/issues/${GITHUB_ISSUE_NUMBER}`;

const issueResponse = await fetch(issueUrl, {
  headers: {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${GITHUB_TOKEN}`,
    "X-GitHub-Api-Version": "2022-11-28",
  },
});

if (!issueResponse.ok) {
  throw new Error(`GitHub request failed: ${issueResponse.status} ${await issueResponse.text()}`);
}

const issue = await issueResponse.json();

const isReadyForQA = issue.labels.some(
  (label) => label.name.toLowerCase() === "ready for qa"
);

if (!isReadyForQA) {
  throw new Error('The GitHub issue does not have the "Ready for QA" label.');
}

console.log(`Read issue: ${issue.title}`);

// 2. Ask Gemini to create scenarios from the issue
const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

const prompt = `
You are a careful QA test planner.

Create functional test scenarios using only the issue details below.
Do not invent requirements or assume features that are not described.
Generate only functional test scenarios for the application's stated acceptance criteria.
Do not create scenarios about workflow labels, automation triggers, issue status, or the QA process.
If a requirement cannot be tested from the provided details, mark that requirement "Needs clarification" within a relevant scenario.
If a detail is missing, mark it "Needs clarification" instead of guessing.

For each scenario include:
- Scenario ID
- Scenario title
- Preconditions
- Test steps
- Expected result
- Acceptance criteria covered

Issue title:
${issue.title}

Issue description and acceptance criteria:
${issue.body}
`;

const result = await ai.models.generateContent({
  model: "gemini-3.5-flash-lite",
  contents: prompt,
});

// 3. Save the generated scenarios to SCENARIOS.md
const scenarios = result.text ?? "";

await writeFile(
  "SCENARIOS.md",
  `# Functional Test Scenarios\n\nSource issue: ${issue.title}\n\n${scenarios}\n`,
  "utf8"
);

console.log("\nTest scenarios saved to SCENARIOS.md");
console.log("\n--- AI-GENERATED TEST SCENARIOS ---\n");
console.log(scenarios);