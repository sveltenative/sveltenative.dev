import type { Component } from "svelte";
import { slug } from "./slug.ts";

type Page = {
  slug: string;
  title: string;
  section: string;
  file: string;
  load: () => Promise<Component<Record<string, unknown>>>;
};

const metadata = import.meta.glob<Record<string, unknown> | undefined>(
  "/src/docs/**/*.md",
  { query: "?metadata", import: "metadata", eager: true },
);
const components = import.meta.glob<Component<Record<string, unknown>>>(
  ["/src/docs/*/*.md", "!**/index.md"],
  { import: "default" },
);

function title(file: string): string {
  const value = metadata[file]?.title;
  if (typeof value !== "string") throw new TypeError(`${file} has no title`);
  return value;
}

export const pages: Array<Page> = [];
export const sections: Array<{ title: string; pages: Array<Page> }> = [];

const files = Object.entries(components).toSorted(([a], [b]) =>
  a.localeCompare(b, "en", { numeric: true }),
);

for (const [file, load] of files) {
  const directory = file.slice(0, file.lastIndexOf("/"));
  const section = title(`${directory}/index.md`);
  const page = { slug: slug(file), title: title(file), section, file, load };
  pages.push(page);
  if (sections.at(-1)?.title === section) sections.at(-1)?.pages.push(page);
  else sections.push({ title: section, pages: [page] });
}
