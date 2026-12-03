import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import { readFile, writeFile } from "node:fs/promises";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const scenarios = await readFile("SCENARIOS.md", "utf8");
const appHtml = await readFile("index.html", "utf8");
const appJs = await readFile("script.js", "utf8");

const prompt = `
You are an experienced Playwright test automation engineer.

Create a JavaScript Playwright Test file based only on the scenarios and app code below.

Rules:
- Use @playwright/test.
- Use the existing local app: file://${process.cwd().replaceAll("\\", "/")}/index.html
- Use only selectors and behaviors supported by the supplied HTML and JavaScript.
- Do not invent selectors, buttons, or features.
- Include functional tests for the stated acceptance criteria.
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
  model: "gemini-3.5-flash-lite",
  contents: prompt,
});

const generatedCode = response.text
  ?.replace(/^```(?:javascript|js)?\s*/i, "")
  .replace(/\s*```$/, "")
  .trim();

if (!generatedCode || !generatedCode.includes("test(")) {
  throw new Error("Gemini did not return a valid-looking Playwright test file.");
}

await writeFile("tests/ai-generated.spec.js", generatedCode, "utf8");

console.log("Generated tests saved to tests/ai-generated.spec.js");