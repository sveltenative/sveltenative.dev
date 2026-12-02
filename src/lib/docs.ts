export type DocsPath = `docs/${string}`;

export type TocEntry = {
  id: string;
  segments: Array<{ text: string; isCode: boolean }>;
  children: Array<TocEntry>;
};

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

export type DocPage = {
  path: DocsPath;
  title: string;
  titleId: string | undefined;
  group: string;
  description: string;
  html: string;
  toc: Array<TocEntry>;
  editUrl: string;
  hasDiagram: boolean;
  previous: PageLink | undefined;
  next: PageLink | undefined;
};
