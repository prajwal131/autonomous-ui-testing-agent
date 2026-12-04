require("dotenv").config();

const REQUIRED = ["GITHUB_TOKEN", "GITHUB_OWNER", "GITHUB_REPO", "GITHUB_ISSUE_NUMBER"];

async function main() {
  const missing = REQUIRED.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(
      `Missing GitHub settings in .env: ${missing.join(", ")}\n` +
      "Create it from .env.example (PowerShell: Copy-Item .env.example .env), then fill in the values."
    );
  }

  const { GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO, GITHUB_ISSUE_NUMBER } = process.env;
  const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/issues/${GITHUB_ISSUE_NUMBER}`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28"
    }
  });

  if (!response.ok) {
    throw new Error(`GitHub request failed: ${response.status} ${response.statusText}`);
  }

  const issue = await response.json();
  const labels = (issue.labels || []).map((label) => (typeof label === "string" ? label : label.name));
  const ready = labels.some((label) =>
    ["ready for qa", "rfqa", "ready-for-qa"].includes(String(label).toLowerCase().trim())
  );

  console.log(`Issue title: ${issue.title}`);
  console.log(`State: ${issue.state}`);
  console.log(`Labels: ${labels.join(", ") || "none"}`);
  console.log(`Ready for QA: ${ready ? "yes" : "NO - the agent will refuse to run"}`);
  console.log("\nAcceptance criteria / description:\n");
  console.log(issue.body || "(No description)");

  if (!ready) process.exitCode = 2;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
