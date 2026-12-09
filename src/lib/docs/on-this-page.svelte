<script lang="ts">
  import type { TocHeading } from "@mdsvex/plugin-toc";
  import { afterNavigate } from "$app/navigation";

  const {
    headings,
    isAside,
  }: { headings: Array<TocHeading>; isAside: boolean } = $props();

  let current = $state("");
  let frame = 0;

  function update(): void {
    frame = 0;
    const threshold = innerHeight / 3;
    let found = "";
    for (const heading of headings) {
      const element = document.getElementById(heading.id);
      if (element != null && element.getBoundingClientRect().top < threshold)
        found = heading.id;
    }
    current = found;
  }

  afterNavigate(() => {
    if (isAside) update();
  });
</script>

<svelte:window
  onscroll={() => {
    if (isAside && frame === 0) frame = requestAnimationFrame(update);
  }}
/>

{#snippet list()}
  <ul class="flex flex-col gap-1.5 font-sans text-[15px]">
    {#each headings as heading (heading.id)}
      <li class:ps-4={heading.depth === 3}>
        <a
          href="#{heading.id}"
          aria-current={isAside && current === heading.id ? "true" : undefined}
          class="text-fg-3 no-underline transition-colors hover:text-fg-1 aria-current:text-fg-1"
          >{heading.text}</a
        >
      </li>
    {/each}
  </ul>
{/snippet}

{#if headings.length > 0}
  {#if isAside}
    <aside
      aria-labelledby="on-this-page"
      class="sticky inset-bs-0 shrink-0 self-start overflow-y-auto pe-12 pbs-10 pbe-16 inline-64 max-block-dvh max-xl:hidden"
    >
      <h2
        id="on-this-page"
        class="mbe-3 font-sans text-[13px] font-medium tracking-[0.06em] text-fg-4 uppercase"
      >
        On this page
      </h2>
      {@render list()}
    </aside>
  {:else}
    <details
      data-pagefind-ignore
      class="group mbe-8 rounded-lg border border-bg-3 xl:hidden"
    >
      <summary
        class="flex cursor-pointer list-none items-center justify-between px-4 font-sans text-[15px] text-fg-2 block-11 [&::-webkit-details-marker]:hidden"
      >
        On this page
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          class="fill-none stroke-fg-4 stroke-2 transition-[rotate] [stroke-linecap:round] [stroke-linejoin:round] block-4 inline-4 group-open:rotate-180 motion-reduce:transition-none"
          ><path d="m6 9 6 6 6-6" /></svg
        >
      </summary>
      <nav aria-label="On this page" class="px-4 pbs-1 pbe-4">
        {@render list()}
      </nav>
    </details>
  {/if}
{/if}
