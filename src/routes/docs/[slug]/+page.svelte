<script lang="ts">
  import { resolve } from "$app/paths";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();

  const headings = $derived(
    data.page.headings.filter(({ depth }) => depth === 2 || depth === 3),
  );
</script>

<svelte:head>
  <title>{data.page.title} • Svelte Native Docs</title>
  <link rel="canonical" href="https://sveltenative.dev/docs/{data.page.slug}" />
</svelte:head>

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
        {data.page.section}
      </p>
      <h1
        class="mbe-8 font-display text-[clamp(36px,calc(1.4rem+2vw),52px)] leading-[1.15] font-normal text-balance text-fg-1"
      >
        {data.page.title}
      </h1>
      <div class="docs-content">
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        {@html data.page.html}
      </div>
    </article>
    <nav
      aria-label="Previous and next pages"
      class="mx-auto mbs-16 grid grid-cols-2 gap-4 border-bs border-bg-3 pbs-6 max-inline-180"
    >
      {#if data.previous != null}
        <a
          href={resolve("/docs/[slug]", { slug: data.previous.slug })}
          rel="prev"
          class="group flex flex-col gap-1 font-sans no-underline"
        >
          <span class="text-[13px] tracking-[0.06em] text-fg-4 uppercase"
            >Previous</span
          >
          <span class="text-lg text-fg-2 group-hover:text-orange"
            >{data.previous.title}</span
          >
        </a>
      {/if}
      {#if data.next != null}
        <a
          href={resolve("/docs/[slug]", { slug: data.next.slug })}
          rel="next"
          class="group col-start-2 flex flex-col gap-1 text-end font-sans no-underline"
        >
          <span class="text-[13px] tracking-[0.06em] text-fg-4 uppercase"
            >Next</span
          >
          <span class="text-lg text-fg-2 group-hover:text-orange"
            >{data.next.title}</span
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
              >{heading.title}</a
            >
          </li>
        {/each}
      </ul>
    </aside>
  {/if}
</div>
