<script lang="ts">
  import type { Snippet } from "svelte";

  const {
    children,
    lang,
    code,
    title,
  }: { children: Snippet; lang?: string; code: string; title?: string } =
    $props();

  const LABELS: Record<string, string> = {
    svelte: "Svelte",
    ts: "TypeScript",
    js: "JavaScript",
    swift: "Swift",
    sh: "Terminal",
    css: "CSS",
    json: "JSON",
    xcconfig: "xcconfig",
    metal: "Metal",
  };

  const label = $derived(title ?? LABELS[lang ?? ""] ?? "");

  let isCopied = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy(): Promise<void> {
    await navigator.clipboard.writeText(code);
    isCopied = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      isCopied = false;
    }, 1600);
  }
</script>

<div class="code-block" data-language={lang ?? "text"}>
  <div class="code-bar">
    <span class="code-language">{label}</span>
    <button
      type="button"
      class="code-copy"
      aria-label="Copy code"
      data-copied={isCopied ? "" : undefined}
      onclick={copy}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        class="code-copy-idle"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        ><path
          d="M8 8V5.5A1.5 1.5 0 0 1 9.5 4h9A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H16"
        /><path
          d="M4 9.5A1.5 1.5 0 0 1 5.5 8h9A1.5 1.5 0 0 1 16 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 18.5Z"
        /></svg
      >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        class="code-copy-done"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg
      >
    </button>
  </div>
  {@render children()}
  <span class="sr-only" role="status"
    >{isCopied ? "Copied to clipboard" : ""}</span
  >
</div>
