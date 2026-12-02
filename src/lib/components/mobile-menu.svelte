<script lang="ts">
  import type { Path } from "$app/types";
  import { afterNavigate } from "$app/navigation";
  import { resolve } from "$app/paths";
  import type { NavGroup } from "#lib/docs.js";
  import DocsNav from "#lib/components/docs-nav.svelte";

  const {
    links,
    navigation,
  }: {
    links: ReadonlyArray<{ path: Path; label: string }>;
    navigation: Array<NavGroup> | undefined;
  } = $props();

  let dialog = $state<HTMLDialogElement>();

  afterNavigate(() => {
    dialog?.close();
  });
</script>

<button
  type="button"
  aria-label="Open menu"
  aria-haspopup="dialog"
  class="grid place-items-center rounded-md text-fg-3 block-10 inline-10 hover:bg-bg-3 hover:text-fg-1 md:hidden"
  onclick={() => {
    dialog?.showModal();
    dialog
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "center" });
  }}
>
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    class="fill-none stroke-current stroke-[1.8] [stroke-linecap:round] block-5 inline-5"
    ><path d="M4 7h16M4 12h16M4 17h16" /></svg
  >
</button>

<dialog
  bind:this={dialog}
  aria-label="Menu"
  class="m-0 ms-auto translate-x-6 flex-col bg-bg-1 p-0 text-fg-2 opacity-0 shadow-[-12px_0_40px_rgb(0_0_0/0.2)] transition-[opacity,translate,display,overlay] transition-discrete duration-200 ease-out block-dvh inline-[min(22rem,100%)] backdrop:bg-[hsl(220_20%_6%/0.4)] backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-200 open:flex open:translate-x-0 open:opacity-100 open:backdrop:opacity-100 motion-reduce:transition-none starting:open:translate-x-6 starting:open:opacity-0 starting:open:backdrop:opacity-0"
  onclick={(event) => {
    if (event.target === dialog) dialog.close();
  }}
>
  <div
    class="flex shrink-0 items-center justify-between border-be border-line ps-5 pe-2 block-nav"
  >
    <nav aria-label="Primary" class="flex gap-4 font-sans text-base">
      {#each links as link (link.path)}
        <a
          href={resolve(link.path)}
          class="text-fg-1 no-underline hover:underline">{link.label}</a
        >
      {/each}
      <a
        href="https://github.com/sveltenative/sveltenative"
        class="text-fg-1 no-underline hover:underline">GitHub</a
      >
    </nav>
    <button
      type="button"
      aria-label="Close menu"
      class="grid place-items-center rounded-md text-fg-3 block-10 inline-10 hover:bg-bg-3 hover:text-fg-1"
      onclick={() => {
        dialog?.close();
      }}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        class="fill-none stroke-current stroke-[1.8] [stroke-linecap:round] block-5 inline-5"
        ><path d="m6 6 12 12M18 6 6 18" /></svg
      >
    </button>
  </div>
  {#if navigation != null}
    <div class="flex-1 overflow-y-auto overscroll-contain px-5 py-6">
      <DocsNav
        {navigation}
        onnavigate={() => {
          dialog?.close();
        }}
      />
    </div>
  {/if}
</dialog>
