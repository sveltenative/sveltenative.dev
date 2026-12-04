import type { ResolvedPathname } from "$app/types";
import { resolve } from "$app/paths";
import type { DocsPath } from "#lib/docs.js";

export function docsHref(path: "docs" | DocsPath): ResolvedPathname {
  return `${resolve("/")}${path}` as ResolvedPathname;
}
