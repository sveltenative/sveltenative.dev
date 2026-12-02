import type { RootContent } from "mdast";
import { dev } from "$app/env";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import source from "virtual:docs-source";
import type { DocPage, DocsPath, NavGroup, SearchBlock } from "#lib/docs.js";
import { REPOSITORY_URL } from "#lib/build/source.js";
import {
  headingId,
  parseMarkdown,
  plainText,
  renderNodes,
  slugHeadings,
  transformAlerts,
} from "#lib/server/markdown.js";

const GROUPS: Array<{ title: string; files: Array<string> }> = [
  {
    title: "Introduction",
    files: [
      "getting-started.md",
      "coming-from-swiftui.md",
      "coming-from-sveltekit.md",
      "coming-from-react-native.md",
    ],
  },
  {
    title: "Building apps",
    files: [
      "routing.md",
      "navigation.md",
      "layouts.md",
      "forms.md",
      "loading-data.md",
      "environment.md",
      "styling.md",
      "tailwind.md",
    ],
  },
  {
    title: "Elements",
    files: ["elements.md", "svelte-features.md", "svelte-versions.md"],
  },
  { title: "Reference", files: ["reference.md"] },
  {
    title: "Native code",
    files: ["native-modules.md", "embedding.md", "web-apis.md"],
  },
  { title: "Add-ons", files: ["charts.md", "maps.md", "notifications.md"] },
  {
    title: "Ecosystem",
    files: ["libraries.md", "ecosystem.md", "ai-tools.md"],
  },
  {
    title: "Shipping",
    files: ["performance.md", "testing.md", "debugging.md", "app-store.md"],
  },
  { title: "Internals", files: ["architecture.md", "protocol.md"] },
];

const DECISIONS_GROUP = "Decisions";
const OTHER_GROUP = "More";

const LABELS: Record<string, string> = {
  "coming-from-react-native": "Coming from React Native",
  layouts: "Layouts",
  environment: "Device environment",
  reference: "Overview",
  "native-modules": "Native modules",
  embedding: "Embedding in Swift",
  "app-store": "App Store",
};

const SPLIT = new Set(["reference.md"]);

const EDIT_SOURCES: Record<string, string> = {
  "docs/reference.md": "src/elements.ts",
};

const SKIPPED = new Set(["README.md"]);

type Draft = {
  slug: string;
  file: string;
  group: string;
  label: string;
  title: string;
  titleId: string | undefined;
  nodes: Array<RootContent>;
  tocLevels: [number, number];
};

export type Docs = {
  pages: Array<DocPage>;
  navigation: Array<NavGroup>;
  descriptions: Record<string, string>;
  search: Array<SearchBlock>;
  assets: Map<string, string>;
  sources: Array<string>;
};

function docsFiles(): Array<string> {
  const root = path.join(source.directory, "docs");
  const files = readdirSync(root).filter(
    (file) => file.endsWith(".md") && !SKIPPED.has(file),
  );
  const decisions = path.join(root, "decisions");
  let decisionFiles: Array<string> = [];
  try {
    decisionFiles = readdirSync(decisions)
      .filter((file) => file.endsWith(".md") && file !== "README.md")
      .toSorted((a, b) => a.localeCompare(b))
      .map((file) => `decisions/${file}`);
  } catch {
    decisionFiles = [];
  }
  return [...files, ...decisionFiles];
}

function signature(files: Array<string>): string {
  let result = source.commit;
  for (const file of files) {
    result += `:${file}@${statSync(path.join(source.directory, "docs", file)).mtimeMs}`;
  }
  return result;
}

function readDescriptions(): Record<string, string> {
  const descriptions: Record<string, string> = {};
  let text: string;
  try {
    text = readFileSync(path.join(source.directory, "docs/README.md"), "utf8");
  } catch {
    return descriptions;
  }
  for (const line of text.split("\n")) {
    const match = /^- \[[^\]]+\]\(([^)#]+\.md)\): (.+)$/.exec(line);
    const file = match?.[1];
    const description = match?.[2];
    if (file == null || description == null) continue;
    const text = parseMarkdown(description)
      .children.map((node) => plainText([node]))
      .join(" ");
    descriptions[file] = text.charAt(0).toUpperCase() + text.slice(1);
  }
  return descriptions;
}

function firstParagraph(nodes: Array<RootContent>): string {
  const paragraph = nodes.find((node) => node.type === "paragraph");
  if (paragraph == null) return "";
  const text = plainText([paragraph]).replaceAll(/\s+/g, " ").trim();
  if (text.length <= 180) return text;
  const cut = text.slice(0, 180);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

function groupOf(file: string): string {
  if (file.startsWith("decisions/")) return DECISIONS_GROUP;
  return (
    GROUPS.find((group) => group.files.includes(file))?.title ?? OTHER_GROUP
  );
}

function draftsOf(file: string): Array<Draft> {
  const tree = parseMarkdown(
    readFileSync(path.join(source.directory, "docs", file), "utf8"),
  );
  slugHeadings(tree);
  transformAlerts(tree);
  const slug = file.replace(/\.md$/, "");
  const group = groupOf(file);
  const titleIndex = tree.children.findIndex(
    (node) => node.type === "heading" && node.depth === 1,
  );
  const titleNode = tree.children[titleIndex];
  if (titleNode?.type !== "heading")
    throw new Error(`docs/${file} has no title.`);
  const title = plainText(titleNode.children);
  const body = tree.children.filter((_, index) => index !== titleIndex);
  const label = LABELS[slug] ?? title;

  if (!SPLIT.has(file)) {
    return [
      {
        slug,
        file,
        group,
        label,
        title,
        titleId: headingId(titleNode),
        nodes: body,
        tocLevels: [2, 3],
      },
    ];
  }

  const drafts: Array<Draft> = [
    {
      slug,
      file,
      group,
      label,
      title,
      titleId: headingId(titleNode),
      nodes: [],
      tocLevels: [2, 3],
    },
  ];
  for (const node of body) {
    if (node.type === "heading" && node.depth === 2) {
      const id = headingId(node);
      const sectionTitle = plainText(node.children);
      drafts.push({
        slug: `${slug}/${id}`,
        file,
        group,
        label: sectionTitle,
        title: sectionTitle,
        titleId: id,
        nodes: [],
        tocLevels: [3, 4],
      });
      continue;
    }
    drafts.at(-1)?.nodes.push(node);
  }
  return drafts;
}

function idsOf(nodes: Array<RootContent>): Array<string> {
  const ids: Array<string> = [];
  const walk = (list: Array<RootContent>): void => {
    for (const node of list) {
      if (node.type === "heading") ids.push(headingId(node));
      if ("children" in node) walk(node.children);
    }
  };
  walk(nodes);
  return ids;
}

const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

function pathOf(draft: Draft): DocsPath {
  return `docs/${draft.slug}`;
}

class Linker {
  readonly #anchors = new Map<string, Map<string, DocsPath>>();
  readonly #entries = new Map<string, DocsPath>();
  readonly #files = new Set(source.files);
  readonly problems: Array<string> = [];
  readonly assets = new Map<string, string>();
  readonly ref = source.ref === "local" ? "main" : source.ref;

  constructor(drafts: Array<Draft>) {
    for (const draft of drafts) {
      const pagePath = pathOf(draft);
      if (!this.#entries.has(draft.file))
        this.#entries.set(draft.file, pagePath);
      const map = this.#anchors.get(draft.file) ?? new Map<string, DocsPath>();
      this.#anchors.set(draft.file, map);
      if (draft.titleId != null) map.set(draft.titleId, pagePath);
      for (const id of idsOf(draft.nodes)) map.set(id, pagePath);
    }
  }

  #page(
    from: string,
    href: string,
    file: string,
    hash: string | undefined,
  ): string {
    const pagePath =
      hash == null
        ? this.#entries.get(file)
        : this.#anchors.get(file)?.get(hash);
    if (pagePath == null) {
      this.problems.push(`docs/${from} links to ${href}, which doesn't exist.`);
      return href;
    }
    return hash == null ? `/${pagePath}` : `/${pagePath}#${hash}`;
  }

  #repository(
    from: string,
    href: string,
    target: string,
    hash: string | undefined,
  ): string {
    const isFile = this.#files.has(target);
    const isDirectory =
      !isFile && source.files.some((file) => file.startsWith(`${target}/`));
    if (!isFile && !isDirectory) {
      this.problems.push(
        `docs/${from} links to ${href}, which isn't in the repository.`,
      );
      return href;
    }
    const kind = isFile ? "blob" : "tree";
    return `${REPOSITORY_URL}/${kind}/${this.ref}/${target}${hash == null ? "" : `#${hash}`}`;
  }

  link(from: string, href: string): string {
    if (EXTERNAL.test(href)) return href;
    const [rawPath = "", hash] = href.split("#", 2);
    const target =
      rawPath === ""
        ? `docs/${from}`
        : path.posix.normalize(
            path.posix.join(path.posix.dirname(`docs/${from}`), rawPath),
          );
    if (target === "docs/README.md" && hash == null) return "/docs";
    if (target.startsWith("docs/") && target.endsWith(".md")) {
      return this.#page(from, href, target.slice("docs/".length), hash);
    }
    return this.#repository(from, href, target, hash);
  }

  asset(from: string, src: string): string {
    if (EXTERNAL.test(src)) return src;
    const target = path.posix.normalize(
      path.posix.join(path.posix.dirname(`docs/${from}`), src),
    );
    if (!this.#files.has(target)) {
      this.problems.push(
        `docs/${from} shows ${src}, which isn't in the repository.`,
      );
      return src;
    }
    const name = path.posix.basename(target);
    const existing = this.assets.get(name);
    if (existing != null && existing !== target)
      this.problems.push(`Two images are named ${name}.`);
    this.assets.set(name, target);
    return `/media/${name}`;
  }
}

async function renderDraft(
  draft: Draft,
  linker: Linker,
  descriptions: Record<string, string>,
): Promise<{ page: DocPage; blocks: Array<SearchBlock> }> {
  const pagePath = pathOf(draft);
  const rendered = await renderNodes(draft.nodes, {
    title: draft.title,
    tocLevels: draft.tocLevels,
    resolveLink: (href) => linker.link(draft.file, href),
    resolveAsset: (src) => linker.asset(draft.file, src),
  });
  const sourceFile = `docs/${draft.file}`;
  const editFile = EDIT_SOURCES[sourceFile] ?? sourceFile;
  const isSplitChild = draft.slug.includes("/") && SPLIT.has(draft.file);
  const page: DocPage = {
    path: pagePath,
    title: draft.title,
    titleId: draft.titleId,
    group: draft.group,
    description:
      (isSplitChild ? undefined : descriptions[draft.file]) ??
      firstParagraph(draft.nodes),
    html: rendered.html,
    toc: rendered.toc,
    editUrl: `${REPOSITORY_URL}/edit/${linker.ref}/${editFile}`,
    hasDiagram: rendered.hasDiagram,
    previous: undefined,
    next: undefined,
  };
  const blocks = rendered.sections.map((section, index): SearchBlock => ({
    href: section.id == null ? pagePath : `${pagePath}#${section.id}`,
    breadcrumbs:
      section.id == null ? [draft.group] : [draft.group, draft.title],
    title: section.title,
    content: section.content.slice(0, 2400),
    rank: index === 0 ? 2 : 1,
  }));
  return { page, blocks };
}

function connect(pages: Array<DocPage>, drafts: Array<Draft>): void {
  const labels = new Map(drafts.map((draft) => [pathOf(draft), draft.label]));
  for (const [index, page] of pages.entries()) {
    const previous = pages[index - 1];
    const next = pages[index + 1];
    page.previous =
      previous == null
        ? undefined
        : {
            path: previous.path,
            label: labels.get(previous.path) ?? previous.title,
          };
    page.next =
      next == null
        ? undefined
        : { path: next.path, label: labels.get(next.path) ?? next.title };
  }
}

function navigationOf(drafts: Array<Draft>): Array<NavGroup> {
  const navigation: Array<NavGroup> = [];
  for (const draft of drafts) {
    let group = navigation.find((candidate) => candidate.title === draft.group);
    if (group == null) {
      group = { title: draft.group, pages: [] };
      navigation.push(group);
    }
    group.pages.push({ path: pathOf(draft), label: draft.label });
  }
  return navigation;
}

async function build(files: Array<string>): Promise<Docs> {
  const ordered = [
    ...GROUPS.flatMap((group) =>
      group.files.filter((file) => files.includes(file)),
    ),
    ...files.filter((file) => groupOf(file) === OTHER_GROUP),
    ...files.filter((file) => groupOf(file) === DECISIONS_GROUP),
  ];
  const drafts = ordered.flatMap((file) => draftsOf(file));
  const descriptions = readDescriptions();
  const linker = new Linker(drafts);

  const pages: Array<DocPage> = [];
  const search: Array<SearchBlock> = [];
  for (const draft of drafts) {
    const { page, blocks } = await renderDraft(draft, linker, descriptions);
    pages.push(page);
    search.push(...blocks);
  }

  if (linker.problems.length > 0) {
    const message = `The docs have broken links:\n${linker.problems.join("\n")}`;
    if (!dev) throw new Error(message);
    console.warn(message);
  }

  connect(pages, drafts);

  const pageDescriptions: Record<string, string> = {};
  for (const page of pages) pageDescriptions[page.path] = page.description;

  return {
    pages,
    navigation: navigationOf(drafts),
    descriptions: pageDescriptions,
    search,
    assets: linker.assets,
    sources: ordered.map((file) =>
      readFileSync(path.join(source.directory, "docs", file), "utf8"),
    ),
  };
}

const cache = new Map<string, Promise<Docs>>();

export async function getDocs(): Promise<Docs> {
  const files = docsFiles();
  const key = signature(files);
  let docs = cache.get(key);
  if (docs == null) {
    cache.clear();
    docs = build(files);
    cache.set(key, docs);
  }
  return docs;
}

export function sourcePath(asset: string): string {
  return path.join(source.directory, asset);
}
