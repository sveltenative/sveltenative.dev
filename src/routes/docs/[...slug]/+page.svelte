<script lang="ts">
  import { resolve } from "$app/paths";
  import { on } from "svelte/events";
  import OnThisPage from "#lib/components/on-this-page.svelte";
  import { renderDiagrams } from "#lib/diagrams.js";
  import { scheme } from "#lib/scheme.svelte.js";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();
  const doc = $derived(data.page);
  const topId = $derived(doc.titleId ?? "top");
  const pageTitle = $derived(`${doc.title} • Svelte Native Docs`);

  let announcement = $state("");

  function diagrams(node: HTMLElement): void {
    if (doc.hasDiagram) void renderDiagrams(node, scheme.current);
  }

  function copyButtons(node: HTMLElement): () => void {
    return on(node, "click", (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLElement>(".code-copy");
      if (button != null) void copy(button);
    });
  }

  async function copy(button: HTMLElement): Promise<void> {
    const code = button.closest(".code-block")?.querySelector("pre code");
    if (code == null) return;
    await navigator.clipboard.writeText(code.textContent);
    button.dataset.copied = "";
    announcement = "Copied to clipboard";
    setTimeout(() => {
      delete button.dataset.copied;
      announcement = "";
    }, 1600);
  }
</script>

<svelte:head>
  <title>{pageTitle}</title>
  <meta name="description" content={doc.description} />
  <link rel="canonical" href="https://sveltenative.dev/{doc.path}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Svelte Native" />
  <meta property="og:url" content="https://sveltenative.dev/{doc.path}" />
  <meta property="og:title" content={pageTitle} />
  <meta property="og:description" content={doc.description} />
  <meta property="og:image" content="https://sveltenative.dev/og-image.png" />
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<main
  id="main"
  class="px-5 pbs-10 pbe-24 min-inline-0 sm:px-8 md:px-12 md:pbs-14"
>
  <header>
    <p class="font-sans text-[13px] text-fg-4">{doc.group}</p>
    <h1
      id={topId}
      class="mbs-1 scroll-mbs-[calc(var(--spacing-nav)+1.5rem)] font-display text-[2.25rem]/[1.15] text-balance text-fg-1 md:text-[3.25rem]"
    >
      {doc.title}
    </h1>
  </header>

  <OnThisPage toc={doc.toc} title={doc.title} {topId} isAside={false} />

  <div class="prose mbs-8" {@attach copyButtons} {@attach diagrams}>
    {@html doc.html}
  </div>

  <p class="sr-only" role="status">{announcement}</p>

  <footer class="mbs-20 border-bs border-line pbs-6 font-sans">
    <a
      href={doc.editUrl}
      rel="external"
      class="inline-flex items-center gap-2 text-[15px] text-fg-3 no-underline hover:text-fg-1 hover:underline hover:underline-offset-3"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        class="fill-none stroke-current stroke-[1.7] [stroke-linecap:round] [stroke-linejoin:round] block-4 inline-4"
        ><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" /><path
          d="m13.5 6.5 4 4"
        /></svg
      >
      Edit this page on GitHub
    </a>

    <nav
      aria-label="Previous and next pages"
      class="mbs-8 grid gap-4 sm:grid-cols-2"
    >
      {#if doc.previous != null}
        <a
          href={resolve(doc.previous.path)}
          rel="prev"
          class="group block rounded-lg border border-line px-4 py-3 no-underline transition-colors hover:border-fg-4"
        >
          <span class="block text-[13px] text-fg-4">Previous</span>
          <span
            class="block font-body text-(length:--prose-size) text-fg-1 group-hover:text-accent"
            >{doc.previous.label}</span
          >
        </a>
      {:else}
        <span class="max-sm:hidden"></span>
      {/if}
      {#if doc.next != null}
        <a
          href={resolve(doc.next.path)}
          rel="next"
          class="group block rounded-lg border border-line px-4 py-3 text-end no-underline transition-colors hover:border-fg-4"
        >
          <span class="block text-[13px] text-fg-4">Next</span>
          <span
            class="block font-body text-(length:--prose-size) text-fg-1 group-hover:text-accent"
            >{doc.next.label}</span
          >
        </a>
      {/if}
    </nav>
  </footer>
</main>

<OnThisPage toc={doc.toc} title={doc.title} {topId} isAside />
