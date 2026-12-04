import { GoogleGenAI } from "@google/genai";
import { config, hasLlm } from "./config.mjs";

let client = null;

function getClient() {
  if (!hasLlm()) return null;
  if (!client) client = new GoogleGenAI({ apiKey: config.geminiKey });
  return client;
}

export function extractJson(text) {
  if (!text) return null;
  const cleaned = String(text)
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) return null;
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

/**
 * Ask Gemini for a single completion. Returns null when no key is configured so
 * callers can fall back deterministically.
 */
export async function generateText(prompt, { systemInstruction, json = false, temperature = 0.2 } = {}) {
  const ai = getClient();
  if (!ai) return null;

  const response = await ai.models.generateContent({
    model: config.model,
    contents: prompt,
    config: {
      temperature,
      ...(systemInstruction ? { systemInstruction } : {}),
      ...(json ? { responseMimeType: "application/json" } : {})
    }
  });

  return response.text ?? "";
}

export async function generateJson(prompt, options = {}) {
  const text = await generateText(prompt, { ...options, json: true });
  return text === null ? null : extractJson(text);
}
