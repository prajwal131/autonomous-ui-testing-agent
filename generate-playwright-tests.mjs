import { promises as fs } from "node:fs";
import { GoogleGenAI } from "@google/genai";
import "dotenv/config";
import { paths } from "./src/paths.mjs";

const APP_URL_SNIPPET =
  "const appUrl = require('node:url').pathToFileURL(require('node:path').resolve(__dirname, '..', 'index.html')).href;";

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
  return cleaned;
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

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const prompt = `
You are an experienced Playwright test automation engineer.

Create a JavaScript Playwright Test file based only on the scenarios and app code below.

Rules:
- Use @playwright/test.
- Resolve the app with this exact snippet instead of any absolute path:
  ${APP_URL_SNIPPET}
- Use only behaviours supported by the supplied HTML and JavaScript.
- Prefer accessible selectors (getByRole, filtered locators) over brittle CSS.
- Include functional tests for every scenario in SCENARIOS.md.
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

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    contents: prompt
  });

  const code = sanitizeGeneratedCode(response.text || "");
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
