import { sections } from "#docs/pages";

export const prerender = true;

export function GET(): Response {
  const lines = [
    "# Svelte Native",
    "",
    "> Svelte Native compiles Svelte components (HTML elements, CSS, and TypeScript) into native iOS and Android apps and into a web app, from one codebase.",
    "",
    "- [Every page in one file](https://sveltenative.dev/llms-full.txt)",
  ];
  for (const section of sections) {
    lines.push("", `## ${section.title}`, "");
    for (const page of section.pages)
      lines.push(
        `- [${page.title}](https://sveltenative.dev/docs/${page.slug})`,
      );
  }
  return new Response(`${lines.join("\n")}\n`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
