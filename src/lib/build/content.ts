import type { Rewrite } from "mdsvex";
import { migrate } from "@mdsvex/migrate";
import { compile_text } from "mdsvex/compile";
import {
  copyFileSync,
  existsSync,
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
import { linkCollector, nestedHeadingIds } from "#lib/build/headings.js";
import { DOCS, REPOSITORY_URL } from "#lib/build/source.js";

const EXTERNAL = /^(?:[a-z][\d+.a-z-]*:|\/)/i;

const PREFIX = /^\d+-/;

export const DIAGRAM_FONT = {
  fontFamily: '"Fira Sans", -apple-system, system-ui, sans-serif',
  fontSize: 15,
};

const WIDE_DIAGRAM = 1000;

type Draft = { file: string; title: string; group: string };

type Page = {
  slug: string;
  file: string;
  folder: string;
  group: string;
  title: string;
  description: string;
  source: string;
  body: string;
  links: Array<string>;
  ids: Set<string>;
  previous: PageLink | undefined;
  next: PageLink | undefined;
};

function readTree(root: string): Map<string, string> {
  const files = new Map<string, string>();
  if (!existsSync(root)) return files;
  const entries = readdirSync(root, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    const file = path.join(entry.parentPath, entry.name);
    const parts = path.relative(root, file).split(path.sep);
    if (
      entry.isFile() &&
      entry.name.endsWith(".md") &&
      parts.every((part) => !part.startsWith("."))
    )
      files.set(parts.join("/"), readFileSync(file, "utf8"));
  }
  return files;
}

function byTreeOrder(a: string, b: string): number {
  const left = a.split("/");
  const right = b.split("/");
  for (const [index, part] of left.entries()) {
    const other = right[index];
    if (other == null) return 1;
    if (part !== other)
      return part.localeCompare(other, "en", { numeric: true });
  }
  return left.length - right.length;
}

function splitFrontmatter(text: string): {
  title: string | undefined;
  description: string | undefined;
  body: string;
} {
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text);
  const frontmatter = match?.[1] ?? "";
  const field = (name: string): string | undefined => {
    const value = new RegExp(`^${name}:(.*)$`, "m")
      .exec(frontmatter)?.[1]
      ?.trim()
      .replace(/^(["'])(.*)\1$/, "$2");
    return value == null || value === "" ? undefined : value;
  };
  return {
    title: field("title"),
    description: field("description"),
    body: match == null ? text : text.slice(match[0].length),
  };
}

function folderOf(file: string): string {
  const index = file.lastIndexOf("/");
  return index === -1 ? "" : file.slice(0, index);
}

function indexOf(folder: string): string {
  return folder === "" ? "index.md" : `${folder}/index.md`;
}

function slugOf(file: string): string {
  return path.posix.basename(file, ".md").replace(PREFIX, "");
}

function foldersOf(file: string): Array<string> {
  const parts = file.split("/").slice(0, -1);
  return ["", ...parts.map((_, index) => parts.slice(0, index + 1).join("/"))];
}

function titleOf(
  files: ReadonlyMap<string, string>,
  file: string,
): string | undefined {
  return splitFrontmatter(files.get(file) ?? "").title;
}

function sectionTitles(
  files: ReadonlyMap<string, string>,
  names: Array<string>,
  problems: Array<string>,
): Map<string, string> {
  const sections = new Map<string, string>();
  const folders = new Set(names.flatMap((name) => foldersOf(name)));
  for (const folder of folders) {
    const file = indexOf(folder);
    const title = titleOf(files, file);
    if (title == null)
      problems.push(
        `${DOCS}/${file}: the section has no title${files.has(file) ? "" : " because the file is missing"}`,
      );
    sections.set(folder, title ?? folder);
  }
  return sections;
}

function outline(files: ReadonlyMap<string, string>): {
  home: string;
  drafts: Array<Draft>;
} {
  const names = files
    .keys()
    .filter((file) => path.posix.basename(file) !== "index.md")
    .toArray()
    .toSorted(byTreeOrder);
  const problems: Array<string> = [];
  const sections = sectionTitles(files, names, problems);
  const owners = new Map<string, string>();
  const drafts: Array<Draft> = [];
  for (const file of names) {
    const title = titleOf(files, file);
    if (title == null)
      problems.push(`${DOCS}/${file}: the frontmatter has no title`);
    const slug = slugOf(file);
    const owner = owners.get(slug);
    if (owner != null)
      problems.push(
        `${DOCS}/${file}: slug "${slug}" is also used by ${DOCS}/${owner}`,
      );
    owners.set(slug, owner ?? file);
    drafts.push({
      file,
      title: title ?? slug,
      group: sections.get(folderOf(file)) ?? "",
    });
  }
  if (problems.length > 0) throw report(problems);
  return { home: sections.get("") ?? "", drafts };
}

function brokenLinks(pages: Array<Page>): Array<string> {
  const bySlug = new Map(pages.map((page) => [page.slug, page]));
  const problems: Array<string> = [];
  for (const page of pages) {
    for (const target of page.links) {
      if (EXTERNAL.test(target)) continue;
      const [slug = "", anchor] = target.split("#", 2);
      const linked = slug === "" ? page : bySlug.get(slug);
      if (linked == null)
        problems.push(`${DOCS}/${page.file}: ${target} doesn't name a page`);
      else if (anchor != null && !linked.ids.has(anchor))
        problems.push(
          `${DOCS}/${page.file}: ${target} names a heading that doesn't exist`,
        );
    }
  }
  return problems;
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

function pathOf(page: Page): DocsPath {
  return `docs/${page.slug}`;
}

async function pageOf(
  file: string,
  text: string,
  title: string,
  group: string,
): Promise<Page> {
  const { description, body } = splitFrontmatter(text);
  const prepared = readableDiagrams(migrate(mapProse(body, literalBraces)));
  const links: Array<string> = [];
  const plain = await compile_text(prepared, {
    heading_ids: true,
    strict_directives: false,
    code_blocks: false,
    plugins: [nestedHeadingIds(), linkCollector(links)],
  });
  const ids = new Set<string>();
  for (const section of plain.sections)
    if (section.id != null) ids.add(section.id);
  const first =
    plain.sections
      .find((section) => section.text !== "")
      ?.text.split("\n\n", 1)[0] ?? "";
  return {
    slug: file === "index.md" ? "" : slugOf(file),
    file,
    folder: folderOf(file),
    group,
    title,
    description: description ?? summary(first.replaceAll(/\s+/g, " ").trim()),
    source: body.trim(),
    body: prepared,
    links,
    ids,
    previous: undefined,
    next: undefined,
  };
}

function report(problems: Array<string>): Error {
  return new Error(
    `The docs in ${DOCS} have ${problems.length === 1 ? "a problem" : `${problems.length} problems`}:\n${problems.join("\n")}`,
  );
}

export class DocsContent {
  readonly #root: string;
  readonly #directory: string;
  readonly #ref: string;
  readonly #isStrict: boolean;
  #slugs = new Set<string>();
  navigation: Array<NavGroup> = [];
  descriptions: Record<DocsPath, string> = {};
  sources: Array<string> = [];

  readonly rewrite: Rewrite = (url, { type }) => {
    if (type !== "link" || EXTERNAL.test(url)) return;
    const [slug = "", hash] = url.split("#", 2);
    if (!this.#slugs.has(slug)) return;
    return `/docs/${slug}${hash == null ? "" : `#${hash}`}`;
  };

  constructor(source: DocsSource, directory: string, isStrict: boolean) {
    this.#root = path.join(source.directory, DOCS);
    this.#directory = directory;
    this.#isStrict = isStrict;
    this.#ref = source.ref === "local" ? "main" : source.ref;
  }

  async #read(): Promise<{ home: Page | undefined; pages: Array<Page> }> {
    const files = readTree(this.#root);
    if (files.keys().every((file) => path.posix.basename(file) === "index.md"))
      return { home: undefined, pages: [] };
    const { home, drafts } = outline(files);
    const pages: Array<Page> = [];
    for (const draft of drafts)
      pages.push(
        await pageOf(
          draft.file,
          files.get(draft.file) ?? "",
          draft.title,
          draft.group,
        ),
      );
    return {
      home: await pageOf("index.md", files.get("index.md") ?? "", home, home),
      pages,
    };
  }

  #checkLinks(pages: Array<Page>): void {
    const problems = brokenLinks(pages);
    if (problems.length === 0) return;
    if (this.#isStrict) throw report(problems);
    console.warn(report(problems).message);
  }

  #emit(home: Page | undefined, pages: Array<Page>): void {
    mkdirSync(this.#directory, { recursive: true });
    const kept = new Set<string>();
    if (home != null) {
      const document = path.join(this.#directory, "+page.md");
      kept.add(document);
      this.#write(
        document,
        yaml({ template: "overview" }),
        this.#localizeImages(home, this.#directory, kept),
      );
    }
    for (const page of pages) {
      const document = path.join(this.#directory, page.slug, "+page.md");
      const folder = path.dirname(document);
      mkdirSync(folder, { recursive: true });
      kept.add(document);
      this.#write(
        document,
        yaml({
          title: page.title,
          group: page.group,
          description: page.description,
          path: pathOf(page),
          edit_url: `${REPOSITORY_URL}/edit/${this.#ref}/${DOCS}/${page.file}`,
          previous: page.previous,
          next: page.next,
        }),
        this.#localizeImages(page, folder, kept),
      );
    }
    this.#prune(this.#directory, kept);
  }

  #write(document: string, frontmatter: string, body: string): void {
    const text = `---${frontmatter}\n---\n\n${body}`;
    let existing: string | undefined;
    try {
      existing = readFileSync(document, "utf8");
    } catch {
      existing = undefined;
    }
    if (existing !== text) writeFileSync(document, text);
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
    const body = mapProse(page.body, (prose) =>
      prose.replaceAll(
        /<img\b([^>]*?)\ssrc="([^"]+)"([^>]*)>/g,
        (tag: string, before: string, src: string, after: string) => {
          if (EXTERNAL.test(src)) return tag;
          const target = path.join(this.#root, page.folder, src);
          if (!target.startsWith(this.#root) || !existsSync(target))
            throw report([
              `${DOCS}/${page.file}: ${src} isn't in the ${DOCS} folder`,
            ]);
          const name = path.basename(target);
          const copy = path.join(folder, name);
          copyFileSync(target, copy);
          kept.add(copy);
          const binding = `image_${imports.length}`;
          imports.push(`  import ${binding} from "./${name}";`);
          return `<img${before} src={${binding}} loading="lazy" decoding="async"${after}>`;
        },
      ),
    );
    return imports.length === 0
      ? body
      : `<script>\n${imports.join("\n")}\n</script>\n\n${body}`;
  }

  async write(): Promise<void> {
    const { home, pages } = await this.#read();
    this.#checkLinks(home == null ? pages : [...pages, home]);
    for (const [index, page] of pages.entries()) {
      const previous = pages[index - 1];
      const next = pages[index + 1];
      page.previous =
        previous == null
          ? undefined
          : { path: pathOf(previous), label: previous.title };
      page.next =
        next == null ? undefined : { path: pathOf(next), label: next.title };
    }
    this.#slugs = new Set(pages.map((page) => page.slug));
    const groups = new Map<string, NavGroup>();
    for (const page of pages) {
      const group = groups.get(page.folder) ?? { title: page.group, pages: [] };
      group.pages.push({ path: pathOf(page), label: page.title });
      groups.set(page.folder, group);
    }
    this.navigation = groups.values().toArray();
    this.descriptions = Object.fromEntries(
      pages.map((page) => [pathOf(page), page.description]),
    );
    this.sources = pages.map((page) => `# ${page.title}\n\n${page.source}`);
    this.#emit(home, pages);
  }

  get root(): string {
    return this.#root;
  }
}
