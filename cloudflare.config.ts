import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "sveltenative-dev",
    compatibilityDate: "2026-11-20",
    domains: ["sveltenative.dev"],
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page",
    },
  },
});
