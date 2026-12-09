<script lang="ts">
  import "/src/app.css";
  import type { Snippet } from "svelte";
  import DocsSearch from "#lib/components/docs-search.svelte";
  import MobileNav from "#lib/components/mobile-nav.svelte";
  import SiteHeader from "#lib/components/site-header.svelte";

  const { children }: { children: Snippet } = $props();

  let isMenuOpen = $state(false);
</script>

<div class="contents" inert={isMenuOpen}>
  <a
    href="#main"
    class="fixed inset-s-2 inset-bs-2 z-50 translate-y-[-200%] rounded-md bg-fg-1 px-3.5 py-2 font-sans text-[15px] font-medium text-bg-1 no-underline focus-visible:translate-y-0"
    >Skip to main content</a
  >

  <SiteHeader />

  {@render children()}
</div>

<MobileNav bind:isOpen={isMenuOpen} />

<DocsSearch />
