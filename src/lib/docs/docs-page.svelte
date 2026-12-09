<script module lang="ts">
  export { default as pre } from "./code-block.svelte";
  export * as directives from "./directives.ts";
</script>

<script lang="ts">
  import type { PluginData } from "mdsvex";
  import type { Snippet } from "svelte";
  import { resolve } from "$app/paths";
  import { setPagePath } from "./screenshots.ts";

  const {
    title,
    section,
    path,
    previous,
    next,
    plugin_data,
    children,
  }: {
    title: string;
    section: string;
    path: string;
    previous: { slug: string; title: string } | null;
    next: { slug: string; title: string } | null;
    plugin_data?: PluginData;
    children: Snippet;
  } = $props();

  const headings = $derived(plugin_data?.toc?.headings ?? []);

  setPagePath(() => path);
</script>

<div class="flex">
  <main
    id="main"
    class="flex-1 px-12 pbs-10 pbe-24 min-inline-0 max-md:px-4 max-md:pbs-6"
  >
    <article data-pagefind-body class="mx-auto max-inline-180">
      <p
        data-pagefind-ignore
        class="mbe-2 font-sans text-[13px] font-medium tracking-[0.06em] text-fg-4 uppercase"
      >
        {section}
      </p>
      <h1
        class="mbe-8 font-display text-[clamp(36px,calc(1.4rem+2vw),52px)] leading-[1.15] font-normal text-balance text-fg-1"
      >
        {title}
      </h1>
      <div class="docs-content">
        {@render children()}
      </div>
    </article>
    <div class="mx-auto mbs-16 max-inline-180">
      <a
        href="https://github.com/sveltenative/sveltenative/edit/main/documentation/docs/{path}"
        class="inline-flex items-center gap-2 font-sans text-[15px] text-fg-3 no-underline transition-colors hover:text-fg-1"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          class="fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] block-4 inline-4"
        >
          <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />
        </svg>
        Edit this page on GitHub
      </a>
    </div>
    <nav
      aria-label="Previous and next pages"
      class="mx-auto mbs-6 grid grid-cols-2 gap-4 border-bs border-bg-3 pbs-6 max-inline-180"
    >
      {#if previous != null}
        <a
          href={resolve("/docs/[slug]", { slug: previous.slug })}
          rel="prev"
          class="group flex flex-col gap-1 font-sans no-underline"
        >
          <span class="text-[13px] tracking-[0.06em] text-fg-4 uppercase"
            >Previous</span
          >
          <span class="text-lg text-fg-2 group-hover:text-orange"
            >{previous.title}</span
          >
        </a>
      {/if}
      {#if next != null}
        <a
          href={resolve("/docs/[slug]", { slug: next.slug })}
          rel="next"
          class="group col-start-2 flex flex-col gap-1 text-end font-sans no-underline"
        >
          <span class="text-[13px] tracking-[0.06em] text-fg-4 uppercase"
            >Next</span
          >
          <span class="text-lg text-fg-2 group-hover:text-orange"
            >{next.title}</span
          >
        </a>
      {/if}
    </nav>
  </main>
  {#if headings.length > 0}
    <aside
      aria-labelledby="on-this-page"
      class="sticky inset-bs-0 shrink-0 self-start overflow-y-auto pe-12 pbs-10 pbe-16 inline-64 max-block-dvh max-xl:hidden"
    >
      <h2
        id="on-this-page"
        class="mbe-3 font-sans text-[13px] font-medium tracking-[0.06em] text-fg-4 uppercase"
      >
        On this page
      </h2>
      <ul class="flex flex-col gap-1.5 font-sans text-[15px]">
        {#each headings as heading (heading.id)}
          <li class:ps-4={heading.depth === 3}>
            <a
              href="#{heading.id}"
              class="text-fg-3 no-underline transition-colors hover:text-fg-1"
              >{heading.text}</a
            >
          </li>
        {/each}
      </ul>
    </aside>
  {/if}
</div>
