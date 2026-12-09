import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";

const BUILD = path.resolve(import.meta.dirname, "../build");
const CONCURRENCY = 8;
const ATTEMPTS = 3;
const TIMEOUT = 15_000;
const SKIPPED_HOSTS = new Set(["localhost", "127.0.0.1", "sveltenative.dev"]);
const BROKEN = new Set([404, 410]);
const LINK = /\s(?:href|src)="(https?:\/\/[^"]+)"/g;

type Outcome = { url: string; status: number | string; isBroken: boolean };

async function htmlFiles(directory: string): Promise<Array<string>> {
  const entries = await readdir(directory, {
    withFileTypes: true,
    recursive: true,
  });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
    .map((entry) => path.join(entry.parentPath, entry.name));
}

async function collect(): Promise<Map<string, Set<string>>> {
  const links = new Map<string, Set<string>>();
  const files = await htmlFiles(BUILD);
  for (const file of files) {
    const html = await readFile(file, "utf8");
    const page = `/${path.relative(BUILD, file)}`;
    const matches = html.matchAll(LINK);
    for (const [, raw] of matches) {
      if (raw == null) continue;
      const url = new URL(raw.replaceAll("&amp;", "&"));
      if (SKIPPED_HOSTS.has(url.hostname)) continue;
      url.hash = "";
      const pages = links.get(url.href) ?? new Set<string>();
      pages.add(page);
      links.set(url.href, pages);
    }
  }
  return links;
}

function probeOf(url: string): string {
  const { hostname, pathname } = new URL(url);
  const name = /^\/package\/(.+)$/.exec(pathname)?.[1];
  if (hostname === "www.npmjs.com" && name != null) {
    return `https://registry.npmjs.org/${name.replaceAll("/", "%2F")}`;
  }
  return url;
}

async function request(url: string, method: "HEAD" | "GET"): Promise<number> {
  const response = await fetch(probeOf(url), {
    method,
    signal: AbortSignal.timeout(TIMEOUT),
    headers: { "user-agent": "sveltenative.dev link check" },
  });
  await response.body?.cancel();
  return response.status;
}

async function attempt(url: string): Promise<number> {
  const status = await request(url, "HEAD");
  if (status === 405 || status === 403 || BROKEN.has(status))
    return request(url, "GET");
  return status;
}

function failureOf(error: unknown): {
  message: string;
  isMissingHost: boolean;
} {
  const cause =
    error instanceof Error && error.cause instanceof Error
      ? error.cause
      : error;
  if (!(cause instanceof Error))
    return { message: String(cause), isMissingHost: false };
  return {
    message: cause.message,
    isMissingHost: "code" in cause && cause.code === "ENOTFOUND",
  };
}

async function check(url: string): Promise<Outcome> {
  let status: number | string = "unknown";
  for (let count = 1; count <= ATTEMPTS; count += 1) {
    try {
      status = await attempt(url);
      if (status < 400 || BROKEN.has(status)) {
        return { url, status, isBroken: BROKEN.has(status) };
      }
    } catch (error) {
      const failure = failureOf(error);
      if (failure.isMissingHost)
        return { url, status: failure.message, isBroken: true };
      status = failure.message;
    }
    await sleep(count * 2000);
  }
  return { url, status, isBroken: false };
}

const links = await collect();
const queue = links.keys().toArray();
const outcomes: Array<Outcome> = [];
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    for (let url = queue.shift(); url != null; url = queue.shift()) {
      outcomes.push(await check(url));
    }
  }),
);

const broken = outcomes.filter((outcome) => outcome.isBroken);
const unsure = outcomes.filter(
  (outcome) =>
    !outcome.isBroken &&
    (typeof outcome.status !== "number" || outcome.status >= 400),
);

for (const outcome of unsure) {
  console.warn(`Couldn't confirm ${outcome.url} (${outcome.status}).`);
}
for (const outcome of broken) {
  const pages = (links.get(outcome.url) ?? new Set())
    .values()
    .toArray()
    .join(", ");
  console.error(
    `${outcome.url} is broken (${outcome.status}). It's linked from ${pages}.`,
  );
}
process.stdout.write(
  `Checked ${outcomes.length} external links: ${broken.length} broken, ${unsure.length} unconfirmed.\n`,
);
if (broken.length > 0) process.exitCode = 1;
