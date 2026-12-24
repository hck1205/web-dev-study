import test from "node:test";
import assert from "node:assert/strict";
import { createServer, request } from "node:http";

test("deployed native ESM entry works in Node without TS loader or implicit ESM detection", async () => {
  const env = {
    BLOG_APP_ORIGIN: "https://example.test",
    BLOG_ALLOWED_GITHUB_USER_ID: "16378470",
    BLOG_GITHUB_CLIENT_ID: "test-client",
    BLOG_GITHUB_CLIENT_SECRET: "test-secret",
    BLOG_AUTH_SECRET: "test".repeat(16),
  };
  const oldEnv = Object.fromEntries([...Object.keys(env), "BLOG_DATABASE_URL"].map(key => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  let server;
  try {
    Object.assign(process.env, env);
    delete process.env.BLOG_DATABASE_URL;
    globalThis.fetch = async (url, options) => {
      if (url === "https://github.com/login/oauth/access_token") {
        assert.ok(JSON.parse(options.body).code_verifier);
        return Response.json({ access_token: "fake-token" });
      }
      if (url === "https://api.github.com/user") return Response.json({ id: 16378470 });
      throw Error("Unexpected outbound request");
    };
    const { default: handler } = await import("../api/private-study.mjs");
    server = createServer(handler);
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    const send = (path, cookie, method = "GET", body) => new Promise((resolve, reject) => {
      const req = request({
        hostname: "127.0.0.1", port: server.address().port, method,
        path: "/api/private-study?" + path, headers: {
          host: "example.test", origin: env.BLOG_APP_ORIGIN, "content-type": "application/json", ...(cookie ? { cookie } : {}),
        },
      }, res => {
        const chunks = [];
        res.on("data", chunk => chunks.push(chunk));
        res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }));
      });
      req.on("error", reject); req.end(body);
    });
    const status = await send("action=status");
    assert.equal(status.status, 200);
    assert.deepEqual(JSON.parse(status.body), { configured: true, authenticated: false, databaseConfigured: false });
    assert.equal((await send("action=recruiting")).status, 401);

    const login = await send("action=login&next=%2Frecruiting");
    assert.equal(login.status, 303);
    const url = new URL(login.headers.location);
    assert.equal(url.origin, "https://github.com");
    const callback = await send("action=callback&code=fake&state=" + url.searchParams.get("state"), login.headers["set-cookie"][0].split(";")[0]);
    assert.equal(callback.status, 303);
    assert.equal(callback.headers.location, env.BLOG_APP_ORIGIN + "/recruiting");
    const cookie = callback.headers["set-cookie"].find(value => value.startsWith("__Host-study-session=")).split(";")[0];
    assert.equal(JSON.parse((await send("action=status", cookie)).body).authenticated, true);
    const recruiting = await send("action=recruiting", cookie);
    assert.equal(recruiting.status, 200);
    assert.match(recruiting.headers["cache-control"], /no-store/);
    assert.ok(JSON.parse(recruiting.body).length > 0);
    assert.equal((await send("action=snapshot", cookie)).status, 503);
    assert.equal((await send("action=logout", cookie, "POST", "{}")).status, 204);
    // Verify external DB dependency chunk loads, without connecting to any database.
    assert.equal(typeof (await import("../server/runtime/private-db.mjs")).database, "function");
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(oldEnv)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});
