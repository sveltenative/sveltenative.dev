<script lang="ts">
  import type { Snippet } from "svelte";
  import { getPageTitle } from "#lib/markdown/context.js";

  const { children }: { children: Snippet } = $props();

  const pageTitle = getPageTitle();
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="table-wrap" tabindex="0" role="region" aria-label={pageTitle()}>
  <table>{@render children()}</table>
</div>
