import type { IncomingMessage, ServerResponse } from "node:http";
import { MAX_BYTES } from "../src/common/private-study/keys.ts";

type NodeRequest = IncomingMessage & { body?: unknown };
const max = MAX_BYTES + 4096;

// Vercel's standalone Node function receives Node req/res, not a Next.js Route Handler.
// Keep cookies separate and preserve Web Response status / headers, including redirects.
export function createNodeHandler(handle: (request: Request) => Promise<Response>) {
  return async (req: NodeRequest, res: ServerResponse) => {
    try {
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (Array.isArray(value)) value.forEach(v => headers.append(key, v));
        else if (typeof value === "string") headers.set(key, value);
      }
      const host = req.headers.host;
      if (!host || !/^[a-zA-Z0-9.-]+(?::\d+)?$/.test(host)) {
        res.statusCode = 400; res.end(); return;
      }
      // Production terminates TLS at Vercel's edge; never take the target origin from a query.
      const url = new URL(req.url ?? "/", "https://" + host);
      if (url.host !== host || url.protocol !== "https:") {
        res.statusCode = 400; res.end(); return;
      }
      const method = req.method ?? "GET";
      let body: string | undefined;
      if (method !== "GET" && method !== "HEAD") {
        if (req.body !== undefined) {
          body = typeof req.body === "string" ? req.body : Buffer.isBuffer(req.body) ? req.body.toString("utf8") : JSON.stringify(req.body);
        } else {
          const chunks: Buffer[] = [];
          let length = 0;
          for await (const chunk of req) {
            const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            length += part.length;
            if (length > max) { res.statusCode = 413; res.end(); return; }
            chunks.push(part);
          }
          body = Buffer.concat(chunks).toString("utf8");
        }
        if (body && Buffer.byteLength(body) > max) { res.statusCode = 413; res.end(); return; }
      }
      const response = await handle(new Request(url, { method, headers, body }));
      res.statusCode = response.status;
      for (const [key, value] of response.headers) {
        if (key !== "set-cookie") res.setHeader(key, value);
      }
      const cookies = response.headers.getSetCookie();
      if (cookies.length) res.setHeader("Set-Cookie", cookies);
      res.end(response.body ? Buffer.from(await response.arrayBuffer()) : undefined);
    } catch (error) {
      // Do not print environment values, OAuth tokens, or database URLs.
      console.error("private-study request adapter failed", error instanceof Error ? error.name : "unknown");
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Cache-Control", "private, no-store");
        res.end(JSON.stringify({error:"request_failed"}));
      } else { res.end(); }
    }
  };
}
