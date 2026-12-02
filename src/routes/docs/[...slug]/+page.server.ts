import { error } from "@sveltejs/kit";
import { getDocs } from "#lib/server/docs.js";
import type { EntryGenerator, PageServerLoad } from "./$types";

export const entries: EntryGenerator = async () => {
  const docs = await getDocs();
  return docs.pages.map((page) => ({ slug: page.path.slice("docs/".length) }));
};

export const load: PageServerLoad = async ({ params }) => {
  const docs = await getDocs();
  const page = docs.pages.find(
    (candidate) => candidate.path === `docs/${params.slug}`,
  );
  if (page == null) error(404, "There's no docs page at this address.");
  return { page };
};
