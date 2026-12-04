declare module "virtual:docs-source" {
  import type { DocsPath, NavGroup } from "#lib/docs.js";

  const docs: {
    ref: string;
    commit: string;
    tree: string | null;
    navigation: Array<NavGroup>;
    descriptions: Record<DocsPath, string>;
    sources: Array<string>;
  };
  export default docs;
}
