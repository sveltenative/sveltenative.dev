import { json } from "@sveltejs/kit";
import source from "virtual:docs-source";

export const prerender = true;

export function GET() {
  return json({ ref: source.ref, commit: source.commit, docs: source.tree });
}
