import { verifyAccessJwt } from "../_middleware.js";

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "private, no-store" }
});

const EMPTY = { favorites: [], savedSources: [] };
const ALLOWED_HOSTS = new Set(["vipergirls.to", "www.tokyodoll.tv", "tokyodoll.tv"]);

function cleanLibrary(value) {
  const favorites = Array.isArray(value?.favorites)
    ? [...new Set(value.favorites.filter(item => typeof item === "string" && item.length > 0 && item.length <= 500))].slice(0, 10000)
    : [];
  const savedSources = Array.isArray(value?.savedSources)
    ? value.savedSources.filter(item => {
        if (!item || typeof item.url !== "string" || typeof item.id !== "string") return false;
        try {
          const url = new URL(item.url);
          return url.protocol === "https:" && !url.username && !url.password &&
            (!url.port || url.port === "443") && ALLOWED_HOSTS.has(url.hostname.toLowerCase());
        } catch { return false; }
      }).slice(0, 1000)
    : [];
  return { favorites, savedSources };
}

export async function onRequestGet({ request, env }) {
  try {
    const identity = await verifyAccessJwt(request, env);
    if (!env.PERSONAL_LIBRARY) return json({ error: "PERSONAL_LIBRARY_NOT_CONFIGURED" }, 503);
    const row = await env.PERSONAL_LIBRARY.prepare(
      "SELECT favorites_json, saved_sources_json, updated_at FROM personal_libraries WHERE access_subject = ?"
    ).bind(identity.sub).first();
    if (!row) return json({ ...EMPTY, updatedAt: null });
    let library;
    try {
      library = cleanLibrary({
        favorites: JSON.parse(row.favorites_json || "[]"),
        savedSources: JSON.parse(row.saved_sources_json || "[]")
      });
    } catch { return json({ error: "PERSONAL_LIBRARY_DATA_INVALID" }, 500); }
    return json({ ...library, updatedAt: row.updated_at || null });
  } catch (error) {
    return json({ error: "PERSONAL_LIBRARY_AUTH_FAILED", detail: String(error?.message || "Authentication failed") }, 401);
  }
}

export async function onRequestPut({ request, env }) {
  try {
    const identity = await verifyAccessJwt(request, env);
    if (!env.PERSONAL_LIBRARY) return json({ error: "PERSONAL_LIBRARY_NOT_CONFIGURED" }, 503);
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 1024 * 1024) return json({ error: "PAYLOAD_TOO_LARGE" }, 413);
    const incoming = cleanLibrary(await request.json());
    const now = new Date().toISOString();
    await env.PERSONAL_LIBRARY.prepare(
      "INSERT INTO personal_libraries (access_subject, email, favorites_json, saved_sources_json, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(access_subject) DO UPDATE SET email = excluded.email, favorites_json = excluded.favorites_json, saved_sources_json = excluded.saved_sources_json, updated_at = excluded.updated_at"
    ).bind(identity.sub, identity.email, JSON.stringify(incoming.favorites), JSON.stringify(incoming.savedSources), now).run();
    return json({ ...incoming, updatedAt: now });
  } catch (error) {
    return json({ error: "PERSONAL_LIBRARY_SAVE_FAILED", detail: String(error?.message || "Save failed") }, 400);
  }
}
