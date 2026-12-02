<script lang="ts">
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import DocsNav from "#lib/components/docs-nav.svelte";
  import type { LayoutData } from "./$types";

  const { children, data }: { children: Snippet; data: LayoutData } = $props();

  function revealCurrent(sidebar: HTMLElement): void {
    if (page.url.pathname === "") return;
    requestAnimationFrame(() => {
      const link = sidebar.querySelector('[aria-current="page"]');
      if (link == null) return;
      const offset =
        link.getBoundingClientRect().top - sidebar.getBoundingClientRect().top;
      if (offset < 0 || offset > sidebar.clientHeight - 48) {
        sidebar.scrollTop += offset - sidebar.clientHeight / 3;
      }
    });
  }
</script>

<div
  class="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[16.5rem_minmax(0,1fr)] xl:grid-cols-[minmax(16.5rem,1fr)_minmax(0,53.5rem)_minmax(15rem,1fr)]"
>
  <aside
    {@attach revealCurrent}
    class="sticky inset-bs-nav scrollbar-thin self-start overflow-y-auto overscroll-contain bg-bg-0 shadow-[inset_-1px_0_0_var(--color-line)] block-[calc(100dvh-var(--spacing-nav))] max-md:hidden"
  >
    <div class="ms-auto px-8 pbs-12 pbe-16 xl:inline-66">
      <DocsNav navigation={data.navigation} />
    </div>
  </aside>
  {@render children()}
</div>
