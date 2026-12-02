import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

export const REPOSITORY = "sveltenative/sveltenative";

export const REPOSITORY_URL = `https://github.com/${REPOSITORY}`;

const SPARSE_PATHS = ["docs", ".github/assets"];

export type DocsSource = {
  directory: string;
  commit: string;
  tree: string;
  ref: string;
  files: Array<string>;
};

function git(directory: string, args: Array<string>): string {
  return execFileSync("git", ["-C", directory, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
  }).trim();
}

function fetchCheckout(directory: string, ref: string): void {
  if (!existsSync(path.join(directory, ".git"))) {
    execFileSync(
      "git",
      [
        "clone",
        "--quiet",
        "--depth=1",
        "--filter=blob:none",
        "--sparse",
        `--branch=${ref}`,
        `${REPOSITORY_URL}.git`,
        directory,
      ],
      { stdio: ["ignore", "ignore", "pipe"] },
    );
    git(directory, ["sparse-checkout", "set", ...SPARSE_PATHS]);
    return;
  }
  git(directory, ["sparse-checkout", "set", ...SPARSE_PATHS]);
  git(directory, [
    "fetch",
    "--quiet",
    "--depth=1",
    "--filter=blob:none",
    "origin",
    ref,
  ]);
  git(directory, ["checkout", "--quiet", "--detach", "FETCH_HEAD"]);
}

export function prepareSource(options: {
  root: string;
  local: string | undefined;
  ref: string;
  isOfflineAllowed: boolean;
}): DocsSource {
  if (options.local != null && options.local !== "") {
    const directory = path.resolve(options.root, options.local);
    if (!existsSync(path.join(directory, "docs"))) {
      throw new Error(
        `DOCS_SOURCE points at ${directory}, which has no docs folder.`,
      );
    }
    return {
      directory,
      commit: git(directory, ["rev-parse", "HEAD"]),
      tree: git(directory, ["rev-parse", "HEAD:docs"]),
      ref: "local",
      files: git(directory, ["ls-files"]).split("\n"),
    };
  }

  const directory = path.join(options.root, ".docs-source");
  try {
    fetchCheckout(directory, options.ref);
  } catch (error) {
    if (
      !options.isOfflineAllowed ||
      !existsSync(path.join(directory, "docs"))
    ) {
      throw new Error(
        `Couldn't fetch the docs from ${REPOSITORY} at ${options.ref}.`,
        { cause: error },
      );
    }
    console.warn(
      `Couldn't update the docs, so the site uses the copy in ${directory}.`,
    );
  }
  return {
    directory,
    commit: git(directory, ["rev-parse", "HEAD"]),
    tree: git(directory, ["rev-parse", "HEAD:docs"]),
    ref: options.ref,
    files: git(directory, ["ls-tree", "-r", "--name-only", "HEAD"]).split("\n"),
  };
}
