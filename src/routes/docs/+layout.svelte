<script lang="ts">
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import { sections } from "#docs/pages";
  import DocsNav from "#lib/components/docs-nav.svelte";

  const { children }: { children: Snippet } = $props();
</script>

<div class="mx-auto flex max-inline-360">
  <nav
    aria-label="Documentation sections"
    class="sticky inset-bs-0 shrink-0 overflow-y-auto ps-12 pe-6 pbs-10 pbe-16 block-dvh inline-72 max-lg:hidden"
  >
    <DocsNav {sections} current={page.params.slug} />
  </nav>
  <div class="flex-1 min-inline-0">
    {@render children()}
  </div>
</div>
