import type { Tokens } from "marked";
import { Marked } from "marked";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { bundledLanguages, createHighlighter } from "shiki";
import { root } from "./docs-source.ts";

type Heading = { id: string; title: string; depth: number };

type Page = {
  slug: string;
  title: string;
  section: string;
  html: string;
  headings: Array<Heading>;
};

type Section = { title: string; pages: Array<{ slug: string; title: string }> };

const NUMBERED = /^\d+-/;
const CALLOUT = /^\[!(NOTE|LEGACY|DETAILS)\][ \t]*(.*)/;
const THEME = "github-dark-default";

const highlighter = await createHighlighter({
  themes: [THEME],
  langs: ["svelte", "ts", "js", "sh", "css", "html", "json"],
});

function escape(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function plain(html: string): string {
  return html
    .replaceAll(/<[^>]*>/g, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");
}

function frontmatter(source: string): { title: string; body: string } {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(source);
  const title = /^title:(.+)$/m.exec(match?.[1] ?? "")?.[1]?.trim() ?? "";
  return { title, body: source.slice(match?.[0].length ?? 0) };
}

function include(body: string, directory: string): string {
  return body
    .replaceAll(/^@include (\S+)$/gm, (_, file: string) =>
      readFileSync(path.join(directory, file), "utf8"),
    )
    .replaceAll(/^<!-- .*? -->\n?/gm, "");
}

function numbered(directory: string, isDirectory: boolean): Array<string> {
  return readdirSync(directory, { withFileTypes: true })
    .filter(
      (entry) =>
        NUMBERED.test(entry.name) &&
        (isDirectory ? entry.isDirectory() : entry.name.endsWith(".md")),
    )
    .map((entry) => entry.name)
    .toSorted((a, b) => a.localeCompare(b, "en", { numeric: true }));
}

function codeBlock({ text, lang }: Tokens.Code): string {
  const file =
    /^\/\/\/ file: (.+)\n/.exec(text) ?? /^<!--- file: (.+?) --->\n/.exec(text);
  const code = file == null ? text : text.slice(file[0].length);
  const language =
    lang != null && Object.hasOwn(bundledLanguages, lang) ? lang : "text";
  const html = highlighter.codeToHtml(code, {
    lang: language,
    theme: THEME,
    transformers: [
      {
        pre(node) {
          delete node.properties.style;
        },
      },
    ],
  });
  const name =
    file?.[1] == null
      ? ""
      : `<span class="code-file">${escape(file[1])}</span>`;
  return `<div class="code-block">${name}${html}</div>`;
}

function render(body: string): { html: string; headings: Array<Heading> } {
  const headings: Array<Heading> = [];
  const ids = new Set<string>();
  const marked: Marked = new Marked({
    renderer: {
      code: codeBlock,
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const title = plain(html);
        let id = slugify(title);
        for (let index = 2; ids.has(id); index++)
          id = `${slugify(title)}-${index}`;
        ids.add(id);
        if (depth <= 3) headings.push({ id, title, depth });
        return `<h${depth} id="${id}"><a href="#${id}">${html}</a></h${depth}>\n`;
      },
      blockquote({ text, tokens }): string {
        const callout = CALLOUT.exec(text);
        if (callout == null)
          return `<blockquote>${this.parser.parse(tokens)}</blockquote>\n`;
        const [marker = "", kind = "", summary = ""] = callout;
        if (kind === "DETAILS") {
          const content = marked.lexer(text.slice(marker.length).trim());
          return `<details class="callout"><summary>${marked.parseInline(summary, { async: false })}</summary>${this.parser.parse(content)}</details>\n`;
        }
        const content = marked.lexer(
          text.slice(marker.length - summary.length),
        );
        return `<div class="callout callout-${kind.toLowerCase()}">${this.parser.parse(content)}</div>\n`;
      },
      link({ href, tokens }) {
        const text = this.parser.parseInline(tokens);
        const target = /^[a-z0-9-]+(?:#.*)?$/.test(href)
          ? `/docs/${href}`
          : href;
        return `<a href="${escape(target)}">${text}</a>`;
      },
    },
  });
  return { html: marked.parse(body, { async: false }), headings };
}

function load(): { sections: Array<Section>; pages: Array<Page> } {
  const sections: Array<Section> = [];
  const pages: Array<Page> = [];
  for (const folder of numbered(root, true)) {
    const directory = path.join(root, folder);
    const { title: section } = frontmatter(
      readFileSync(path.join(directory, "index.md"), "utf8"),
    );
    const entries: Section["pages"] = [];
    for (const file of numbered(directory, false)) {
      const { title, body } = frontmatter(
        readFileSync(path.join(directory, file), "utf8"),
      );
      if (body.trim() === "") continue;
      const slug = file.replace(NUMBERED, "").replace(/\.md$/, "");
      if (pages.some((page) => page.slug === slug))
        throw new Error(`Two docs pages share the slug ${slug}`);
      entries.push({ slug, title });
      pages.push({ slug, title, section, ...render(include(body, directory)) });
    }
    if (entries.length > 0) sections.push({ title: section, pages: entries });
  }
  return { sections, pages };
}

const docs = load();

export const sections = docs.sections;

export function page(
  slug: string,
): { page: Page; previous: Page | undefined; next: Page | undefined } | null {
  const index = docs.pages.findIndex((entry) => entry.slug === slug);
  const found = docs.pages[index];
  if (found == null) return null;
  return {
    page: found,
    previous: docs.pages[index - 1],
    next: docs.pages[index + 1],
  };
}

export const slugs = docs.pages.map(({ slug }) => slug);
