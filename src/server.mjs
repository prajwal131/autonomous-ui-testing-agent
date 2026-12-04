import http from "node:http";
import path from "node:path";
import { readFile } from "node:fs/promises";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webm": "video/webm"
};

/**
 * Serve the target app over http://127.0.0.1:<random-port> so the agent tests a
 * real origin instead of file:// (closer to a deployed web app).
 */
export async function startStaticServer(rootDir) {
  const root = path.resolve(rootDir);

  const server = http.createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
      const filePath = path.resolve(root, relative);

      if (filePath !== root && !filePath.startsWith(root + path.sep)) {
        response.writeHead(403).end("Forbidden");
        return;
      }

      const data = await readFile(filePath);
      response.writeHead(200, {
        "Content-Type": MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-store"
      });
      response.end(data);
    } catch {
      response.writeHead(404).end("Not found");
    }
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  return {
    url: `http://127.0.0.1:${port}/`,
    port,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}
