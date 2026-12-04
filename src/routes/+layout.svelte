<script lang="ts">
  import "/src/app.css";
  import type { Snippet } from "svelte";
  import SearchDialog from "#lib/components/search-dialog.svelte";
  import SiteHeader from "#lib/components/site-header.svelte";
  import type { LayoutData } from "./$types";

  const { children, data }: { children: Snippet; data: LayoutData } = $props();
</script>

<a
  href="#main"
  class="fixed inset-s-2 inset-bs-2 z-50 translate-y-[-200%] rounded-md bg-fg-1 px-3.5 py-2 font-sans text-[15px] font-medium text-bg-1 no-underline focus-visible:translate-y-0"
  >Skip to main content</a
>

<SiteHeader navigation={data.navigation} />

{@render children()}

{#if data.navigation.length > 0}
  <SearchDialog />
{/if}
