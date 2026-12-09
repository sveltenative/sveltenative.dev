import type { Bundle, NodeView, Rewrite } from "mdsvex";
import type { Plugin } from "vite";
import { heading_slug } from "mdsvex/compile";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import path from "node:path";
import { slug } from "./src/lib/docs/slug.ts";

const REPOSITORY = "https://github.com/sveltenative/sveltenative.git";
const REF = "dee723c988ee2e556e41cd10f2310a75fb70c7df";
const DOCS = "documentation/docs";
const PAGE = /^\d+-.+\.md$/;
const SLUG_LINK = /^([a-z0-9-]+)(?:#(.*))?$/;
const HEADING = /^#{2,6} (.+)$/;
const FILE_LINK = /^(?![a-z][a-z0-9+.-]*:|[/#])([^?#]+\.md)(#.*)?$/i;
const FILE_COMMENT =
  /^(```[^\n]*)\n(?:\/\/\/ file: (.+)|<!--- file: (.+?) --->)\n/gm;

const ALERT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|LEGACY|DETAILS)\][ \t]*/;
const CALLOUTS = new Set(["note", "tip", "important", "warning", "caution"]);
const BREAKS = new Set(["soft_break", "hard_break"]);

const content = path.join(import.meta.dirname, "src", "docs");
const pages = new Map<string, string>();

function checkout(): string {
  const directory = path.join(import.meta.dirname, ".docs-source", REF);
  if (existsSync(path.join(directory, DOCS))) return path.join(directory, DOCS);
  rmSync(directory, { recursive: true, force: true });
  mkdirSync(directory, { recursive: true });
  const git = (...args: Array<string>): void => {
    execFileSync("git", args, { cwd: directory, stdio: "ignore" });
  };
  git("init", "--quiet");
  git("remote", "add", "origin", REPOSITORY);
  git("sparse-checkout", "set", DOCS);
  git("fetch", "--quiet", "--depth=1", "--filter=blob:none", "origin", REF);
  git("checkout", "--quiet", "FETCH_HEAD");
  return path.join(directory, DOCS);
}

function isDraft(file: string): boolean {
  if (!PAGE.test(path.basename(file))) return false;
  const body = readFileSync(file, "utf8").replace(/^---\n[\s\S]*?\n---\n/, "");
  return body.trim() === "";
}

function headingIds(file: string): Set<string> {
  const ids = new Set<string>();
  let isCode = false;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (line.startsWith("```")) isCode = !isCode;
    const heading = isCode ? null : HEADING.exec(line);
    if (heading == null) continue;
    const text = (heading[1] ?? "")
      .replaceAll(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replaceAll("`", "");
    const id = heading_slug(text);
    let unique = id;
    for (let count = 1; ids.has(unique); count++) unique = `${id}-${count}`;
    ids.add(unique);
  }
  return ids;
}

function index(): void {
  pages.clear();
  const entries = readdirSync(content, {
    recursive: true,
    withFileTypes: true,
  });
  for (const entry of entries) {
    if (!entry.isFile() || !PAGE.test(entry.name)) continue;
    const name = slug(entry.name);
    const file = path.join(entry.parentPath, entry.name);
    const existing = pages.get(name);
    if (existing != null)
      throw new Error(`${existing} and ${file} share the slug ${name}`);
    pages.set(name, file);
  }
}

export function docs(source: string | undefined): Plugin {
  let isSynced = false;
  return {
    name: "sveltenative-docs",
    enforce: "pre",
    buildStart() {
      if (isSynced) return;
      isSynced = true;
      const from = source == null ? checkout() : path.resolve(source, DOCS);
      rmSync(content, { recursive: true, force: true });
      cpSync(from, content, {
        recursive: true,
        filter: (file) => !isDraft(file),
      });
      index();
    },
    configureServer(server) {
      if (source == null) return;
      const local = path.resolve(source, DOCS);
      server.watcher.add(local);
      server.watcher.on("all", (_, file) => {
        if (!file.startsWith(`${local}${path.sep}`)) return;
        const target = path.join(content, path.relative(local, file));
        rmSync(target, { force: true });
        if (existsSync(file) && !isDraft(file)) {
          mkdirSync(path.dirname(target), { recursive: true });
          cpSync(file, target);
        }
        index();
      });
    },
    transform: {
      order: "pre",
      handler(code, id) {
        if (!id.startsWith(content) || !id.endsWith(".md")) return;
        const titled = code.replaceAll(
          FILE_COMMENT,
          (
            _,
            fence: string,
            script: string | undefined,
            markup: string | undefined,
          ) => `\n${fence} title="${script ?? markup ?? ""}"\n`,
        );
        return { code: titled, map: null };
      },
    },
  };
}

export function slugLinks(isStrict: boolean): Bundle {
  return {
    name: "slug-links",
    parse: {
      link: {
        parse(node, ctx) {
          return () => {
            const href: unknown = node.attrs.href;
            const match =
              typeof href === "string" ? SLUG_LINK.exec(href) : null;
            if (match == null || ctx.filename == null) return;
            const [, name = "", hash] = match;
            const file = pages.get(name);
            const problem =
              file == null
                ? "links to no docs page"
                : hash == null || headingIds(file).has(hash)
                  ? null
                  : `links to no heading of ${name}`;
            if (problem != null) {
              const message = `${String(href)} ${problem}`;
              if (isStrict) throw new Error(`${ctx.filename}: ${message}`);
              ctx.warn("unknown_page", message, node);
              return;
            }
            node.attrs.href = `/docs/${name}${hash == null ? "" : `#${hash}`}`;
          };
        },
      },
    },
  };
}

export const rewrite: Rewrite = (url) => {
  const match = FILE_LINK.exec(url);
  if (match == null) return;
  return `/docs/${slug(match[1] ?? "")}${match[2] ?? ""}`;
};

function firstLine(paragraph: NodeView): Array<NodeView> {
  const nodes: Array<NodeView> = [];
  for (let child = paragraph.first_child; child != null; child = child.next) {
    nodes.push(child);
    if (BREAKS.has(child.type)) break;
  }
  return nodes;
}

export const alerts: Bundle = {
  name: "alerts",
  parse: {
    sequential: true,
    block_quote: {
      parse(node) {
        const paragraph = node.first_child;
        if (paragraph?.type !== "paragraph") return;
        const line = firstLine(paragraph);
        const text = line.map((child) => child.text_content).join("");
        const match = ALERT.exec(text);
        if (match == null) return;
        const kind = (match[1] ?? "").toLowerCase();
        const rest = text.slice(match[0].length).trim();
        node.type = "directive_container";
        if (CALLOUTS.has(kind)) {
          node.attrs.name = kind;
          node.attrs.args = {
            kind,
            title: `${kind.charAt(0).toUpperCase()}${kind.slice(1)}`,
          };
        } else {
          node.attrs.name = "details";
          node.attrs.args = {
            summary: kind === "legacy" ? "Legacy mode" : rest,
          };
        }
        if (rest !== "" && CALLOUTS.has(kind)) return;
        for (const child of line) child.remove();
        if (paragraph.first_child == null) paragraph.remove();
      },
    },
    text(run) {
      const paragraph = run.parent;
      const alert = paragraph.parent;
      if (paragraph.prev != null || alert?.type !== "directive_container")
        return;
      const match = ALERT.exec(run.text);
      if (match != null) run.replace(0, match[0].length, "text", "");
    },
  },
};
