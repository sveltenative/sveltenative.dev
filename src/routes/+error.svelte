<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
</script>

<svelte:head>
  <title>{page.status} • Svelte Native</title>
</svelte:head>

<main
  class="grid place-content-center justify-items-center gap-4 px-4 text-center min-block-dvh"
>
  <h1 class="font-display text-8xl leading-none text-fg-1">{page.status}</h1>
  <p class="text-[22px]">
    {page.status === 404
      ? "There's nothing at this address."
      : "Something went wrong on our end."}
  </p>
  <a
    href={resolve("/")}
    class="font-sans text-xl text-orange uppercase no-underline hover:underline"
    >Go to the home page</a
  >
</main>
