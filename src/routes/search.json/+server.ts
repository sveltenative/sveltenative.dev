import type { DocumentText } from "mdsvex/compile";
import { json } from "@sveltejs/kit";
import docs from "virtual:docs-source";
import type { NavPage, SearchBlock } from "#lib/docs.js";

export const prerender = docs.navigation.length > 0;

const texts = import.meta.glob<DocumentText>("/src/routes/docs/**/+page.md", {
  query: "?text",
  import: "default",
  eager: true,
});

const metadata = import.meta.glob<Record<string, unknown> | undefined>(
  "/src/routes/docs/**/+page.md",
  { query: "?metadata", import: "metadata", eager: true },
);

function blocksOf(
  page: NavPage,
  group: string,
  text: DocumentText,
  title: string,
): Array<SearchBlock> {
  let current: SearchBlock = {
    href: page.path,
    breadcrumbs: [group],
    title,
    content: "",
    rank: 2,
  };
  const blocks = [current];
  for (const section of text.sections) {
    const isBlock =
      section.id != null && section.depth >= 2 && section.depth <= 3;
    if (isBlock) {
      current = {
        href: `${page.path}#${section.id}`,
        breadcrumbs: [group, title],
        title: section.heading,
        content: "",
        rank: 1,
      };
      blocks.push(current);
    } else if (section.depth > 3) {
      current.content += ` ${section.heading}`;
    }
    current.content += ` ${section.text}`;
  }
  for (const block of blocks)
    block.content = block.content.replaceAll(/\s+/g, " ").trim().slice(0, 2400);
  return blocks;
}

export function GET() {
  const blocks: Array<SearchBlock> = [];
  for (const group of docs.navigation) {
    for (const page of group.pages) {
      const file = `/src/routes/${page.path.replace(/^docs\//, "docs/(content)/")}/+page.md`;
      const text = texts[file];
      if (text == null) continue;
      const title = metadata[file]?.title;
      blocks.push(
        ...blocksOf(
          page,
          group.title,
          text,
          typeof title === "string" ? title : page.label,
        ),
      );
    }
  }
  return json(blocks);
}
