import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";
import devtoolsJson from "vite-plugin-devtools-json";
import { docsSource } from "#lib/build/vite-plugin.js";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, "DOCS_");

  return {
    plugins: [
      docsSource({ local: env.DOCS_SOURCE, ref: env.DOCS_REF }),
      tailwindcss(),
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
