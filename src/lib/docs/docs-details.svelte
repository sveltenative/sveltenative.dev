<script lang="ts">
  import type { Snippet } from "svelte";

  const { summary, children }: { summary: string; children?: Snippet } =
    $props();
</script>

<details class="callout">
  <summary>{summary}</summary>
  <div class="callout-body">{@render children?.()}</div>
</details>
