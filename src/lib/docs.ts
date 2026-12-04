export type DocsPath = `docs/${string}`;

export type NavPage = { path: DocsPath; label: string };

export type NavGroup = { title: string; pages: Array<NavPage> };

export type SearchBlock = {
  href: DocsPath;
  breadcrumbs: Array<string>;
  title: string;
  content: string;
  rank: number;
};

export type PageLink = { path: DocsPath; label: string };
