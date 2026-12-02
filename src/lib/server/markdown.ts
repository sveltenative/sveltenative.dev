import type { Element, ElementContent, Root as HastRoot } from "hast";
import type {
  Blockquote,
  Heading,
  PhrasingContent,
  Root,
  RootContent,
} from "mdast";
import type { Highlighter } from "shiki";
import GithubSlugger from "github-slugger";
import { toString as hastToString } from "hast-util-to-string";
import { h, s } from "hastscript";
import rehypeRaw from "rehype-raw";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { createCssVariablesTheme, createHighlighter } from "shiki";
import { unified } from "unified";
import { SKIP, visit } from "unist-util-visit";
import type { TocEntry } from "#lib/docs.js";

const LANGUAGES: Record<string, { grammar: string; label: string }> = {
  svelte: { grammar: "svelte", label: "Svelte" },
  ts: { grammar: "typescript", label: "TypeScript" },
  js: { grammar: "javascript", label: "JavaScript" },
  swift: { grammar: "swift", label: "Swift" },
  sh: { grammar: "shellscript", label: "Terminal" },
  css: { grammar: "css", label: "CSS" },
  json: { grammar: "json", label: "JSON" },
  xcconfig: { grammar: "ini", label: "xcconfig" },
  metal: { grammar: "cpp", label: "Metal" },
};

const TOKEN_CLASSES: Record<string, string> = {
  keyword: "k",
  string: "s",
  "string-expression": "s",
  constant: "n",
  function: "f",
  parameter: "a",
  punctuation: "p",
  comment: "c",
  link: "l",
};

const ALERTS: Record<string, string> = {
  NOTE: "Note",
  TIP: "Tip",
  IMPORTANT: "Important",
  WARNING: "Warning",
  CAUTION: "Caution",
};

const theme = createCssVariablesTheme({
  name: "site",
  variablePrefix: "--code-",
  fontStyle: false,
});

const highlighter: { current?: Promise<Highlighter> } = {};

export async function getHighlighter(): Promise<Highlighter> {
  highlighter.current ??= createHighlighter({
    themes: [theme],
    langs: Object.values(LANGUAGES).map((language) => language.grammar),
  });
  return highlighter.current;
}

export function parseMarkdown(text: string): Root {
  return unified().use(remarkParse).use(remarkGfm).parse(text);
}

export function plainText(nodes: Array<RootContent | PhrasingContent>): string {
  let result = "";
  for (const node of nodes) {
    if (node.type === "text" || node.type === "inlineCode")
      result += node.value;
    else if ("children" in node) result += plainText(node.children);
  }
  return result;
}

export function slugHeadings(root: Root): void {
  const slugger = new GithubSlugger();
  visit(root, "heading", (heading: Heading) => {
    const id = slugger.slug(plainText(heading.children));
    heading.data = { ...heading.data, hProperties: { id } };
  });
}

export function headingId(heading: Heading): string {
  const id = heading.data?.hProperties?.id;
  if (typeof id !== "string")
    throw new TypeError("Headings need ids before they're split into pages.");
  return id;
}

export function transformAlerts(root: Root): void {
  visit(root, "blockquote", (quote: Blockquote) => {
    const [first] = quote.children;
    if (first?.type !== "paragraph") return;
    const [lead] = first.children;
    if (lead?.type !== "text") return;
    const match = /^\[!(\w+)\]\s*/.exec(lead.value);
    const kind = match?.[1];
    if (match == null || kind == null) return;
    const title = ALERTS[kind];
    if (title == null) return;
    lead.value = lead.value.slice(match[0].length);
    if (lead.value === "") first.children.shift();
    if (first.children.length === 0) quote.children.shift();
    quote.data = {
      hName: "aside",
      hProperties: { className: ["callout", `callout-${kind.toLowerCase()}`] },
    };
    quote.children.unshift({
      type: "paragraph",
      data: { hProperties: { className: ["callout-title"] } },
      children: [{ type: "text", value: title }],
    });
  });
}

function toHast(nodes: Array<RootContent>): HastRoot {
  const processor = unified()
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw);
  return processor.runSync({ type: "root", children: nodes });
}

function copyButton(): Element {
  const icon = (paths: Array<string>, className: string): Element =>
    s(
      "svg",
      {
        viewBox: "0 0 24 24",
        ariaHidden: "true",
        className: [className],
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1.75",
        strokeLinecap: "round",
        strokeLinejoin: "round",
      },
      paths.map((d) => s("path", { d })),
    );
  return h(
    "button",
    { type: "button", className: ["code-copy"], ariaLabel: "Copy code" },
    [
      icon(
        [
          "M8 8V5.5A1.5 1.5 0 0 1 9.5 4h9A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H16",
          "M4 9.5A1.5 1.5 0 0 1 5.5 8h9A1.5 1.5 0 0 1 16 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 18.5Z",
        ],
        "code-copy-idle",
      ),
      icon(["m5 12.5 4.5 4.5L19 7.5"], "code-copy-done"),
    ],
  );
}

function classes(node: Element): Array<string> {
  const value = node.properties.className;
  return Array.isArray(value) ? value.map(String) : [];
}

function codeBlock(pre: Element, shiki: Highlighter): Element {
  const [code] = pre.children;
  if (code?.type !== "element" || code.tagName !== "code") return pre;
  const name = classes(code)
    .find((value) => value.startsWith("language-"))
    ?.slice("language-".length);
  const text = hastToString(code).replace(/\n$/, "");

  if (name === "mermaid") {
    return h("figure", { className: ["diagram"], dataDiagram: "" }, [
      h("pre", { className: ["diagram-source"] }, [h("code", text)]),
    ]);
  }

  const language = name == null ? undefined : LANGUAGES[name];
  const highlighted = shiki.codeToHast(text, {
    lang: language?.grammar ?? "text",
    theme: "site",
  });
  const [shikiPre] = highlighted.children;
  if (shikiPre?.type !== "element") return pre;
  delete shikiPre.properties.style;
  visit(shikiPre, "element", (span) => {
    const style = span.properties.style;
    if (typeof style !== "string" || span.tagName !== "span") return;
    const names: Array<string> = [];
    const token = /--code-token-([a-z-]+)/.exec(style)?.[1];
    const short = token == null ? undefined : TOKEN_CLASSES[token];
    if (short != null) names.push(short);
    delete span.properties.style;
    if (names.length > 0) span.properties.className = names;
  });

  return h("div", { className: ["code-block"], dataLanguage: name ?? "text" }, [
    h("div", { className: ["code-bar"] }, [
      h("span", { className: ["code-language"] }, language?.label ?? ""),
      copyButton(),
    ]),
    shikiPre,
  ]);
}

type Section = { id: string | undefined; title: string; content: string };

export type Rendered = {
  html: string;
  toc: Array<TocEntry>;
  hasDiagram: boolean;
  sections: Array<Section>;
};

type RenderOptions = {
  tocLevels: [number, number];
  title: string;
  resolveLink: (href: string) => string;
  resolveAsset: (src: string) => string;
};

const HEADING_LEVELS: Record<string, number> = {
  h2: 2,
  h3: 3,
  h4: 4,
  h5: 5,
  h6: 6,
};

function isSkippedForSearch(node: Element): boolean {
  return (
    node.tagName === "thead" ||
    node.properties.dataLanguage != null ||
    node.properties.dataDiagram != null
  );
}

function searchText(node: ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type !== "element" || isSkippedForSearch(node)) return "";
  let text = "";
  for (const child of node.children) text += `${searchText(child)} `;
  return text;
}

function hasLink(node: ElementContent): boolean {
  if (node.type !== "element") return false;
  return node.tagName === "a" || node.children.some((child) => hasLink(child));
}

function idOf(node: Element): string | undefined {
  return typeof node.properties.id === "string"
    ? node.properties.id
    : undefined;
}

class Enhancer {
  #lastHeadingId: string | undefined;
  readonly #options: RenderOptions;
  readonly #shiki: Highlighter;
  readonly toc: Array<TocEntry> = [];
  readonly sections: Array<Section>;
  hasDiagram = false;

  constructor(options: RenderOptions, shiki: Highlighter) {
    this.#options = options;
    this.#shiki = shiki;
    this.sections = [{ id: undefined, title: options.title, content: "" }];
  }

  #heading(node: Element, level: number): void {
    const id = idOf(node);
    if (id == null) return;
    this.#lastHeadingId = id;
    const [top, sub] = this.#options.tocLevels;
    if (level === top || level === sub) {
      const entry: TocEntry = {
        id,
        segments: node.children.map((child) => ({
          text: hastToString(child),
          isCode: child.type === "element" && child.tagName === "code",
        })),
        children: [],
      };
      if (level === top) this.toc.push(entry);
      else this.toc.at(-1)?.children.push(entry);
      this.sections.push({ id, title: hastToString(node), content: "" });
    }
    if (node.children.every((child) => !hasLink(child))) {
      node.children = [
        h("a", { href: `#${id}`, className: ["permalink"] }, node.children),
      ];
    }
  }

  #table(node: Element): Element {
    return h(
      "div",
      {
        className: ["table-wrap"],
        tabIndex: 0,
        role: "region",
        ariaLabelledby: this.#lastHeadingId,
        ariaLabel:
          this.#lastHeadingId == null ? this.#options.title : undefined,
      },
      [node],
    );
  }

  visit(
    node: Element,
    index: number,
    parent: HastRoot | Element,
  ): typeof SKIP | undefined {
    if (node.tagName === "pre") {
      const block = codeBlock(node, this.#shiki);
      if (block.properties.dataDiagram != null) this.hasDiagram = true;
      parent.children[index] = block;
      return SKIP;
    }
    const level = HEADING_LEVELS[node.tagName];
    if (level != null) {
      this.#heading(node, level);
      return SKIP;
    }
    if (node.tagName === "a" && typeof node.properties.href === "string") {
      node.properties.href = this.#options.resolveLink(node.properties.href);
    } else if (
      node.tagName === "img" &&
      typeof node.properties.src === "string"
    ) {
      node.properties.src = this.#options.resolveAsset(node.properties.src);
      node.properties.loading = "lazy";
      node.properties.decoding = "async";
    } else if (node.tagName === "table") {
      parent.children[index] = this.#table(node);
    }
    return undefined;
  }

  collect(tree: HastRoot): void {
    let current = this.sections[0];
    for (const child of tree.children) {
      if (child.type !== "element") continue;
      const id = idOf(child);
      const match =
        id == null
          ? undefined
          : this.sections.find((section) => section.id === id);
      if (match != null) current = match;
      else if (current != null)
        current.content += `${searchText(child).replaceAll(/\s+/g, " ").trim()} `;
    }
    for (const section of this.sections)
      section.content = section.content.trim();
  }
}

export async function renderNodes(
  nodes: Array<RootContent>,
  options: RenderOptions,
): Promise<Rendered> {
  const tree = toHast(nodes);
  const enhancer = new Enhancer(options, await getHighlighter());
  visit(tree, "element", (node, index, parent) => {
    if (parent == null || index == null) return;
    return enhancer.visit(node, index, parent);
  });
  enhancer.collect(tree);
  return {
    html: unified().use(rehypeStringify).stringify(tree),
    toc: enhancer.toc,
    hasDiagram: enhancer.hasDiagram,
    sections: enhancer.sections,
  };
}
