import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import { config } from "./src/config.mjs";

if (!config.geminiKey) {
  throw new Error("GEMINI_API_KEY is missing from .env");
}

const ai = new GoogleGenAI({ apiKey: config.geminiKey });
const response = await ai.models.generateContent({
  model: config.model,
  contents: "Reply with exactly: Gemini connection successful."
});

console.log(response.text);
