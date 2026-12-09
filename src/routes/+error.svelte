<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
</script>

<svelte:head>
  <title>{page.status} • Svelte Native</title>
</svelte:head>

<main
  id="main"
  class="grid place-content-center justify-items-center gap-4 px-4 text-center min-block-[calc(100dvh-4rem)]"
>
  <h1 class="font-display text-8xl leading-none text-fg-1">{page.status}</h1>
  <p class="text-[22px] text-balance">
    {page.status === 404
      ? "There's nothing at this address."
      : "Something went wrong on our end."}
  </p>
  <p
    class="mbs-2 flex flex-wrap justify-center gap-x-6 gap-y-2 font-sans text-xl uppercase"
  >
    <a
      href={resolve("/docs")}
      class="text-accent no-underline hover:underline hover:underline-offset-4"
      >Browse the docs</a
    >
    <a
      href={resolve("/")}
      class="text-fg-2 no-underline hover:underline hover:underline-offset-4"
      >Go to the home page</a
    >
  </p>
</main>
