import type { ResolvedPathname } from "$app/types";
import { resolve } from "$app/paths";
import type { DocsPath } from "#lib/docs.js";

export function docsHref(path: DocsPath): ResolvedPathname {
  return `${resolve("/docs")}${path.slice("docs".length)}` as ResolvedPathname;
}
