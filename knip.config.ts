import type { KnipConfig } from "knip";

const config: KnipConfig = {
  entry: [
    "src/lib/**/*.{svelte,ts}",
    "src/app.css",
    "src/env.ts",
    "cloudflare.config.ts",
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
