import { GoogleGenAI } from "@google/genai";
import { config, hasLlm } from "./config.mjs";

let client = null;
const MAX_TRANSIENT_RETRIES = 2;
const MIN_REQUEST_INTERVAL_MS = 4200;
let lastRequestAt = 0;

async function waitForRequestSlot() {
  const waitMs = MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt);
  if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
  lastRequestAt = Date.now();
}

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

  let response;
  for (let attempt = 0; ; attempt += 1) {
    try {
      await waitForRequestSlot();
      response = await ai.models.generateContent({
        model: config.model,
        contents: prompt,
        config: {
          temperature,
          ...(systemInstruction ? { systemInstruction } : {}),
          ...(json ? { responseMimeType: "application/json" } : {})
        }
      });
      break;
    } catch (error) {
      const message = String(error?.message || "");
      const status = String(error?.status || error?.code || "");
      const transient = /429|503|RESOURCE_EXHAUSTED|UNAVAILABLE/.test(`${status} ${message}`);
      if (!transient || attempt >= MAX_TRANSIENT_RETRIES) throw error;

      const retryDelay = message.match(/"retryDelay"\s*:\s*"([\d.]+)s"/);
      const delayMs = retryDelay
        ? Math.min(Number(retryDelay[1]) * 1000, 60000)
        : Math.min(1000 * 2 ** attempt, 8000);
      console.warn(
        `[llm] Gemini temporarily unavailable; retry ${attempt + 1}/${MAX_TRANSIENT_RETRIES} in ${Math.ceil(delayMs / 1000)}s.`
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  return response.text ?? "";
}

export async function generateJson(prompt, options = {}) {
  const text = await generateText(prompt, { ...options, json: true });
  return text === null ? null : extractJson(text);
}
