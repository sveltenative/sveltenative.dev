import docs from "virtual:docs-source";

export const prerender = true;

export function GET() {
  return new Response(docs.sources.join("\n\n"), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
