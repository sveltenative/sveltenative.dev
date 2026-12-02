import type { Plugin } from "vite";
import path from "node:path";
import type { DocsSource } from "#lib/build/source.js";
import { prepareSource } from "#lib/build/source.js";

const ID = "virtual:docs-source";
const RESOLVED_ID = `\0${ID}`;

export function docsSource(options: {
  local: string | undefined;
  ref: string | undefined;
}): Plugin {
  let source: DocsSource | undefined;

  return {
    name: "docs-source",
    configResolved(config) {
      source ??= prepareSource({
        root: config.root,
        local: options.local,
        ref: options.ref ?? "main",
        isOfflineAllowed: config.command === "serve",
      });
    },
    resolveId(id) {
      return id === ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID || source == null) return;
      return `export default ${JSON.stringify(source)};`;
    },
    configureServer(server) {
      if (source == null) return;
      const docs = path.join(source.directory, "docs");
      server.watcher.add(docs);
      server.watcher.on("change", (file) => {
        if (file.startsWith(docs)) server.ws.send({ type: "full-reload" });
      });
    },
  };
}
