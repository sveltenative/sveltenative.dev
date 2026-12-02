<script lang="ts">
  import type { PluginData } from "mdsvex/compile";
  import type { Snippet } from "svelte";
  import { toc_tree } from "@mdsvex/plugin-toc";
  import type { DocsPath, PageLink } from "#lib/docs.js";
  import OnThisPage from "#lib/components/on-this-page.svelte";
  import { setPageTitle } from "#lib/markdown/context.js";
  import { docsHref } from "#lib/paths.js";

  const {
    title,
    title_id: titleId,
    group,
    description,
    path,
    edit_url: editUrl,
    previous,
    next,
    plugin_data: pluginData,
    children,
  }: {
    title: string;
    title_id: string;
    group: string;
    description: string;
    path: DocsPath;
    edit_url: string;
    previous?: PageLink;
    next?: PageLink;
    plugin_data?: PluginData;
    children: Snippet;
  } = $props();

  const pageTitle = $derived(`${title} • Svelte Native Docs`);
  const toc = $derived(toc_tree(pluginData?.toc?.headings ?? []));

  setPageTitle(() => title);
</script>

<svelte:head>
  <title>{pageTitle}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href="https://sveltenative.dev/{path}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Svelte Native" />
  <meta property="og:url" content="https://sveltenative.dev/{path}" />
  <meta property="og:title" content={pageTitle} />
  <meta property="og:description" content={description} />
  <meta property="og:image" content="https://sveltenative.dev/og-image.png" />
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<main
  id="main"
  class="px-5 pbs-10 pbe-24 min-inline-0 sm:px-8 md:px-12 md:pbs-14"
>
  <header>
    <p class="font-sans text-[13px] text-fg-4">{group}</p>
    <h1
      id={titleId}
      class="mbs-1 scroll-mbs-[calc(var(--spacing-nav)+1.5rem)] font-display text-[2.25rem]/[1.15] text-balance text-fg-1 md:text-[3.25rem]"
    >
      {title}
    </h1>
  </header>

  <OnThisPage {toc} {title} topId={titleId} isAside={false} />

  <div class="prose mbs-8">
    {@render children()}
  </div>

  <footer class="mbs-20 border-bs border-line pbs-6 font-sans">
    <a
      href={editUrl}
      rel="external"
      class="inline-flex items-center gap-2 text-[15px] text-fg-3 no-underline hover:text-fg-1 hover:underline hover:underline-offset-3"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        class="fill-none stroke-current stroke-[1.7] [stroke-linecap:round] [stroke-linejoin:round] block-4 inline-4"
        ><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" /><path
          d="m13.5 6.5 4 4"
        /></svg
      >
      Edit this page on GitHub
    </a>

    <nav
      aria-label="Previous and next pages"
      class="mbs-8 grid gap-4 sm:grid-cols-2"
    >
      {#if previous != null}
        <a
          href={docsHref(previous.path)}
          rel="prev"
          class="group block rounded-lg border border-line px-4 py-3 no-underline transition-colors hover:border-fg-4"
        >
          <span class="block text-[13px] text-fg-4">Previous</span>
          <span
            class="block font-body text-(length:--prose-size) text-fg-1 group-hover:text-accent"
            >{previous.label}</span
          >
        </a>
      {:else}
        <span class="max-sm:hidden"></span>
      {/if}
      {#if next != null}
        <a
          href={docsHref(next.path)}
          rel="next"
          class="group block rounded-lg border border-line px-4 py-3 text-end no-underline transition-colors hover:border-fg-4"
        >
          <span class="block text-[13px] text-fg-4">Next</span>
          <span
            class="block font-body text-(length:--prose-size) text-fg-1 group-hover:text-accent"
            >{next.label}</span
          >
        </a>
      {/if}
    </nav>
  </footer>
</main>

<OnThisPage {toc} {title} topId={titleId} isAside />
