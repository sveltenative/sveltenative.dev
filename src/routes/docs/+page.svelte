<script lang="ts">
  import { resolve } from "$app/paths";
  import { docsHref } from "#lib/paths.js";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();

  const TITLE = "Svelte Native Docs";
  const DESCRIPTION =
    "Guides and reference for Svelte Native, which compiles Svelte apps to native SwiftUI views.";
</script>

<svelte:head>
  <title>{TITLE}</title>
  <meta name="description" content={DESCRIPTION} />
  <link rel="canonical" href="https://sveltenative.dev/docs" />
  <meta property="og:title" content={TITLE} />
  <meta property="og:description" content={DESCRIPTION} />
  <meta property="og:image" content="https://sveltenative.dev/og-image.png" />
</svelte:head>

<main
  id="main"
  class="px-5 pbs-10 pbe-24 min-inline-0 sm:px-8 md:px-12 md:pbs-14 xl:col-span-2 xl:pe-16"
>
  <div class="max-inline-190">
    <h1 class="font-display text-[2.25rem]/[1.15] text-fg-1 md:text-[3.25rem]">
      Docs
    </h1>
    <p
      class="mbs-4 font-body text-(length:--prose-size) leading-relaxed text-pretty text-fg-2"
    >
      {DESCRIPTION}
      <a
        href={resolve("docs/getting-started")}
        class="text-accent underline decoration-1 underline-offset-3"
        >Start with Getting started</a
      >, or go straight to the
      <a
        href={resolve("docs/reference")}
        class="text-accent underline decoration-1 underline-offset-3"
        >element reference</a
      >.
    </p>
  </div>

  <div class="mbs-14 grid gap-x-16 gap-y-14 max-inline-300 lg:grid-cols-2">
    {#each data.navigation as group, index (group.title)}
      {const isReference = $derived(group.title === "Reference")}
      <section aria-labelledby="group-{index}">
        <h2
          id="group-{index}"
          class="border-be border-line pbe-2 font-display text-2xl/tight text-fg-1"
        >
          {group.title}
        </h2>
        {#if isReference}
          {const overview = $derived(group.pages[0])}
          {const sections = $derived(group.pages.slice(1))}
          {#if overview != null}
            <p
              class="mbs-4 font-body text-(length:--prose-size-small) leading-normal text-fg-3"
            >
              {data.descriptions[overview.path]}
            </p>
          {/if}
          <ul
            class="mbs-3 flex flex-wrap gap-x-4 gap-y-1.5 font-body text-(length:--prose-size-small)"
          >
            {#each sections as item (item.path)}
              <li>
                <a
                  href={docsHref(item.path)}
                  class="text-fg-1 no-underline hover:text-accent hover:underline hover:underline-offset-3"
                  >{item.label}</a
                >
              </li>
            {/each}
          </ul>
        {:else}
          <ul class="mbs-2">
            {#each group.pages as item (item.path)}
              <li>
                <a
                  href={docsHref(item.path)}
                  class="group -mx-3 block rounded-md px-3 py-2.5 no-underline transition-colors hover:bg-bg-2"
                >
                  <span
                    class="block font-body text-(length:--prose-size) leading-snug text-fg-1 group-hover:text-accent"
                    >{item.label}</span
                  >
                  <span
                    class="mbs-0.5 block font-body text-(length:--prose-size-small) leading-snug text-pretty text-fg-3"
                    >{data.descriptions[item.path]}</span
                  >
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    {/each}
  </div>
</main>
