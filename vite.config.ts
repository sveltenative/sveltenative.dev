import { anchors } from "@mdsvex/plugin-anchors";
import { callouts } from "@mdsvex/plugin-callouts";
import { diagram } from "@mdsvex/plugin-diagram";
import { toc } from "@mdsvex/plugin-toc";
import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { mdsvex } from "mdsvex";
import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import devtoolsJson from "vite-plugin-devtools-json";
import { DIAGRAM_FONT, DocsContent } from "#lib/build/content.js";
import { nestedHeadingIds } from "#lib/build/headings.js";
import { prepareSource } from "#lib/build/source.js";
import { docsSource } from "#lib/build/vite-plugin.js";
import * as swift from "#lib/markdown/swift.js";
import * as text from "#lib/markdown/text.js";

export default defineConfig(async ({ mode, command }) => {
  const env = loadEnv(mode, import.meta.dirname, "DOCS_");
  const source = prepareSource({
    root: import.meta.dirname,
    local: env.DOCS_SOURCE,
    ref: env.DOCS_REF ?? "main",
    isOfflineAllowed: command === "serve",
  });
  const content = new DocsContent(
    source,
    path.join(import.meta.dirname, "src/routes/docs/(content)"),
    command === "build",
  );
  await content.write();

  return {
    plugins: [
      docsSource(source, content),
      tailwindcss(),
      mdsvex({
        extensions: [".md"],
        heading_ids: true,
        templates: {
          default: "#lib/markdown/doc-page.svelte",
          overview: "#lib/markdown/docs-home.svelte",
        },
        components: "#lib/markdown/components.ts",
        highlight: {
          languages: { swift, text, metal: "cpp", xcconfig: "ini" },
        },
        plugins: [
          nestedHeadingIds(),
          callouts({ css: false }),
          anchors({ attrs: { class: "permalink" } }),
          toc(),
          diagram({
            engine: "pele",
            css: false,
            strict: true,
            pele: DIAGRAM_FONT,
          }),
        ],
        rewrite: content.rewrite,
        text: { code_blocks: false },
      }),
      sveltekit({
        preprocess: [vitePreprocess()],
        adapter: adapter({ fallback: "404.html" }),
        inspector: { toggleKeyCombo: "control-o" },
        paths: { relative: false },
        prerender: { handleHttpError: "fail", handleMissingId: "fail" },
      }),
      devtoolsJson(),
    ],
  };
});
