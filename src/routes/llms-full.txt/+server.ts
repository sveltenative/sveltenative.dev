import { getDocs } from "#lib/server/docs.js";

export const prerender = true;

export async function GET() {
  const docs = await getDocs();
  return new Response(docs.sources.join("\n\n"), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
