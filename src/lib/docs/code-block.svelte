<script lang="ts">
  import type { Component, Snippet } from "svelte";
  import { onMount } from "svelte";
  import { pagePath, screenshots } from "./screenshots.ts";

  const {
    children,
    code,
    title,
    src,
    module,
  }: {
    children: Snippet;
    code: string;
    title?: string;
    src?: string;
    module?: { default?: Component };
  } = $props();

  const file = $derived(
    title ?? src?.replace(/#.*$/, "").slice(src.lastIndexOf("/") + 1),
  );
  const Example = $derived(module?.default);
  const page = pagePath();
  const natives = $derived(src == null ? [] : screenshots(page(), src));

  let isMounted = $state(false);
  let isCopied = $state(false);

  onMount(() => {
    isMounted = true;
  });

  async function copy(): Promise<void> {
    await navigator.clipboard.writeText(code);
    isCopied = true;
    setTimeout(() => {
      isCopied = false;
    }, 1500);
  }
</script>

<div class="code-block">
  {#if Example != null && natives.length > 0}
    <div
      role="region"
      aria-label="Running example"
      data-pagefind-ignore
      class="examples"
    >
      <figure>
        <div class="example">
          <Example />
        </div>
        <figcaption>Web</figcaption>
      </figure>
      {#each natives as native (native.name)}
        <figure>
          <div class="example-shot">
            <img
              src={native.url}
              srcset="{native.url} 2x"
              alt="The example on {native.name}"
            />
          </div>
          <figcaption>{native.name}</figcaption>
        </figure>
      {/each}
    </div>
  {:else if Example != null}
    <div
      role="region"
      aria-label="Running example"
      data-pagefind-ignore
      class="example"
    >
      <Example />
    </div>
  {/if}
  <div class="relative">
    {#if file != null}
      <div class="code-file">{file}</div>
    {/if}
    {#if isMounted}
      <button
        type="button"
        aria-label="Copy {file ?? 'code'}"
        data-pagefind-ignore
        class="absolute inset-e-2 inset-bs-1.5 rounded-md px-2 py-1 font-sans text-[13px] text-fg-3 transition-colors hover:bg-bg-3 hover:text-fg-1"
        onclick={copy}
      >
        {isCopied ? "Copied" : "Copy"}
      </button>
      <span role="status" class="sr-only">{isCopied ? "Copied" : ""}</span>
    {/if}
    {@render children()}
  </div>
</div>
