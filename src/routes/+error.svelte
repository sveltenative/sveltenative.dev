<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import { docsHref } from "#lib/paths.js";
  import { searchState } from "#lib/search.svelte.js";

  const hasDocs = $derived(
    Array.isArray(page.data.navigation) && page.data.navigation.length > 0,
  );
</script>

<svelte:head>
  <title>{page.status} • Svelte Native</title>
</svelte:head>

<main
  id="main"
  class="grid place-content-center justify-items-center gap-4 px-4 text-center min-block-[calc(100dvh-var(--spacing-nav))]"
>
  <h1 class="font-display text-8xl leading-none text-fg-1">{page.status}</h1>
  <p class="text-[22px] text-balance">
    {page.status === 404
      ? "There's nothing at this address."
      : "Something went wrong on our end."}
  </p>
  <p
    class="mbs-2 flex flex-wrap justify-center gap-x-6 gap-y-2 font-sans text-lg"
  >
    {#if hasDocs}
      <a
        href={docsHref("docs")}
        class="text-accent no-underline hover:underline hover:underline-offset-4"
        >Browse the docs</a
      >
      <button
        type="button"
        class="text-accent hover:underline hover:underline-offset-4"
        onclick={() => {
          searchState.isOpen = true;
        }}>Search the docs</button
      >
    {/if}
    <a
      href={resolve("")}
      class="text-fg-2 no-underline hover:underline hover:underline-offset-4"
      >Go to the home page</a
    >
  </p>
</main>
