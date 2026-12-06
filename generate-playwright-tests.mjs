import { promises as fs } from "node:fs";
import "dotenv/config";
import { paths } from "./src/paths.mjs";
import { generateText } from "./src/llm.mjs";

const APP_URL_SNIPPET =
  "const appUrl = process.env.BASE_URL || require('node:url').pathToFileURL(require('node:path').resolve(__dirname, '..', 'index.html')).href;";

function sanitizeGeneratedCode(code) {
  let cleaned = code
    .replace(/^```(?:javascript|js)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  // Never allow a machine-specific absolute path into the generated spec.
  cleaned = cleaned.replace(
    /const\s+\w+\s*=\s*['"]file:\/\/\/[^'"]*index\.html['"]\s*;?/g,
    APP_URL_SNIPPET
  );
  return cleaned.replace(/[ \t]+$/gm, "");
}

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    console.warn("[generate] GEMINI_API_KEY is not set. Keeping the existing tests/ai-generated.spec.js.");
    console.warn("[generate] Add a key to .env to regenerate it from SCENARIOS.md.");
    return;
  }

  const scenarios = await fs.readFile(paths.scenarios, "utf8");
  const appHtml = await fs.readFile(paths.index, "utf8");
  const appJs = await fs.readFile(`${paths.root}/script.js`, "utf8");

  const prompt = `
You are an experienced Playwright test automation engineer.

Create a JavaScript Playwright Test file based only on the scenarios and app code below.

Rules:
- Use @playwright/test.
- Resolve the app with this exact snippet; never put a machine-specific absolute path in the file:
  ${APP_URL_SNIPPET}
- Use only behaviours supported by the supplied HTML and JavaScript.
- Use semantic selectors only: getByRole, getByText, and getByLabel. Do not use CSS classes,
  IDs, XPath, or page.locator() to find controls or app content.
- Each product and cart item is an accessible article. Locate Products/Your Cart by region, then
  locate a product article by its accessible name (for example, Product A), then use getByRole.
- Assert the subtotal using getByText with exact text, not an ID selector.
- Include functional tests for every scenario in SCENARIOS.md.
- Include exactly five tests named TS-001 through TS-005, matching their scenario behavior.
- Use the app's rupee values, including ₹1000.00, ₹2000.00, and ₹250.00; never use dollar values.
- Use clear test names and assertions.
- Do not include explanations, Markdown fences, or any text outside the JavaScript code.
- Export tests using test() and expect() from @playwright/test.
- Do not change application files.

SCENARIOS:
${scenarios}

HTML:
${appHtml}

APPLICATION JAVASCRIPT:
${appJs}
`;

  const response = await generateText(prompt, { temperature: 0.2 });
  const code = sanitizeGeneratedCode(response || "");
  if (!code || !code.includes("test(")) {
    throw new Error("Gemini did not return a valid-looking Playwright test file.");
  }

  await fs.writeFile(`${paths.root}/tests/ai-generated.spec.js`, code, "utf8");
  console.log("[generate] Wrote tests/ai-generated.spec.js");
}

main().catch((error) => {
  console.error(`[generate] ${error.message}`);
  process.exitCode = 1;
});
