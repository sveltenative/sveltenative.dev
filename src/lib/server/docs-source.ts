import { DOCS_SOURCE } from "$app/env/private";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";

const REPOSITORY = "https://github.com/sveltenative/sveltenative.git";
const REF = "1b0d3947f76da2d46509265ce90ba928d15f1fd6";
const DOCS = "documentation/docs";

function checkout(directory: string): void {
  if (existsSync(path.join(directory, DOCS))) return;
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
}

const source = path.resolve(DOCS_SOURCE ?? path.join(".docs-source", REF));
if (DOCS_SOURCE == null) checkout(source);

export const root = path.join(source, DOCS);
