// Tiny shared helper for the site's own API routes. Kept separate so the route
// modules never import each other (an ESM import cycle between router and its
// handlers is legal but fragile in a Worker bundle).
export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
