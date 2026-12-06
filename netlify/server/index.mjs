import { collectFeeds } from "../../scripts/feeds.mjs";

export const config = { path: "/api/news" };

export default async function handler(request) {
  if (new URL(request.url).pathname !== config.path) return new Response(null, { status: 404 });
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });

  const result = await collectFeeds();
  return Response.json(result, {
    status: result.sources ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
