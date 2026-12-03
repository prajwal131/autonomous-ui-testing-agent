
# Autonomous UI Testing Agent - Test Plan

## 1. Project Overview

This project implements an AI-powered autonomous UI testing agent.

The agent reads acceptance criteria from a GitHub issue marked Ready for QA, generates functional test scenarios using Gemini, converts those scenarios into Playwright automation tests, and executes the tests against a shopping cart application.

## 2. Architecture

### Components

1. GitHub Integration
   - Reads the GitHub issue using the GitHub REST API.
   - Retrieves issue title, description, acceptance criteria, and labels.
   - Checks whether the issue has the Ready for QA label.

2. AI Test Planner
   - Uses Google Gemini API.
   - Converts acceptance criteria into functional test scenarios.
   - Saves scenarios in SCENARIOS.md.

3. AI Test Generator
   - Reads generated scenarios and application HTML/JavaScript.
   - Uses Gemini to generate Playwright test code.
   - Saves generated tests in tests/ai-generated.spec.js.

4. Playwright Execution Engine
   - Opens the shopping cart application in Chromium.
   - Executes generated test cases.
   - Checks actual results against expected results.

5. Evidence and Reporting
   - Stores test execution artifacts.
   - Maintains test execution results in TEST_EXECUTION_REPORT.md.

## 3. Execution Workflow

GitHub Issue
    |
    v
Check Ready for QA Label
    |
    v
Extract Acceptance Criteria
    |
    v
Gemini Generates Test Scenarios
    |
    v
Save SCENARIOS.md
    |
    v
Gemini Generates Playwright Tests
    |
    v
Save ai-generated.spec.js
    |
    v
Playwright Executes Tests
    |
    v
Validate Expected Results
    |
    v
Generate Test Execution Evidence

## 4. AI Prompt Engineering

The AI is instructed to:

- Generate scenarios only from the provided acceptance criteria.
- Avoid inventing requirements.
- Avoid unrelated workflow or issue-status scenarios.
- Mark unclear requirements as Needs clarification.
- Use only selectors and application behavior supported by the supplied source code.
- Generate executable Playwright JavaScript.
- Avoid modifying application files.

## 5. Element Identification Strategy

The generated tests use:

- CSS selectors such as #cart and #subtotal.
- Product containers using .product.
- Cart item containers using .cart-item.
- Accessible button names using getByRole().

The agent receives the application HTML and JavaScript to help identify supported selectors.

## 6. Assertions and Validation

Playwright assertions validate:

- Product is added to the cart.
- Product name and unit price are displayed.
- Quantity is correct.
- Line total updates after quantity changes.
- Quantity cannot go below one.
- Product removal works.
- Empty cart message appears.
- Cart subtotal equals the sum of line totals.

## 7. Error Handling and Guardrails

- Stop execution if GitHub credentials or issue settings are missing.
- Stop if the GitHub issue cannot be retrieved.
- Stop if the issue is not marked Ready for QA.
- Stop if the Gemini API key is missing.
- Reject empty or invalid-looking generated test code.
- Use Playwright assertions to detect unexpected application behavior.
- Do not expose API keys in generated reports.

## 8. Current Limitations

- The agent currently uses a manually executed script rather than a live GitHub webhook.
- Test generation uses the supplied application source code and acceptance criteria.
- Generated tests require review before execution.
- Automatic self-healing and retry are not implemented yet.

## 9. Technology Stack

- JavaScript
- Node.js
- Google Gemini API
- GitHub REST API
- Playwright
- Chromium
