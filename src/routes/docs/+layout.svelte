<script lang="ts">
  import type { Snippet } from "svelte";
  import { afterNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import DocsNav from "#lib/components/docs-nav.svelte";
  import DocsSearch from "#lib/components/docs-search.svelte";
  import SiteHeader from "#lib/components/site-header.svelte";
  import type { LayoutData } from "./$types";

  const { data, children }: { data: LayoutData; children: Snippet } = $props();

  let isContentsOpen = $state(false);

  afterNavigate(() => {
    isContentsOpen = false;
  });
</script>

<a
  href="#main"
  class="fixed inset-s-2 inset-bs-2 z-10 translate-y-[-200%] rounded-md bg-fg-1 px-3.5 py-2 font-sans text-[15px] font-medium text-bg-1 no-underline focus-visible:translate-y-0"
  >Skip to main content</a
>

<SiteHeader>
  <DocsSearch />
</SiteHeader>

<div class="mx-auto flex max-inline-360">
  <nav
    aria-label="Documentation sections"
    class="sticky inset-bs-0 shrink-0 overflow-y-auto ps-12 pe-6 pbs-10 pbe-16 block-dvh inline-72 max-lg:hidden"
  >
    <DocsNav sections={data.sections} current={page.params.slug} />
  </nav>
  <div class="flex-1 min-inline-0">
    <details
      bind:open={isContentsOpen}
      class="group border-be border-bg-3 px-4 lg:hidden"
    >
      <summary
        class="flex cursor-pointer items-center gap-2 py-3 font-sans text-[15px] text-fg-2 marker:content-none"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          class="fill-none stroke-current stroke-2 transition-[rotate] [stroke-linecap:round] block-4 inline-4 group-open:rotate-90 motion-reduce:transition-none"
        >
          <path d="m9 6 6 6-6 6" />
        </svg>
        Contents
      </summary>
      <nav aria-label="Documentation sections" class="pbs-2 pbe-6">
        <DocsNav sections={data.sections} current={page.params.slug} />
      </nav>
    </details>
    {@render children()}
  </div>
</div>
