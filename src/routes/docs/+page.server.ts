import { redirect } from "@sveltejs/kit";
import { slugs } from "#server/docs";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = () => {
  redirect(308, `/docs/${slugs[0] ?? ""}`);
};
