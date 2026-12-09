import { anchors } from "@mdsvex/plugin-anchors";
import { callouts } from "@mdsvex/plugin-callouts";
import { link_check } from "@mdsvex/plugin-link-check";
import { toc } from "@mdsvex/plugin-toc";
import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { mdsvex } from "mdsvex";
import { defineConfig, loadEnv } from "vite";
import devtoolsJson from "vite-plugin-devtools-json";
import { alerts, docs, rewrite, slugLinks } from "./docs.ts";
import * as swift from "./src/lib/docs/swift.ts";
import * as text from "./src/lib/docs/text.ts";

export default defineConfig(({ command, mode }) => {
  const isStrict = command === "build";
  const { DOCS_SOURCE } = loadEnv(mode, import.meta.dirname, "DOCS_");
  return {
    plugins: [
      docs(DOCS_SOURCE),
      tailwindcss(),
      mdsvex({
        extensions: [".md"],
        heading_ids: true,
        templates: { default: "#lib/docs/docs-page.svelte" },
        highlight: {
          languages: { swift, text, tree: "text", properties: "ini" },
          twoslash: { svelte: true },
        },
        plugins: [
          slugLinks(isStrict),
          link_check({ strict: isStrict }),
          callouts({ css: false }),
          alerts,
          anchors(),
          toc(),
        ],
        rewrite,
      }),
      sveltekit({
        preprocess: [vitePreprocess()],
        adapter: adapter({ fallback: "404.html" }),
        inspector: { toggleKeyCombo: "control-o" },
      }),
      devtoolsJson(),
    ],
  };
});
