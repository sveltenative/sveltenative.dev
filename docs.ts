import type { Bundle, Rewrite } from "mdsvex";
import type { Plugin } from "vite";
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
const REF = "cb238a927c3c498d447170a12e452c65f9391510";
const DOCS = "documentation/docs";
const PAGE = /^\d+-.+\.md$/;
const SLUG_LINK = /^([a-z0-9-]+)(#.*)?$/;
const FILE_LINK = /^(?![a-z][a-z0-9+.-]*:|[/#])([^?#]+\.md)(#.*)?$/i;
const FILE_COMMENT =
  /^(```[^\n]*)\n(?:\/\/\/ file: (.+)|<!--- file: (.+?) --->)\n/gm;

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
            const file = pages.get(match[1] ?? "");
            if (file == null) {
              const message = `${String(href)} links to no docs page`;
              if (isStrict) throw new Error(`${ctx.filename}: ${message}`);
              ctx.warn("unknown_page", message, node);
              return;
            }
            node.attrs.href = `${path.relative(path.dirname(ctx.filename), file)}${match[2] ?? ""}`;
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
