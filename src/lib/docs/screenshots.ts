import { createContext } from "svelte";

const PLATFORMS = [
  { name: "iOS", suffix: "ios" },
  { name: "Android", suffix: "android" },
];

const files = import.meta.glob<string>(
  "/src/docs/**/examples/*.{ios,android}.webp",
  { eager: true, import: "default", query: "?url" },
);

export const [pagePath, setPagePath] = createContext<() => string>();

export function screenshots(
  page: string,
  src: string,
): Array<{ name: string; url: string }> {
  const { pathname } = new URL(src, `file:///src/docs/${page}`);
  const stem = pathname.replace(/\.svelte$/, "");
  const found: Array<{ name: string; url: string }> = [];
  for (const { name, suffix } of PLATFORMS) {
    const url = files[`${stem}.${suffix}.webp`];
    if (url != null) found.push({ name, url });
  }
  return found;
}
