import { redirect } from "@sveltejs/kit";
import { pages } from "#docs/pages";
import type { PageLoad } from "./$types";

export const load: PageLoad = () => {
  redirect(308, `/docs/${pages[0]?.slug ?? ""}`);
};
