import type { Plugin } from "vite";
import path from "node:path";
import type { DocsContent } from "#lib/build/content.js";
import type { DocsSource } from "#lib/build/source.js";

const ID = "virtual:docs-source";
const RESOLVED_ID = `\0${ID}`;

export function docsSource(source: DocsSource, content: DocsContent): Plugin {
  return {
    name: "docs-source",
    resolveId(id) {
      return id === ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return;
      return `export default ${JSON.stringify({
        ref: source.ref,
        commit: source.commit,
        tree: source.tree,
        navigation: content.navigation,
        descriptions: content.descriptions,
        sources: content.sources,
      })};`;
    },
    configureServer(server) {
      const docs = path.join(source.directory, "docs");
      server.watcher.add(docs);
      const regenerate = async (): Promise<void> => {
        try {
          await content.write();
        } catch (error) {
          server.config.logger.error(String(error));
          return;
        }
        const module = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (module != null) server.moduleGraph.invalidateModule(module);
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.on("all", (_event, file) => {
        if (file.startsWith(docs)) void regenerate();
      });
    },
  };
}
