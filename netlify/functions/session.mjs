
import { getStore } from "@netlify/blobs";

const headers = {
  "content-type": "application/json",
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type",
  "access-control-allow-methods": "GET,POST,OPTIONS"
};

const cleanCode = (value = "") => String(value).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);

export default async (request) => {
  if (request.method === "OPTIONS") return new Response("", { status: 204, headers });

  const url = new URL(request.url);
  const code = cleanCode(url.searchParams.get("code"));
  if (!code) return new Response(JSON.stringify({ error: "Session code required" }), { status: 400, headers });

  const store = getStore({ name: "teleprompter-sessions", consistency: "strong" });
  const key = `session-${code}.json`;

  if (request.method === "GET") {
    const state = await store.get(key, { type: "json" });
    if (!state) return new Response(JSON.stringify({ error: "Session not found" }), { status: 404, headers });
    return new Response(JSON.stringify({ ...state, serverNow: Date.now() }), { headers });
  }

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); }
    catch { return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400, headers }); }

    const current = await store.get(key, { type: "json" });

    if (body.action === "create") {
      const state = {
        code,
        hostToken: String(body.hostToken || ""),
        status: "paused",
        position: 0,
        startedAt: null,
        updatedAt: Date.now(),
        revision: 1
      };
      await store.setJSON(key, state);
      return new Response(JSON.stringify({ ok: true, state, serverNow: Date.now() }), { headers });
    }

    if (!current) return new Response(JSON.stringify({ error: "Session not found" }), { status: 404, headers });
    if (!body.hostToken || body.hostToken !== current.hostToken) {
      return new Response(JSON.stringify({ error: "Host authorization failed" }), { status: 403, headers });
    }

    let position = Number(current.position || 0);
    if (current.status === "playing" && current.startedAt) {
      position += Math.max(0, (Date.now() - current.startedAt) / 1000);
    }

    if (body.action === "play") {
      current.position = Math.min(290, Math.max(0, Number(body.position ?? position)));
      current.startedAt = Date.now() + 1200;
      current.status = "playing";
    } else if (body.action === "pause") {
      current.position = Math.min(290, Math.max(0, position));
      current.startedAt = null;
      current.status = "paused";
    } else if (body.action === "seek") {
      current.position = Math.min(290, Math.max(0, Number(body.position || 0)));
      current.startedAt = current.status === "playing" ? Date.now() + 800 : null;
    } else if (body.action === "reset") {
      current.position = 0;
      current.startedAt = null;
      current.status = "paused";
    } else {
      return new Response(JSON.stringify({ error: "Unknown action" }), { status: 400, headers });
    }

    current.updatedAt = Date.now();
    current.revision = Number(current.revision || 0) + 1;
    await store.setJSON(key, current);
    return new Response(JSON.stringify({ ok: true, state: current, serverNow: Date.now() }), { headers });
  }

  return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers });
};
