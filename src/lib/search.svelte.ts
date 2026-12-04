import type MiniSearch from "minisearch";
import type { DocsPath, SearchBlock } from "#lib/docs.js";

export type Segment = { text: string; isMatch: boolean };

export type SearchResult = {
  href: DocsPath;
  title: string;
  breadcrumbs: Array<string>;
  excerpt: Array<Segment>;
};

export type RecentSearch = Pick<SearchResult, "href" | "title" | "breadcrumbs">;

const RECENT_KEY = "sveltenative:recent-searches";

const cache: { index?: Promise<MiniSearch<SearchBlock>> } = {};

function isHref(value: unknown): value is DocsPath {
  return typeof value === "string" && value.startsWith("docs/");
}

async function createIndex(): Promise<MiniSearch<SearchBlock>> {
  const [{ default: MiniSearchClass }, response] = await Promise.all([
    import("minisearch"),
    fetch("/search.json"),
  ]);
  const blocks = (await response.json()) as Array<SearchBlock>;
  const search = new MiniSearchClass<SearchBlock>({
    idField: "href",
    fields: ["title", "breadcrumbs", "content"],
    storeFields: ["href", "title", "breadcrumbs", "content", "rank"],
    stringifyField: (value: unknown) =>
      Array.isArray(value) ? value.join(" ") : String(value),
    searchOptions: {
      boost: { title: 4, breadcrumbs: 1.5, content: 1 },
      prefix: true,
      fuzzy: 0.15,
      combineWith: "AND",
      boostDocument: (_, __, stored) =>
        typeof stored?.rank === "number" ? stored.rank : 1,
    },
  });
  search.addAll(blocks);
  return search;
}

export async function loadIndex(): Promise<MiniSearch<SearchBlock>> {
  cache.index ??= createIndex();
  try {
    return await cache.index;
  } catch (error) {
    cache.index = undefined;
    throw error;
  }
}

function excerpt(content: string, terms: Array<string>): Array<Segment> {
  const lower = content.toLowerCase();
  let start = -1;
  for (const term of terms) {
    const position = lower.indexOf(term.toLowerCase());
    if (position !== -1 && (start === -1 || position < start)) start = position;
  }
  const from = Math.max(0, start - 60);
  let text = content.slice(from, from + 180);
  if (from > 0) text = `…${text.slice(text.indexOf(" ") + 1)}`;
  if (from + 180 < content.length)
    text = `${text.slice(0, text.lastIndexOf(" "))}…`;
  if (terms.length === 0) return [{ text, isMatch: false }];

  const escaped = terms
    .toSorted((a, b) => b.length - a.length)
    .map((term) => term.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`));
  const pattern = new RegExp(`(${escaped.join("|")})`, "gi");
  const segments: Array<Segment> = [];
  for (const [i, part] of text.split(pattern).entries()) {
    if (part !== "") segments.push({ text: part, isMatch: i % 2 === 1 });
  }
  return segments;
}

export async function runSearch(query: string): Promise<Array<SearchResult>> {
  const search = await loadIndex();
  let hits = search.search(query);
  if (hits.length === 0) hits = search.search(query, { combineWith: "OR" });
  const results: Array<SearchResult> = [];
  for (const hit of hits.slice(0, 40)) {
    const stored: Record<string, unknown> = hit;
    const { href, title, breadcrumbs, content } = stored;
    if (
      typeof title !== "string" ||
      typeof content !== "string" ||
      !isHref(href) ||
      !Array.isArray(breadcrumbs)
    ) {
      continue;
    }
    results.push({
      href,
      title,
      breadcrumbs: (breadcrumbs as Array<unknown>).map(String),
      excerpt: excerpt(content, hit.terms),
    });
  }
  return results;
}

function toRecent(item: unknown): RecentSearch | undefined {
  if (typeof item !== "object" || item == null) return undefined;
  if (!("href" in item && "title" in item && "breadcrumbs" in item))
    return undefined;
  const { href, title, breadcrumbs } = item;
  if (
    typeof title !== "string" ||
    !isHref(href) ||
    !Array.isArray(breadcrumbs)
  ) {
    return undefined;
  }
  return {
    href,
    title,
    breadcrumbs: (breadcrumbs as Array<unknown>).map(String),
  };
}

export function readRecent(): Array<RecentSearch> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    if (!Array.isArray(value)) return [];
    const recent: Array<RecentSearch> = [];
    for (const item of value as Array<unknown>) {
      const entry = toRecent(item);
      if (entry != null) recent.push(entry);
    }
    return recent;
  } catch {
    return [];
  }
}

export function remember(result: RecentSearch): Array<RecentSearch> {
  const recent = [
    { href: result.href, title: result.title, breadcrumbs: result.breadcrumbs },
    ...readRecent().filter((item) => item.href !== result.href),
  ].slice(0, 6);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  } catch {
    return recent;
  }
  return recent;
}

class SearchState {
  isOpen = $state(false);
}

export const searchState = new SearchState();
