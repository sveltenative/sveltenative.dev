import { error } from "@sveltejs/kit";
import { pages } from "#docs/pages";
import type { EntryGenerator, PageLoad } from "./$types";

export const entries: EntryGenerator = () =>
  pages.map(({ slug }) => ({ slug }));

function link(entry: { slug: string; title: string } | undefined) {
  return entry == null ? null : { slug: entry.slug, title: entry.title };
}

export const load: PageLoad = async ({ params }) => {
  const index = pages.findIndex(({ slug }) => slug === params.slug);
  const page = pages[index];
  if (page == null) error(404);
  return {
    slug: page.slug,
    title: page.title,
    section: page.section,
    path: page.file.slice("/src/docs/".length),
    previous: link(pages[index - 1]),
    next: link(pages[index + 1]),
    component: await page.load(),
  };
};
