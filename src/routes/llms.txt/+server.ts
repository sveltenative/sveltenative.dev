import docs from "virtual:docs-source";

export const prerender = docs.navigation.length > 0;

const SUMMARY =
  "Svelte Native is a native app platform built on the Svelte compiler.";

export function GET() {
  let text = `# Svelte Native\n\n> ${SUMMARY}\n\nThe full docs in one file are at https://sveltenative.dev/llms-full.txt.\n`;
  for (const group of docs.navigation) {
    text += `\n## ${group.title}\n\n`;
    for (const item of group.pages) {
      const description = docs.descriptions[item.path];
      text += `- [${item.label}](https://sveltenative.dev/${item.path})${description == null || description === "" ? "" : `: ${description}`}\n`;
    }
  }
  return new Response(text, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
