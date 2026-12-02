import type { Rewrite } from "mdsvex";
import { migrate } from "@mdsvex/migrate";
import { compile_text, heading_slug } from "mdsvex/compile";
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { render } from "pele";
import type { DocsSource } from "#lib/build/source.js";
import type { DocsPath, NavGroup, PageLink } from "#lib/docs.js";
import { REPOSITORY_URL } from "#lib/build/source.js";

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

const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

export const DIAGRAM_FONT = {
  fontFamily: '"Fira Sans", -apple-system, system-ui, sans-serif',
  fontSize: 15,
};

const WIDE_DIAGRAM = 1000;

type Draft = {
  slug: string;
  file: string;
  group: string;
  label: string;
  title: string;
  titleId: string;
  body: string;
};

type Page = Draft & {
  ids: Set<string>;
  description: string;
  previous: PageLink | undefined;
  next: PageLink | undefined;
};

function docsFiles(directory: string): Array<string> {
  const root = path.join(directory, "docs");
  const files = readdirSync(root).filter(
    (file) => file.endsWith(".md") && file !== "README.md",
  );
  let decisions: Array<string> = [];
  try {
    decisions = readdirSync(path.join(root, "decisions"))
      .filter((file) => file.endsWith(".md") && file !== "README.md")
      .toSorted((a, b) => a.localeCompare(b))
      .map((file) => `decisions/${file}`);
  } catch {
    decisions = [];
  }
  return [...files, ...decisions];
}

function groupOf(file: string): string {
  if (file.startsWith("decisions/")) return DECISIONS_GROUP;
  return (
    GROUPS.find((group) => group.files.includes(file))?.title ?? OTHER_GROUP
  );
}

function readableDiagrams(markdown: string): string {
  return markdown.replaceAll(
    /^```mermaid\n([\s\S]*?)^```$/gm,
    (fence, source: string) =>
      /^\s*flowchart\s+LR\b/.test(source) &&
      render(source, DIAGRAM_FONT).width > WIDE_DIAGRAM
        ? fence.replace(/^(\s*flowchart\s+)LR\b/m, "$1TD")
        : fence,
  );
}

function closingTick(text: string, from: number, length: number): number {
  let index = text.indexOf("`", from);
  while (index !== -1) {
    let end = index;
    while (text[end] === "`") end++;
    if (end - index === length) return index;
    index = text.indexOf("`", end);
  }
  return -1;
}

const BRACES: Record<string, string> = { "{": "&#123;", "}": "&#125;" };

function codeSpanEnd(text: string, index: number): number {
  let end = index;
  while (text[end] === "`") end++;
  const close = closingTick(text, end, end - index);
  return close === -1 ? end : close + end - index;
}

function literalBraces(text: string): string {
  let result = "";
  let index = 0;
  while (index < text.length) {
    const character = text.charAt(index);
    let stop = index + 1;
    if (character === "\\") stop = index + 2;
    else if (character === "`") stop = codeSpanEnd(text, index);
    result +=
      stop === index + 1
        ? (BRACES[character] ?? character)
        : text.slice(index, stop);
    index = stop;
  }
  return result;
}

function mapProse(markdown: string, map: (text: string) => string): string {
  const output: Array<string> = [];
  let prose: Array<string> = [];
  let fence: string | undefined;
  const flush = (): void => {
    if (prose.length > 0) output.push(map(prose.join("\n")));
    prose = [];
  };
  for (const line of markdown.split("\n")) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence == null && marker != null) {
      flush();
      fence = marker;
      output.push(line);
    } else if (fence != null) {
      output.push(line);
      if (
        line.trim().startsWith(fence) &&
        line.trim().replaceAll(fence.charAt(0), "") === ""
      )
        fence = undefined;
    } else if (line.trim() === "") {
      flush();
      output.push(line);
    } else {
      prose.push(line);
    }
  }
  flush();
  return output.join("\n");
}

function headingOf(line: string): { depth: number; text: string } | undefined {
  const match = /^(#{1,6}) (.*)$/.exec(line);
  const hashes = match?.[1];
  const text = match?.[2];
  return hashes == null || text == null
    ? undefined
    : { depth: hashes.length, text };
}

function linesOutsideFences(
  markdown: string,
): Array<{ line: string; isProse: boolean }> {
  let fence: string | undefined;
  return markdown.split("\n").map((line) => {
    const marker = /^(`{3,})/.exec(line)?.[1];
    if (fence == null && marker != null) {
      fence = marker;
      return { line, isProse: false };
    }
    if (fence != null) {
      if (line.trimEnd() === fence) fence = undefined;
      return { line, isProse: false };
    }
    return { line, isProse: true };
  });
}

async function plainText(markdown: string): Promise<string> {
  const { text } = await compile_text(markdown, { strict_directives: false });
  return text.replaceAll(/\s+/g, " ").trim();
}

async function readDescriptions(
  directory: string,
): Promise<Map<string, string>> {
  const descriptions = new Map<string, string>();
  let text: string;
  try {
    text = readFileSync(path.join(directory, "docs/README.md"), "utf8");
  } catch {
    return descriptions;
  }
  for (const line of text.split("\n")) {
    const match = /^- \[[^\]]+\]\(([^)#]+\.md)\): (.+)$/.exec(line);
    const file = match?.[1];
    const description = match?.[2];
    if (file == null || description == null) continue;
    const plain = await plainText(migrate(literalBraces(description)));
    descriptions.set(file, plain.charAt(0).toUpperCase() + plain.slice(1));
  }
  return descriptions;
}

async function draftsOf(
  directory: string,
  file: string,
): Promise<Array<Draft>> {
  const source = readFileSync(path.join(directory, "docs", file), "utf8");
  const markdown = readableDiagrams(migrate(mapProse(source, literalBraces)));
  const slug = file.replace(/\.md$/, "");
  const group = groupOf(file);
  const isSplit = SPLIT.has(file);
  const drafts: Array<Draft> = [];
  let current: Draft | undefined;
  for (const { line, isProse } of linesOutsideFences(markdown)) {
    const heading = isProse ? headingOf(line) : undefined;
    if (current == null && heading?.depth === 1) {
      const title = await plainText(heading.text);
      current = {
        slug,
        file,
        group,
        label: LABELS[slug] ?? title,
        title,
        titleId: heading_slug(title),
        body: "",
      };
      drafts.push(current);
      continue;
    }
    if (current == null) continue;
    if (isSplit && heading?.depth === 2) {
      const title = await plainText(heading.text);
      const titleId = heading_slug(title);
      current = {
        slug: `${slug}/${titleId}`,
        file,
        group,
        label: title,
        title,
        titleId,
        body: "",
      };
      drafts.push(current);
      continue;
    }
    const promoted =
      heading != null && isSplit && current.slug !== slug
        ? line.slice(1)
        : line;
    current.body += `${promoted}\n`;
  }
  if (drafts.length === 0) throw new Error(`docs/${file} has no title.`);
  return drafts;
}

function pathOf(page: Draft): DocsPath {
  return `docs/${page.slug}`;
}

function summary(text: string): string {
  if (text.length <= 180) return text;
  const cut = text.slice(0, 180);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

function yaml(value: unknown, indent = ""): string {
  if (value != null && typeof value === "object") {
    let result = "";
    for (const [key, item] of Object.entries(value)) {
      if (item === undefined) continue;
      const isNested = item != null && typeof item === "object";
      result += `\n${indent}${key}:${isNested ? yaml(item, `${indent}  `) : ` ${JSON.stringify(item)}`}`;
    }
    return result;
  }
  return JSON.stringify(value);
}

async function pageOf(
  draft: Draft,
  descriptions: Map<string, string>,
): Promise<Page> {
  const text = await compile_text(draft.body, {
    heading_ids: true,
    strict_directives: false,
    code_blocks: false,
  });
  const ids = new Set<string>([draft.titleId]);
  for (const section of text.sections)
    if (section.id != null) ids.add(section.id);
  const isSplitChild = draft.slug.includes("/") && SPLIT.has(draft.file);
  const first =
    text.sections
      .find((section) => section.text !== "")
      ?.text.split("\n\n", 1)[0] ?? "";
  return {
    ...draft,
    ids,
    description:
      (isSplitChild ? undefined : descriptions.get(draft.file)) ??
      summary(first.replaceAll(/\s+/g, " ").trim()),
    previous: undefined,
    next: undefined,
  };
}

function linkNeighbors(pages: Array<Page>): void {
  for (const [index, page] of pages.entries()) {
    const previous = pages[index - 1];
    const next = pages[index + 1];
    page.previous =
      previous == null
        ? undefined
        : { path: pathOf(previous), label: previous.label };
    page.next =
      next == null ? undefined : { path: pathOf(next), label: next.label };
  }
}

function navigationOf(pages: Array<Page>): Array<NavGroup> {
  const navigation: Array<NavGroup> = [];
  for (const page of pages) {
    let group = navigation.find((candidate) => candidate.title === page.group);
    if (group == null) {
      group = { title: page.group, pages: [] };
      navigation.push(group);
    }
    group.pages.push({ path: pathOf(page), label: page.label });
  }
  return navigation;
}

export class DocsContent {
  readonly #source: DocsSource;
  readonly #directory: string;
  readonly #files: Set<string>;
  readonly #ref: string;
  readonly #isStrict: boolean;
  #pages: Array<Page> = [];
  #byDocument = new Map<string, Page>();
  navigation: Array<NavGroup> = [];
  descriptions: Record<DocsPath, string> = {};
  sources: Array<string> = [];

  readonly rewrite: Rewrite = (url, { filename, type }) => {
    const page = filename == null ? undefined : this.#byDocument.get(filename);
    if (page == null || type !== "link" || EXTERNAL.test(url)) return;
    const [rawPath = "", hash] = url.split("#", 2);
    if (rawPath === "")
      return hash != null && page.ids.has(hash)
        ? undefined
        : this.#page(page, url, page.file, hash);
    const target = path.posix.normalize(
      path.posix.join(path.posix.dirname(`docs/${page.file}`), rawPath),
    );
    if (target === "docs/README.md" && hash == null) return "/docs";
    if (target.startsWith("docs/") && target.endsWith(".md"))
      return this.#page(page, url, target.slice("docs/".length), hash);
    return this.#repository(page, url, target, hash);
  };

  constructor(source: DocsSource, directory: string, isStrict: boolean) {
    this.#source = source;
    this.#directory = directory;
    this.#isStrict = isStrict;
    this.#files = new Set(source.files);
    this.#ref = source.ref === "local" ? "main" : source.ref;
  }

  #report(problem: string): void {
    if (this.#isStrict)
      throw new Error(`The docs have a broken link: ${problem}`);
    console.warn(problem);
  }

  #documentOf(page: Draft): string {
    return path.join(this.#directory, page.slug, "+page.md");
  }

  #emit(): void {
    const kept = new Set<string>();
    for (const page of this.#pages) {
      const document = this.#documentOf(page);
      const folder = path.dirname(document);
      mkdirSync(folder, { recursive: true });
      const sourceFile = `docs/${page.file}`;
      const frontmatter = yaml({
        title: page.title,
        title_id: page.titleId,
        group: page.group,
        description: page.description,
        path: pathOf(page),
        edit_url: `${REPOSITORY_URL}/edit/${this.#ref}/${EDIT_SOURCES[sourceFile] ?? sourceFile}`,
        previous: page.previous,
        next: page.next,
      });
      const body = this.#localizeImages(page, folder, kept);
      const text = `---${frontmatter}\n---\n\n${body}`;
      kept.add(document);
      let existing: string | undefined;
      try {
        existing = readFileSync(document, "utf8");
      } catch {
        existing = undefined;
      }
      if (existing !== text) writeFileSync(document, text);
    }
    this.#prune(this.#directory, kept);
  }

  #prune(folder: string, kept: Set<string>): boolean {
    let isEmpty = true;
    const entries = readdirSync(folder, { withFileTypes: true });
    for (const entry of entries) {
      const target = path.join(folder, entry.name);
      if (entry.isDirectory() ? this.#prune(target, kept) : !kept.has(target)) {
        rmSync(target, { recursive: true, force: true });
      } else {
        isEmpty = false;
      }
    }
    return isEmpty;
  }

  #localizeImages(page: Page, folder: string, kept: Set<string>): string {
    const imports: Array<string> = [];
    const body = page.body.replaceAll(
      /<img\b([^>]*?)\ssrc="([^"]+)"([^>]*)>/g,
      (tag: string, before: string, src: string, after: string) => {
        if (EXTERNAL.test(src) || src.startsWith("/")) return tag;
        const target = path.posix.normalize(
          path.posix.join(path.posix.dirname(`docs/${page.file}`), src),
        );
        if (!this.#files.has(target)) {
          this.#report(
            `docs/${page.file} shows ${src}, which isn't in the repository.`,
          );
          return tag;
        }
        const name = path.posix.basename(target);
        const copy = path.join(folder, name);
        copyFileSync(path.join(this.#source.directory, target), copy);
        kept.add(copy);
        const binding = `image_${imports.length}`;
        imports.push(`  import ${binding} from "./${name}";`);
        return `<img${before} src={${binding}} loading="lazy" decoding="async"${after}>`;
      },
    );
    return imports.length === 0
      ? body
      : `<script>\n${imports.join("\n")}\n</script>\n\n${body}`;
  }

  #page(
    from: Page,
    href: string,
    file: string,
    hash: string | undefined,
  ): string {
    const page =
      hash == null
        ? this.#pages.find((candidate) => candidate.file === file)
        : this.#pages.find(
            (candidate) => candidate.file === file && candidate.ids.has(hash),
          );
    if (page == null) {
      this.#report(`docs/${from.file} links to ${href}, which doesn't exist.`);
      return href;
    }
    return hash == null ? `/${pathOf(page)}` : `/${pathOf(page)}#${hash}`;
  }

  #repository(
    from: Page,
    href: string,
    target: string,
    hash: string | undefined,
  ): string {
    const isFile = this.#files.has(target);
    const isDirectory =
      !isFile &&
      this.#source.files.some((file) => file.startsWith(`${target}/`));
    if (!isFile && !isDirectory) {
      this.#report(
        `docs/${from.file} links to ${href}, which isn't in the repository.`,
      );
      return href;
    }
    return `${REPOSITORY_URL}/${isFile ? "blob" : "tree"}/${this.#ref}/${target}${hash == null ? "" : `#${hash}`}`;
  }

  async write(): Promise<void> {
    const files = docsFiles(this.#source.directory);
    const ordered = [
      ...GROUPS.flatMap((group) =>
        group.files.filter((file) => files.includes(file)),
      ),
      ...files.filter((file) => groupOf(file) === OTHER_GROUP),
      ...files.filter((file) => groupOf(file) === DECISIONS_GROUP),
    ];
    const descriptions = await readDescriptions(this.#source.directory);
    const pages: Array<Page> = [];
    for (const file of ordered) {
      const drafts = await draftsOf(this.#source.directory, file);
      for (const draft of drafts) pages.push(await pageOf(draft, descriptions));
    }
    linkNeighbors(pages);
    this.#pages = pages;
    this.#byDocument = new Map(
      pages.map((page) => [this.#documentOf(page), page]),
    );
    this.navigation = navigationOf(pages);
    this.descriptions = Object.fromEntries(
      pages.map((page) => [pathOf(page), page.description]),
    );
    this.sources = ordered.map((file) =>
      readFileSync(path.join(this.#source.directory, "docs", file), "utf8"),
    );
    this.#emit();
  }
}
