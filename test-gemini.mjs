import "dotenv/config";
import { config } from "./src/config.mjs";
import { generateText } from "./src/llm.mjs";

if (!config.geminiKey) {
  throw new Error("GEMINI_API_KEY is missing from .env");
}

const response = await generateText("Reply with exactly: Gemini connection successful.", {
  temperature: 0
});
console.log(response);
