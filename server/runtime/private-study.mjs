import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
// server/private-auth.ts
function config(env = process.env) {
	const { BLOG_APP_ORIGIN, BLOG_ALLOWED_GITHUB_USER_ID, BLOG_GITHUB_CLIENT_ID, BLOG_GITHUB_CLIENT_SECRET, BLOG_AUTH_SECRET } = env;
	if (!BLOG_APP_ORIGIN || !BLOG_ALLOWED_GITHUB_USER_ID || !/^\d+$/.test(BLOG_ALLOWED_GITHUB_USER_ID) || !BLOG_GITHUB_CLIENT_ID || !BLOG_GITHUB_CLIENT_SECRET || !BLOG_AUTH_SECRET || BLOG_AUTH_SECRET.length < 32) return null;
	try {
		const u = new URL(BLOG_APP_ORIGIN);
		if (u.protocol !== "https:" || u.origin !== BLOG_APP_ORIGIN) return null;
	} catch {
		return null;
	}
	return {
		origin: BLOG_APP_ORIGIN,
		owner: BLOG_ALLOWED_GITHUB_USER_ID,
		clientId: BLOG_GITHUB_CLIENT_ID,
		clientSecret: BLOG_GITHUB_CLIENT_SECRET,
		secret: BLOG_AUTH_SECRET
	};
}
var encode = (v) => Buffer.from(v).toString("base64url");
var random = () => randomBytes(32).toString("base64url");
var challenge = (v) => createHash("sha256").update(v).digest("base64url");
function sign(claims, secret) {
	const body = encode(JSON.stringify(claims));
	return body + "." + createHmac("sha256", secret).update(body).digest("base64url");
}
function verify(token, secret, kind) {
	if (!token || token.length > 4096) return null;
	const [body, sig, extra] = token.split(".");
	if (!body || !sig || extra !== void 0) return null;
	const expected = createHmac("sha256", secret).update(body).digest();
	try {
		const signature = Buffer.from(sig, "base64url");
		if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) return null;
		const claims = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
		return claims.kind === kind && typeof claims.sub === "string" && Number.isFinite(claims.exp) && claims.exp > Date.now() ? claims : null;
	} catch {
		return null;
	}
}
var sessionName = "__Host-study-session";
var stateName = "__Host-study-oauth";
function cookie(request, name) {
	return request.headers.get("cookie")?.split(";").map((v) => v.trim()).find((v) => v.startsWith(name + "="))?.slice(name.length + 1);
}
var setCookie = (name, value, maxAge) => `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
function ownerSession(request, c) {
	return verify(cookie(request, sessionName), c.secret, "session")?.sub === c.owner;
}
function safeReturnTo(value) {
	return value && /^\/recruiting(?:\/[a-z0-9-]+)?$/.test(value) ? value : "/private-study";
}
// src/common/private-study/keys.ts
var keys = /* @__PURE__ */ new Set([
	"bookmarks",
	"study-progress",
	"vocab-progress",
	"web-dev-study:advanced-study:completed",
	"web-dev-study:knowledge-roadmaps:v1",
	"web-dev-study:knowledge-completed:v1",
	"web-dev-study:algorithm-progress:v1",
	"web-dev-study:algorithm-mock:v1",
	"web-dev-study:algorithm-language"
]);
function allowedKey(key) {
	return keys.has(key) || /^web-dev-study:algorithm-draft:(?:leetcode-[a-z0-9-]{1,120}|scratch):(javascript|typescript)$/.test(key) || /^web-dev-study:algorithm-assisted:leetcode-[a-z0-9-]{1,120}$/.test(key);
}
function validSnapshot(value) {
	if (!value || typeof value !== "object" || Array.isArray(value)) return false;
	const entries = Object.entries(value);
	return entries.length <= 650 && entries.every(([key, val]) => {
		if (!allowedKey(key) || typeof val !== "string" || val.length > 22e4) return false;
		try {
			JSON.parse(val);
			return true;
		} catch {
			return false;
		}
	}) && new TextEncoder().encode(JSON.stringify(value)).length <= 1e6;
}
// server/private-handler.ts
var database = (url) => ({
	async read(owner) {
		return (await import("./private-db.mjs")).database(url).read(owner);
	},
	async write(owner, revision, data) {
		return (await import("./private-db.mjs")).database(url).write(owner, revision, data);
	}
});
function recruitingJobs() {
	return JSON.parse(readFileSync(resolve(process.cwd(), "src/features/recruiting/registry/jobs.json"), "utf8"));
}
var security = {
	"Cache-Control": "private, no-store, max-age=0",
	"X-Content-Type-Options": "nosniff",
	"Referrer-Policy": "no-referrer"
};
var json = (data, status = 200) => Response.json(data, {
	status,
	headers: security
});
function redirect(location, cookies = []) {
	const headers = new Headers({
		...security,
		Location: location
	});
	cookies.forEach((value) => headers.append("Set-Cookie", value));
	return new Response(null, {
		status: 303,
		headers
	});
}
async function readBody(req) {
	if (!req.headers.get("content-type")?.startsWith("application/json") || !req.body) throw Error("body");
	const reader = req.body.getReader();
	const parts = [];
	let size = 0;
	try {
		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			size += value.length;
			if (size > 0xf5240) throw Error("size");
			parts.push(value);
		}
	} finally {
		await reader.cancel().catch(() => {});
	}
	return JSON.parse(Buffer.concat(parts).toString("utf8"));
}
function createHandler(getStore = database, env = process.env, requestFetch = fetch) {
	return async (request) => {
		const c = config(env), action = new URL(request.url).searchParams.get("action") ?? "status";
		if (!!!c || !c) return json({
			configured: false,
			authenticated: false,
			error: "not_configured"
		}, 503);
		if (new URL(request.url).origin !== c.origin) return json({ error: "wrong_host" }, 403);
		const page = c.origin + "/private-study", callback = c.origin + "/api/private-study?action=callback";
		try {
			if (request.method === "GET" && action === "status") return json({
				configured: true,
				authenticated: ownerSession(request, c),
				databaseConfigured: !!env.BLOG_DATABASE_URL
			});
			if (request.method === "GET" && action === "login") {
				const state = random(), verifier = random();
				const returnTo = safeReturnTo(new URL(request.url).searchParams.get("next"));
				const url = new URL("https://github.com/login/oauth/authorize");
				url.search = new URLSearchParams({
					client_id: c.clientId,
					redirect_uri: callback,
					state,
					code_challenge: challenge(verifier),
					code_challenge_method: "S256",
					scope: ""
				}).toString();
				return redirect(url.toString(), [setCookie(stateName, sign({
					kind: "oauth",
					sub: state,
					verifier,
					returnTo,
					exp: Date.now() + 6e5
				}, c.secret), 600)]);
			}
			if (request.method === "GET" && action === "callback") {
				const query = new URL(request.url).searchParams;
				const claims = verify(cookie(request, stateName), c.secret, "oauth");
				const clear = setCookie(stateName, "", 0);
				if (!claims?.verifier || claims.sub !== query.get("state") || !query.get("code")) return redirect(page + "?auth=failed", [clear]);
				const tokenRes = await requestFetch("https://github.com/login/oauth/access_token", {
					method: "POST",
					headers: {
						Accept: "application/json",
						"Content-Type": "application/json"
					},
					body: JSON.stringify({
						client_id: c.clientId,
						client_secret: c.clientSecret,
						code: query.get("code"),
						redirect_uri: callback,
						code_verifier: claims.verifier
					}),
					signal: AbortSignal.timeout(1e4)
				});
				const token = await tokenRes.json();
				if (!tokenRes.ok || typeof token.access_token !== "string") return redirect(page + "?auth=failed", [clear]);
				const identity = await requestFetch("https://api.github.com/user", {
					headers: {
						Authorization: "Bearer " + token.access_token,
						Accept: "application/vnd.github+json",
						"User-Agent": "web-dev-study"
					},
					signal: AbortSignal.timeout(1e4)
				});
				const user = await identity.json();
				if (!identity.ok || String(user.id) !== c.owner) return redirect(page + "?auth=denied", [clear]);
				return redirect(c.origin + safeReturnTo(claims.returnTo), [clear, setCookie(sessionName, sign({
					kind: "session",
					sub: c.owner,
					exp: Date.now() + 288e5
				}, c.secret), 28800)]);
			}
			if (!ownerSession(request, c)) return json({ error: "unauthorized" }, 401);
			if (request.method === "POST" && request.headers.get("origin") !== c.origin) return json({ error: "forbidden_origin" }, 403);
			if (request.method === "POST" && action === "logout") return new Response(null, {
				status: 204,
				headers: {
					...security,
					"Set-Cookie": setCookie(sessionName, "", 0)
				}
			});
			if (request.method === "GET" && action === "recruiting") return json(recruitingJobs());
			if (action === "snapshot" && !env.BLOG_DATABASE_URL) return json({ error: "database_not_configured" }, 503);
			if (request.method === "GET" && action === "snapshot") return json(await getStore(env.BLOG_DATABASE_URL).read(c.owner));
			if (request.method === "POST" && action === "snapshot") {
				let body;
				try {
					body = await readBody(request);
				} catch {
					return json({ error: "invalid_body" }, 400);
				}
				if (!body || !Number.isSafeInteger(body.revision) || body.revision < 0 || body.revision >= 0x7fffffff || !validSnapshot(body.data)) return json({ error: "invalid_snapshot" }, 400);
				const result = await getStore(env.BLOG_DATABASE_URL).write(c.owner, body.revision, body.data);
				return result ? json(result) : json({ error: "conflict" }, 409);
			}
			return json({ error: "not_found" }, 404);
		} catch (error) {
			console.error("private-study action failed", error instanceof Error ? error.name : "unknown");
			return json({ error: "service_unavailable" }, 503);
		}
	};
}
// server/node-handler.ts
var max = 0xf5240;
function createNodeHandler(handle) {
	return async (req, res) => {
		try {
			const headers = new Headers();
			for (const [key, value] of Object.entries(req.headers)) if (Array.isArray(value)) value.forEach((v) => headers.append(key, v));
			else if (typeof value === "string") headers.set(key, value);
			const host = req.headers.host;
			if (!host || !/^[a-zA-Z0-9.-]+(?::\d+)?$/.test(host)) {
				res.statusCode = 400;
				res.end();
				return;
			}
			const url = new URL(req.url ?? "/", "https://" + host);
			if (url.host !== host || url.protocol !== "https:") {
				res.statusCode = 400;
				res.end();
				return;
			}
			const method = req.method ?? "GET";
			let body;
			if (method !== "GET" && method !== "HEAD") {
				if (req.body !== void 0) body = typeof req.body === "string" ? req.body : Buffer.isBuffer(req.body) ? req.body.toString("utf8") : JSON.stringify(req.body);
				else {
					const chunks = [];
					let length = 0;
					for await (const chunk of req) {
						const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
						length += part.length;
						if (length > max) {
							res.statusCode = 413;
							res.end();
							return;
						}
						chunks.push(part);
					}
					body = Buffer.concat(chunks).toString("utf8");
				}
				if (body && Buffer.byteLength(body) > max) {
					res.statusCode = 413;
					res.end();
					return;
				}
			}
			const response = await handle(new Request(url, {
				method,
				headers,
				body
			}));
			res.statusCode = response.status;
			for (const [key, value] of response.headers) if (key !== "set-cookie") res.setHeader(key, value);
			const cookies = response.headers.getSetCookie();
			if (cookies.length) res.setHeader("Set-Cookie", cookies);
			res.end(response.body ? Buffer.from(await response.arrayBuffer()) : void 0);
		} catch (error) {
			console.error("private-study request adapter failed", error instanceof Error ? error.name : "unknown");
			if (!res.headersSent) {
				res.statusCode = 500;
				res.setHeader("Content-Type", "application/json");
				res.setHeader("Cache-Control", "private, no-store");
				res.end(JSON.stringify({ error: "request_failed" }));
			} else res.end();
		}
	};
}
// server/vercel-entry.ts
var vercel_entry_default = createNodeHandler(createHandler());
export { vercel_entry_default as default };
