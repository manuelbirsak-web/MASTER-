function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

export async function onRequest({ request, env, next }) {
  const username = env.GALLERY_USERNAME;
  const password = env.GALLERY_PASSWORD;

  // Fail closed: an unset secret must never expose the static gallery.
  if (!username || !password) {
    return new Response("Gallery access is not configured.", {
      status: 503,
      headers: { "Cache-Control": "no-store" }
    });
  }

  const authorization = request.headers.get("Authorization") || "";
  if (!authorization.startsWith("Basic ")) {
    return new Response("Authentication required.", {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="Private Gallery", charset="UTF-8"',
        "Cache-Control": "no-store"
      }
    });
  }

  let suppliedUser = "";
  let suppliedPassword = "";
  try {
    const decoded = atob(authorization.slice(6));
    const separator = decoded.indexOf(":");
    if (separator < 0) throw new Error("Malformed credentials");
    suppliedUser = decoded.slice(0, separator);
    suppliedPassword = decoded.slice(separator + 1);
  } catch {
    return new Response("Authentication required.", {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="Private Gallery", charset="UTF-8"',
        "Cache-Control": "no-store"
      }
    });
  }

  if (!constantTimeEqual(suppliedUser, username) || !constantTimeEqual(suppliedPassword, password)) {
    return new Response("Authentication required.", {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="Private Gallery", charset="UTF-8"',
        "Cache-Control": "no-store"
      }
    });
  }

  const response = await next();
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
