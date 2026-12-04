import type { Bundle } from "mdsvex/compile";

export function slugify(heading: string): string {
  return heading
    .replaceAll(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replaceAll(/[`*<>]/g, "")
    .replaceAll("...", "")
    .replaceAll(/[^\w$().:'-]/g, "-")
    .replaceAll(/-{2,}/g, "-")
    .replace(/^-/, "")
    .replace(/-$/, "");
}

export function nestedHeadingIds(): Bundle {
  return {
    name: "nested-heading-ids",
    parse: {
      name: "nested-heading-ids",
      heading: {
        parse(node, ctx) {
          return () => {
            const depth = node.depth;
            if (depth == null || node.type !== "heading") return;
            const scratch: { trail?: Array<string> } = ctx.scratch;
            const trail = scratch.trail ?? [];
            trail[depth - 1] = slugify(ctx.text(node).trim());
            trail.length = depth;
            scratch.trail = trail;
            const id = trail.filter((part) => part !== "").join("-");
            if (id !== "") node.attrs.id = ctx.id(id);
          };
        },
      },
    },
  };
}

export function linkCollector(links: Array<string>): Bundle {
  return {
    name: "link-collector",
    parse: {
      name: "link-collector",
      link: {
        parse(node) {
          return () => {
            const href: unknown = node.attrs.href;
            if (typeof href === "string") links.push(href);
          };
        },
      },
    },
  };
}
