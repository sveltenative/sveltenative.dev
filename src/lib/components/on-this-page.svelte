<script lang="ts">
  import { afterNavigate } from "$app/navigation";
  import type { TocEntry } from "#lib/docs.js";

  const {
    toc,
    title,
    topId,
    isAside,
  }: { toc: Array<TocEntry>; title: string; topId: string; isAside: boolean } =
    $props();

  let current = $state("");
  let frame = 0;

  function update(): void {
    frame = 0;
    const threshold = innerHeight / 3;
    let found = "";
    for (const entry of toc) {
      for (const id of [entry.id, ...entry.children.map((child) => child.id)]) {
        const heading = document.getElementById(id);
        if (heading != null && heading.getBoundingClientRect().top < threshold)
          found = id;
      }
    }
    current = found;
  }

  afterNavigate(() => {
    if (isAside) update();
  });

  function isWithin(entry: TocEntry): boolean {
    return (
      entry.id === current ||
      entry.children.some((child) => child.id === current)
    );
  }
</script>

<svelte:window
  onscroll={() => {
    if (isAside && frame === 0) frame = requestAnimationFrame(update);
  }}
/>

{#snippet label(entry: TocEntry)}
  {#each entry.segments as segment, index (index)}
    {#if segment.isCode}
      <code class="font-mono text-[0.85em]">{segment.text}</code>
    {:else}
      {segment.text}
    {/if}
  {/each}
{/snippet}

{#snippet list()}
  <ul class="flex flex-col gap-1.5">
    {#if isAside}
      <li>
        <a
          href="#{topId}"
          class={[
            "no-underline hover:text-fg-1 hover:underline",
            {
              "text-fg-1 underline": current === "",
              "text-fg-3": current !== "",
            },
          ]}>{title}</a
        >
      </li>
    {/if}
    {#each toc as entry (entry.id)}
      {const isActive = $derived(isAside && isWithin(entry))}
      <li>
        <a
          href="#{entry.id}"
          class={[
            "no-underline hover:text-fg-1 hover:underline",
            {
              "text-fg-1 underline": isAside && current === entry.id,
              "text-fg-3": !isAside || current !== entry.id,
            },
          ]}>{@render label(entry)}</a
        >
        {#if entry.children.length > 0 && (!isAside || isActive)}
          <ul class="mbs-1.5 flex flex-col gap-1.5 ps-4">
            {#each entry.children as child (child.id)}
              <li>
                <a
                  href="#{child.id}"
                  class={[
                    "no-underline hover:text-fg-1 hover:underline",
                    {
                      "text-fg-1 underline": isAside && current === child.id,
                      "text-fg-3": !isAside || current !== child.id,
                    },
                  ]}>{@render label(child)}</a
                >
              </li>
            {/each}
          </ul>
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

{#if toc.length > 0}
  {#if isAside}
    <nav
      aria-label="On this page"
      class="sticky inset-bs-nav scrollbar-none self-start overflow-y-auto px-8 pbs-12 pbe-16 font-body text-(length:--prose-size-small) leading-snug block-[calc(100dvh-var(--spacing-nav))] max-xl:hidden"
    >
      <h2 class="mbe-3 font-display text-xl/tight text-fg-1">On this page</h2>
      {@render list()}
    </nav>
  {:else}
    <details
      class="group mbs-8 rounded-lg border border-line font-body text-(length:--prose-size-small) leading-snug xl:hidden"
    >
      <summary
        class="flex cursor-pointer list-none items-center justify-between px-4 font-sans text-[15px] text-fg-2 block-11 [&::-webkit-details-marker]:hidden"
      >
        On this page
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          class="fill-none stroke-fg-4 stroke-[1.8] transition-[rotate] duration-200 [stroke-linecap:round] [stroke-linejoin:round] block-4.5 inline-4.5 group-open:rotate-180 motion-reduce:transition-none"
          ><path d="m6 9 6 6 6-6" /></svg
        >
      </summary>
      <nav aria-label="On this page" class="px-4 pbs-1 pbe-4">
        {@render list()}
      </nav>
    </details>
  {/if}
{/if}
