import { defineEnvVars } from "@sveltejs/kit/env";

export const variables = defineEnvVars({
  DOCS_SOURCE: { schema: (value: string | undefined) => value },
});
