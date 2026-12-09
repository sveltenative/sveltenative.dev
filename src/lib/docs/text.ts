import { create_language, fallback } from "@twinkleplop/core";
import { compile, define_grammar } from "@twinkleplop/core/compile";

export const tokenize = create_language(
  compile(
    define_grammar({ name: "text", states: { main: { rules: [fallback()] } } }),
  ),
);
