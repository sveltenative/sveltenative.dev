import type { KnipConfig } from "knip";

const config: KnipConfig = {
  entry: [
    "src/lib/**/*.{svelte,ts}",
    "src/app.css",
    "cloudflare.config.ts",
    "scripts/*.ts",
  ],
  compilers: {
    css: (text: string) =>
      text
        .matchAll(/(?<=@)import[^;]+/g)
        .toArray()
        .join("\n"),
  },
  treatConfigHintsAsErrors: true,
};

export default config;
