<script lang="ts">
  import { afterNavigate, goto } from "$app/navigation";
  import { untrack } from "svelte";
  import type { RecentSearch, SearchResult } from "#lib/search.svelte.js";
  import { docsHref } from "#lib/paths.js";
  import {
    loadIndex,
    readRecent,
    remember,
    runSearch,
    searchState,
  } from "#lib/search.svelte.js";

  const id = $props.id();
  let query = $state("");
  let results = $state<Array<SearchResult>>([]);
  let recent = $state<Array<RecentSearch>>([]);
  let active = $state(0);
  let phase = $state<"idle" | "loading" | "ready" | "failed">("idle");
  let request = 0;

  const items = $derived<Array<RecentSearch | SearchResult>>(
    query.trim() === "" ? recent : results,
  );

  function prepare(dialog: HTMLDialogElement): void {
    recent = readRecent();
    dialog.querySelector("input")?.select();
    if (phase !== "idle" && phase !== "failed") return;
    phase = "loading";
    loadIndex().then(
      () => {
        phase = "ready";
      },
      () => {
        phase = "failed";
      },
    );
  }

  function presentation(dialog: HTMLDialogElement): void {
    if (searchState.isOpen && !dialog.open) {
      dialog.showModal();
      untrack(() => {
        prepare(dialog);
      });
    } else if (!searchState.isOpen && dialog.open) {
      dialog.close();
    }
  }

  function search(): void {
    const text = query.trim();
    active = 0;
    if (text === "") {
      results = [];
      return;
    }
    const current = ++request;
    runSearch(text).then(
      (found) => {
        if (current === request) results = found;
      },
      () => {
        if (current === request) phase = "failed";
      },
    );
  }

  afterNavigate(() => {
    searchState.isOpen = false;
  });

  function choose(item: RecentSearch): void {
    recent = remember(item);
  }

  function isEditable(target: EventTarget | null): boolean {
    return (
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT")
    );
  }

  function scrollActive(): void {
    document
      .getElementById(`${id}-option-${active}`)
      ?.scrollIntoView({ block: "nearest" });
  }
</script>

<svelte:window
  onkeydown={(event: KeyboardEvent) => {
    if (
      (event.key === "k" || event.key === "K") &&
      (event.metaKey || event.ctrlKey)
    ) {
      event.preventDefault();
      searchState.isOpen = !searchState.isOpen;
    } else if (
      event.key === "/" &&
      !searchState.isOpen &&
      !isEditable(event.target)
    ) {
      event.preventDefault();
      searchState.isOpen = true;
    }
  }}
/>

<dialog
  {@attach presentation}
  aria-label="Search the docs"
  class="m-auto mbs-[min(12vh,7rem)] flex-col overflow-hidden rounded-xl border border-line bg-bg-1 p-0 text-fg-2 opacity-0 shadow-[0_24px_64px_-12px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.08)] transition-[opacity,scale,display,overlay] transition-discrete duration-150 ease-out inline-[min(40rem,calc(100%-2rem))] max-block-[min(36rem,calc(100dvh-14vh-1rem))] backdrop:bg-[hsl(220_20%_6%/0.45)] backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-150 open:flex open:scale-100 open:opacity-100 open:backdrop:opacity-100 motion-reduce:transition-none starting:open:scale-[0.98] starting:open:opacity-0 starting:open:backdrop:opacity-0 max-sm:mbs-2 max-sm:inline-[calc(100%-1rem)] max-sm:max-block-[calc(100dvh-1rem)]"
  onclose={() => {
    searchState.isOpen = false;
  }}
  onclick={(event) => {
    if (event.target === event.currentTarget) searchState.isOpen = false;
  }}
>
  <div class="flex items-center gap-3 border-be border-line ps-4 pe-2">
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      class="shrink-0 fill-none stroke-fg-3 stroke-[1.8] [stroke-linecap:round] block-5 inline-5"
      ><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.4-4.4" /></svg
    >
    <input
      bind:value={query}
      oninput={search}
      type="search"
      role="combobox"
      aria-label="Search the docs"
      aria-expanded={items.length > 0}
      aria-controls="{id}-results"
      aria-autocomplete="list"
      aria-activedescendant={items.length > 0
        ? `${id}-option-${active}`
        : undefined}
      autocomplete="off"
      spellcheck="false"
      placeholder="Search the docs"
      class="flex-1 bg-transparent font-sans text-lg text-fg-1 outline-none block-14 min-inline-0 placeholder:text-fg-4 [&::-webkit-search-cancel-button]:hidden"
      onkeydown={(event) => {
        if (event.key === "ArrowDown" && items.length > 0) {
          event.preventDefault();
          active = (active + 1) % items.length;
          scrollActive();
        } else if (event.key === "ArrowUp" && items.length > 0) {
          event.preventDefault();
          active = (active - 1 + items.length) % items.length;
          scrollActive();
        } else if (event.key === "Enter") {
          const item = items[active];
          if (item == null) return;
          event.preventDefault();
          choose(item);
          void goto(docsHref(item.href));
        }
      }}
    />
    <button
      type="button"
      class="rounded-md px-2 font-sans text-[13px] text-fg-3 transition-colors block-8 hover:bg-bg-3 hover:text-fg-1"
      onclick={() => {
        searchState.isOpen = false;
      }}>Close</button
    >
  </div>

  <div class="flex-1 overflow-y-auto overscroll-contain p-2 min-block-0">
    {#if query.trim() !== "" && results.length === 0}
      <p class="px-3 py-10 text-center font-sans text-[15px] text-fg-3">
        {#if phase === "failed"}
          Couldn't load the search index. Check your connection and try again.
        {:else if phase === "loading"}
          Loading the search index…
        {:else}
          Nothing in the docs matches “{query.trim()}”.
        {/if}
      </p>
    {:else if items.length === 0}
      <p class="px-3 py-10 text-center font-sans text-[15px] text-fg-3">
        Search elements, attributes, and guides.
      </p>
    {:else}
      {#if query.trim() === ""}
        <h2 class="px-3 pbs-2 pbe-1 font-sans text-[13px] text-fg-4">Recent</h2>
      {/if}
      <div id="{id}-results" role="listbox" aria-label="Results">
        {#each items as item, index (item.href)}
          {const isActive = $derived(index === active)}
          <a
            id="{id}-option-{index}"
            href={docsHref(item.href)}
            role="option"
            aria-selected={isActive}
            class={[
              "block rounded-lg px-3 py-2.5 no-underline",
              { "bg-bg-3": isActive },
            ]}
            onpointermove={() => {
              active = index;
            }}
            onclick={() => {
              choose(item);
            }}
          >
            <span class="block font-sans text-xs/normal text-fg-4">
              {item.breadcrumbs.join(" / ")}
            </span>
            <span
              class={[
                "block font-sans text-base/snug font-medium",
                { "text-accent": isActive, "text-fg-1": !isActive },
              ]}>{item.title}</span
            >
            {#if "excerpt" in item}
              <span
                class="mbs-0.5 line-clamp-2 block font-body text-[15px]/snug text-fg-3"
              >
                {#each item.excerpt as segment, segmentIndex (segmentIndex)}
                  {#if segment.isMatch}
                    <mark
                      class="rounded-xs bg-transparent text-fg-1 underline decoration-accent decoration-2 underline-offset-2"
                      >{segment.text}</mark
                    >
                  {:else}
                    {segment.text}
                  {/if}
                {/each}
              </span>
            {/if}
          </a>
        {/each}
      </div>
    {/if}
  </div>

  <div
    class="flex gap-5 border-bs border-line bg-bg-2 px-4 py-2.5 font-sans text-xs text-fg-4 max-sm:hidden"
  >
    <span
      ><kbd class="font-sans">↑</kbd> <kbd class="font-sans">↓</kbd> to move</span
    >
    <span><kbd class="font-sans">Enter</kbd> to open</span>
    <span><kbd class="font-sans">Esc</kbd> to close</span>
  </div>
</dialog>
