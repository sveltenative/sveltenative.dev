import { error } from "@sveltejs/kit";
import { page, slugs } from "#server/docs";
import type { EntryGenerator, PageServerLoad } from "./$types";

export const entries: EntryGenerator = () => slugs.map((slug) => ({ slug }));

function link(entry: { slug: string; title: string } | undefined) {
  return entry == null ? null : { slug: entry.slug, title: entry.title };
}

export const load: PageServerLoad = ({ params }) => {
  const found = page(params.slug);
  if (found == null) error(404);
  return {
    page: found.page,
    previous: link(found.previous),
    next: link(found.next),
  };
};
