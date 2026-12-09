<script lang="ts">
  import { resolve } from "$app/paths";

  type Pagefind = {
    debouncedSearch: (
      term: string,
    ) => Promise<{
      results: Array<{
        id: string;
        data: () => Promise<{
          url: string;
          plain_excerpt: string;
          meta: { title?: string };
        }>;
      }>;
    } | null>;
  };

  const PAGEFIND = "/pagefind/pagefind.js";

  let dialog = $state<HTMLDialogElement>();
  let term = $state("");
  let results = $state<
    Array<{ id: string; slug: string; title: string; excerpt: string }>
  >([]);
  let status = $state<"idle" | "empty" | "unavailable">("idle");
  let pagefind: Promise<Pagefind> | undefined;

  function decode(text: string): string {
    return text
      .replaceAll("&lt;", "<")
      .replaceAll("&gt;", ">")
      .replaceAll("&quot;", '"')
      .replaceAll("&#39;", "'")
      .replaceAll("&amp;", "&");
  }

  async function search(value: string): Promise<void> {
    if (value.trim() === "") {
      results = [];
      status = "idle";
      return;
    }
    try {
      pagefind ??= import(/* @vite-ignore */ PAGEFIND) as Promise<Pagefind>;
      const found = await (await pagefind).debouncedSearch(value);
      if (found == null) return;
      const loaded = await Promise.all(
        found.results.slice(0, 8).map(async (result) => {
          const data = await result.data();
          return {
            id: result.id,
            slug: data.url
              .replace(/^\/docs\//, "")
              .replace(/(?:\.html|\/)$/, ""),
            title: data.meta.title ?? "",
            excerpt: decode(data.plain_excerpt),
          };
        }),
      );
      if (value !== term) return;
      results = loaded;
      status = loaded.length === 0 ? "empty" : "idle";
    } catch {
      pagefind = undefined;
      status = "unavailable";
    }
  }
</script>

<svelte:window
  onkeydown={(event: KeyboardEvent) => {
    if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      dialog?.showModal();
    }
  }}
/>

<button
  type="button"
  aria-label="Search the docs"
  aria-keyshortcuts="Meta+K Control+K"
  class="me-2 flex items-center gap-2.5 rounded-lg border border-bg-3 bg-bg-2 ps-3 pe-2 font-sans text-[15px] text-fg-4 transition-colors block-10 inline-52 hover:border-fg-4 hover:text-fg-3 max-md:hidden"
  onclick={() => dialog?.showModal()}
>
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    class="fill-none stroke-current stroke-2 [stroke-linecap:round] block-4.5 inline-4.5"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
  Search
  <kbd
    class="ms-auto rounded-sm border border-bg-3 bg-bg-1 px-1.5 py-px font-sans text-xs text-fg-4 [:root[data-platform=apple]_&]:hidden"
    >Ctrl K</kbd
  >
  <kbd
    class="ms-auto hidden rounded-sm border border-bg-3 bg-bg-1 px-1.5 py-px font-sans text-xs text-fg-4 [:root[data-platform=apple]_&]:inline"
    >⌘K</kbd
  >
</button>

<button
  type="button"
  aria-label="Search the docs"
  class="grid place-items-center rounded-md text-fg-3 transition-colors block-11 inline-11 hover:text-fg-1 md:hidden"
  onclick={() => dialog?.showModal()}
>
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    class="fill-none stroke-current stroke-2 [stroke-linecap:round] block-5.5 inline-5.5"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
</button>

<dialog
  bind:this={dialog}
  aria-label="Search the docs"
  class="m-auto mbs-[10vh] rounded-xl bg-bg-2 p-0 text-fg-2 shadow-[0_24px_64px_rgb(0_0_0/0.3)] inline-[min(40rem,calc(100%-2rem))] backdrop:bg-black/60"
  onclick={(event) => {
    if (event.target === dialog) dialog.close();
  }}
>
  <div class="flex items-center gap-2 border-be border-bg-3 ps-4 pe-2">
    <input
      type="search"
      bind:value={term}
      oninput={async (event) => search(event.currentTarget.value)}
      placeholder="Search the docs"
      aria-label="Search the docs"
      class="flex-1 bg-transparent py-4 font-sans text-lg text-fg-1 outline-none min-inline-0 placeholder:text-fg-4 [&::-webkit-search-cancel-button]:appearance-none"
    />
    <button
      type="button"
      aria-label="Close search"
      class="grid place-items-center rounded-md text-fg-3 transition-colors block-10 inline-10 hover:text-fg-1"
      onclick={() => dialog?.close()}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        class="fill-none stroke-current stroke-2 [stroke-linecap:round] block-5 inline-5"
      >
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  </div>
  {#if status === "unavailable"}
    <p class="p-4 font-sans text-fg-3">
      Search is available on the built site only.
    </p>
  {:else if status === "empty"}
    <p class="p-4 font-sans text-fg-3">No results for this search.</p>
  {:else if results.length > 0}
    <ul class="overflow-y-auto p-2 max-block-[60vh]">
      {#each results as result (result.id)}
        <li>
          <a
            href={resolve("/docs/[slug]", { slug: result.slug })}
            class="block rounded-lg p-3 no-underline hover:bg-bg-3 focus-visible:bg-bg-3"
            onclick={() => dialog?.close()}
          >
            <span class="block font-sans font-medium text-fg-1"
              >{result.title}</span
            >
            <span class="mbs-1 line-clamp-2 block text-[15px] text-fg-3"
              >{result.excerpt}</span
            >
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</dialog>
