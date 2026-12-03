require('dotenv').config();

async function main() {
  const {
    GITHUB_TOKEN,
    GITHUB_OWNER,
    GITHUB_REPO,
    GITHUB_ISSUE_NUMBER
  } = process.env;

  if (!GITHUB_TOKEN || !GITHUB_OWNER || !GITHUB_REPO || !GITHUB_ISSUE_NUMBER) {
    throw new Error('Check that all four GitHub settings are filled in your .env file.');
  }

  const url =
    `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/issues/${GITHUB_ISSUE_NUMBER}`;

  const response = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      'X-GitHub-Api-Version': '2022-11-28'
    }
  });

  if (!response.ok) {
    throw new Error(`GitHub request failed: ${response.status} ${response.statusText}`);
  }

  const issue = await response.json();

  console.log('\nIssue title:', issue.title);
  console.log('\nAcceptance criteria / description:\n', issue.body || '(No description)');
  console.log('\nLabels:', issue.labels.map(label => label.name).join(', '));
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});