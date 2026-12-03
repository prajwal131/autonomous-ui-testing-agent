
# Autonomous UI Testing Agent

An AI-powered QA automation project that reads acceptance criteria from GitHub issues, generates test scenarios using Google Gemini, creates Playwright automation scripts, and executes functional UI tests against a shopping cart application.

## Features

- Reads GitHub issues using the GitHub REST API.
- Checks for the Ready for QA label.
- Extracts acceptance criteria from the issue.
- Generates functional test scenarios using Gemini.
- Saves scenarios in SCENARIOS.md.
- Generates Playwright test scripts using Gemini.
- Executes generated tests against the shopping cart application.
- Validates expected results using Playwright assertions.

## Technology Stack

- Node.js
- JavaScript
- Google Gemini API
- GitHub REST API
- Playwright
- Chromium

## Project Structure

shopping-cart-app/
|
|-- evidence/
|   |-- TEST_EXECUTION_REPORT.md
|   |-- test-results/
|
|-- tests/
|   |-- shopping-cart.spec.js
|   |-- ai-generated.spec.js
|
|-- index.html
|-- style.css
|-- script.js
|-- fetch-issue.js
|-- generate-test-plan.mjs
|-- generate-playwright-tests.mjs
|-- SCENARIOS.md
|-- TEST_PLAN.md
|-- README.md
|-- playwright.config.js
|-- package.json
|-- .env
|-- .gitignore

## Prerequisites

- Node.js installed.
- GitHub account.
- Google AI Studio API key.
- VS Code.
- Internet connection.

## Installation

Clone the repository:

git clone https://github.com/prajwal131/autonomous-ui-testing-agent.git

Navigate to the project:

cd shopping-cart-app

Install dependencies:

npm install

Install Playwright Chromium:

npx playwright install chromium

## Environment Configuration

Create a `.env` file in the project root.

Add the following settings:

GITHUB_TOKEN=your_github_token
GITHUB_OWNER=your_github_username
GITHUB_REPO=your_repository_name
GITHUB_ISSUE_NUMBER=your_issue_number
GEMINI_API_KEY=your_gemini_api_key

Never commit your `.env` file or expose API keys.

## Execution Instructions

### Step 1: Read GitHub Issue

node fetch-issue.js

### Step 2: Generate Test Scenarios

node generate-test-plan.mjs

This reads the Ready for QA issue and generates SCENARIOS.md.

### Step 3: Generate Playwright Tests

node generate-playwright-tests.mjs

This creates tests/ai-generated.spec.js.

### Step 4: Execute AI-Generated Tests

npx playwright test tests/ai-generated.spec.js

### Step 5: Execute Existing Tests

npx playwright test tests/shopping-cart.spec.js

## Test Coverage

| Scenario | Description |
|---|---|
| TS-001 | Add an available product |
| TS-002 | Increase and decrease quantity |
| TS-003 | Prevent quantity below one |
| TS-004 | Remove a product |
| TS-005 | Verify multiple product totals |

## Test Execution Results

Refer to:

evidence/TEST_EXECUTION_REPORT.md

## Security

- API keys are stored in environment variables.
- `.env` is excluded through `.gitignore`.
- Credentials should never be committed to the repository.

## Current Limitations

- GitHub issue processing is manually triggered.
- Generated test scripts are reviewed before execution.
- Live webhook integration and automatic self-healing are not implemented.

## Author

QA Automation Project
