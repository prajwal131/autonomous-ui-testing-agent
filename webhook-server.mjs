import "dotenv/config";
import http from "node:http";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { ROOT } from "./src/paths.mjs";

const SECRET = process.env.GITHUB_WEBHOOK_SECRET || "";
const PORT = Number(process.env.WEBHOOK_PORT || 3000);
const MAX_BODY = 5 * 1024 * 1024;

let running = false;
let lastRun = null;

function verifySignature(body, signature) {
  if (!SECRET) return true; // development mode
  if (!signature) return false;
  const expected = `sha256=${crypto.createHmac("sha256", SECRET).update(body).digest("hex")}`;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

function isReadyForQA(label) {
  return ["ready for qa", "rfqa", "ready-for-qa"].includes(String(label || "").toLowerCase().trim());
}

function shouldTrigger(event, payload) {
  const action = payload.action;

  if (event === "issues") {
    if (!["labeled", "opened", "reopened", "edited"].includes(action)) return false;
    // On "labeled" check the newly added label; otherwise check all labels.
    if (action === "labeled" && payload.label) return isReadyForQA(payload.label.name);
    return (payload.issue?.labels || []).some((label) => isReadyForQA(label.name));
  }

  if (event === "project_v2_item") {
    const fieldValue =
      payload.changes?.field_value?.to?.name ||
      (payload.project_item?.fields || []).find((field) => field.field?.name === "Status")?.value?.name;
    return isReadyForQA(fieldValue);
  }

  return false;
}

function triggerAgent(event, payload) {
  if (running) {
    console.log("[webhook] Agent already running - ignoring trigger.");
    return;
  }

  running = true;
  const issue = payload.issue?.number ? `#${payload.issue.number}` : "project item";
  console.log(`[webhook] ${event} moved ${issue} to Ready for QA - starting agent.`);

  const child = spawn(process.execPath, ["scripts/run-agent.mjs"], {
    cwd: ROOT,
    stdio: "inherit",
    env: process.env
  });

  child.on("exit", (code) => {
    running = false;
    lastRun = { exitCode: code, finishedAt: new Date().toISOString(), issue };
    console.log(`[webhook] Agent finished with exit code ${code}.`);
  });
}

const server = http.createServer(async (request, response) => {
  if (request.method === "GET" && request.url === "/health") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ status: "ok", running, lastRun }));
    return;
  }

  if (request.method !== "POST" || !["/", "/webhook"].includes(request.url)) {
    response.writeHead(404).end("Not found");
    return;
  }

  const chunks = [];
  let size = 0;

  try {
    for await (const chunk of request) {
      size += chunk.length;
      if (size > MAX_BODY) throw new Error("Payload too large");
      chunks.push(chunk);
    }
  } catch (error) {
    response.writeHead(413).end(error.message);
    return;
  }

  const body = Buffer.concat(chunks);

  if (!verifySignature(body, request.headers["x-hub-signature-256"])) {
    console.warn("[webhook] Rejected request with an invalid signature.");
    response.writeHead(401).end("Invalid signature");
    return;
  }

  const event = request.headers["x-github-event"] || "unknown";
  let payload;
  try {
    payload = JSON.parse(body.toString("utf8"));
  } catch {
    response.writeHead(400).end("Invalid JSON");
    return;
  }

  if (!shouldTrigger(event, payload)) {
    response.writeHead(200).end("Ignored: not a Ready for QA transition.");
    return;
  }

  response.writeHead(202).end("Agent run accepted.");
  triggerAgent(event, payload);
});

server.listen(PORT, () => {
  console.log(`[webhook] Listening on http://127.0.0.1:${PORT}/webhook`);
  console.log(`[webhook] Signature verification: ${SECRET ? "enabled" : "disabled (set GITHUB_WEBHOOK_SECRET)"}`);
});
