import { fence_meta } from "mdsvex/compile";
import { pages } from "#docs/pages";

export const prerender = true;

const sources = import.meta.glob<string>("/src/docs/**/*", {
  query: "?raw",
  import: "default",
  eager: true,
});

function inline(file: string, markdown: string): string {
  return markdown
    .replace(/^---\n[\s\S]*?\n---\n/, "")
    .replaceAll(/^```([^\n]*)\n\n?```$/gm, (fence, info: string) => {
      const { lang, src } = fence_meta(info);
      if (src == null) return fence;
      const target = new URL(src.replace(/#.*$/, ""), `file://${file}`);
      return `\`\`\`${lang}\n${sources[target.pathname] ?? ""}\`\`\``;
    })
    .trim();
}

export function GET(): Response {
  const text = pages
    .map(
      ({ title, file }) => `# ${title}\n\n${inline(file, sources[file] ?? "")}`,
    )
    .join("\n\n");
  return new Response(`${text}\n`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
