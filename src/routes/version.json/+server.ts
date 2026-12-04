import { json } from "@sveltejs/kit";
import docs from "virtual:docs-source";

export const prerender = true;

export function GET() {
  return json({ ref: docs.ref, commit: docs.commit, docs: docs.tree });
}
