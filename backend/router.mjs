// The site's own API routes, mounted in worker.mjs ahead of the static pages.
// Returns null for anything it does not own so the static handler 404s normally.
import { handleContact } from "./contact.mjs";
import { handleEvents } from "./events.mjs";
import { json } from "./http.mjs";

export async function handleApi(request, env, url) {
  const path = url.pathname;
  if (!path.startsWith("/api/")) return null;
  const method = request.method;
  // The auth kit handles these first when its bridge is connected.
  if (path === "/api/auth/config" && method === "GET") return json({ sign_in_ready: false, email_link_ready: false });
  if (path === "/api/auth/me" && method === "GET") return json({ signedIn: false });

  if (path === "/api/health" && method === "GET") {
    return json({ ok: true, status: "ok" });
  }
  if (path === "/api/contact" && method === "POST") {
    return handleContact(request, env);
  }
  if (path === "/api/_site/events" && method === "POST") {
    return handleEvents(request, env);
  }
  return null;
}

export { json };
