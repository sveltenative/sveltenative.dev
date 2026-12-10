<script lang="ts">
  import { afterNavigate } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import { tick } from "svelte";
  import { sections } from "#docs/pages";
  import Lockup from "#lib/components/lockup.svelte";
  import ThemeToggle from "#lib/components/theme-toggle.svelte";
  import { search } from "#lib/search.svelte.js";

  let { isOpen = $bindable(false) }: { isOpen?: boolean } = $props();

  let isDocsPane = $state(false);
  let isBarVisible = $state(true);
  let mainHeight = $state(0);
  let docsHeight = $state(0);
  let toggle = $state<HTMLButtonElement>();
  let docsToggle = $state<HTMLButtonElement>();
  let mainPane = $state<HTMLElement>();
  let docsPane = $state<HTMLElement>();
  let docsList = $state<HTMLElement>();
  let lastScroll = 0;
  let isHashScroll = false;

  const isDocs = $derived(page.url.pathname.startsWith("/docs"));
  const height = $derived(isDocsPane ? docsHeight : mainHeight);

  function centerCurrent(): void {
    if (docsList == null) return;
    const link = docsList.querySelector<HTMLElement>('[aria-current="page"]');
    docsList.scrollTop =
      link == null
        ? 0
        : link.offsetTop - docsList.clientHeight / 2 + link.offsetHeight / 2;
  }

  function focusPane(): void {
    const pane = isDocsPane ? docsPane : mainPane;
    const target =
      pane?.querySelector<HTMLElement>('[aria-current="page"]') ??
      pane?.querySelector<HTMLElement>("a, button");
    target?.focus({ preventScroll: true });
  }

  async function open(): Promise<void> {
    isDocsPane = isDocs;
    await tick();
    mainPane?.getBoundingClientRect();
    isOpen = true;
    await tick();
    centerCurrent();
    focusPane();
  }

  async function showDocs(): Promise<void> {
    isDocsPane = true;
    await tick();
    centerCurrent();
    focusPane();
  }

  async function showMain(): Promise<void> {
    isDocsPane = false;
    await tick();
    docsToggle?.focus({ preventScroll: true });
  }

  function close(): void {
    isOpen = false;
  }

  afterNavigate(() => {
    isOpen = false;
    isBarVisible = true;
  });

  $effect(() => {
    document.documentElement.style.overflow = isOpen ? "hidden" : "";
  });
</script>

<svelte:window
  onscroll={() => {
    const scroll = scrollY;
    if (!isHashScroll && scroll !== lastScroll)
      isBarVisible = scroll < 50 || scroll < lastScroll;
    lastScroll = scroll;
    isHashScroll = false;
  }}
  onhashchange={() => {
    isHashScroll = true;
  }}
  onkeydown={(event: KeyboardEvent) => {
    if (!isOpen || event.key !== "Escape") return;
    isOpen = false;
    toggle?.focus();
  }}
/>

<div class="lg:hidden">
  <div
    aria-hidden="true"
    class="block-[calc(3.5rem+env(safe-area-inset-bottom))]"
  ></div>

  <div
    aria-hidden="true"
    class={[
      "fixed inset-0 z-20 bg-bg-1/70 transition-opacity duration-200 motion-reduce:transition-none",
      { "pointer-events-none opacity-0": !isOpen },
    ]}
    onclick={close}
  ></div>

  <div
    role="dialog"
    aria-modal="true"
    aria-label="Menu"
    inert={!isOpen}
    class={[
      "fixed inset-x-0 inset-be-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 origin-bottom overflow-hidden rounded-t-2xl bg-bg-2 shadow-[0_-16px_48px_rgb(0_0_0/0.2),0_-1px_0_var(--color-bg-3)] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity motion-reduce:duration-150",
      {
        "transition-[height,translate,scale,opacity]": isOpen,
        "pointer-events-none translate-y-full scale-90 opacity-0 transition-[translate,scale,opacity] motion-reduce:translate-none motion-reduce:scale-100":
          !isOpen,
      },
    ]}
    tabindex="-1"
    style:block-size={height === 0 ? undefined : `${height}px`}
  >
    <div
      class={[
        "absolute inset-s-0 inset-be-0 flex items-end inline-[200%]",
        { "-translate-x-1/2": isDocsPane },
        {
          "transition-[translate] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none":
            isOpen,
        },
      ]}
    >
      <div
        bind:this={mainPane}
        bind:offsetHeight={mainHeight}
        inert={isDocsPane}
        class="shrink-0 overflow-y-auto overscroll-contain px-5 py-3 font-sans text-lg text-fg-1 inline-1/2 max-block-[70dvh]"
      >
        <ul>
          <li>
            <a
              onclick={close}
              href={resolve("/")}
              aria-current={page.url.pathname === "/" ? "page" : undefined}
              class="flex items-center no-underline block-11 hover:underline aria-[current=page]:text-accent"
              >Home</a
            >
          </li>
          <li class="flex items-center gap-3">
            <a
              onclick={close}
              href={resolve("/docs")}
              aria-current={isDocs ? "page" : undefined}
              class="flex flex-1 items-center no-underline block-11 hover:underline aria-[current=page]:text-accent"
              >Docs</a
            >
            <button
              bind:this={docsToggle}
              type="button"
              aria-label="Show the docs pages"
              class="grid place-items-center rounded-lg border border-bg-3 bg-bg-1 text-fg-3 transition-colors block-9 inline-9 hover:text-fg-1 active:scale-95"
              onclick={showDocs}
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                class="fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] block-4.5 inline-4.5"
                ><path d="m9 6 6 6-6 6" /></svg
              >
            </button>
          </li>
        </ul>
        <hr class="my-2 border-fg-4/25" />
        <ul>
          <li>
            <a
              onclick={close}
              href="https://bsky.app/profile/sveltenative.dev"
              class="flex items-center no-underline block-11 hover:underline"
              >Bluesky</a
            >
          </li>
          <li>
            <a
              onclick={close}
              href="https://github.com/sveltenative/sveltenative"
              class="flex items-center no-underline block-11 hover:underline"
              >GitHub</a
            >
          </li>
        </ul>
      </div>

      <div
        bind:this={docsPane}
        bind:offsetHeight={docsHeight}
        inert={!isDocsPane}
        class="flex shrink-0 flex-col inline-1/2 max-block-[70dvh]"
      >
        <nav
          bind:this={docsList}
          aria-label="Docs pages"
          class="relative overflow-y-auto overscroll-contain px-5 pbe-3 min-block-0"
        >
          {#each sections as section (section.title)}
            <section>
              <h2
                class="sticky inset-bs-0 z-1 bg-bg-2 pbs-4 pbe-2 font-sans text-[13px] font-medium tracking-[0.06em] text-fg-4 uppercase"
              >
                {section.title}
              </h2>
              <ul class="flex flex-col border-s border-bg-3">
                {#each section.pages as entry (entry.slug)}
                  <li>
                    <a
                      onclick={close}
                      href={resolve("/docs/[slug]", { slug: entry.slug })}
                      aria-current={entry.slug === page.params.slug
                        ? "page"
                        : undefined}
                      class="-ms-px flex items-center border-s border-transparent ps-4 font-sans text-base text-fg-2 no-underline transition-colors block-9 hover:text-fg-1 aria-[current=page]:border-accent aria-[current=page]:text-accent"
                      >{entry.title}</a
                    >
                  </li>
                {/each}
              </ul>
            </section>
          {/each}
        </nav>
        <button
          type="button"
          class="group flex shrink-0 items-center gap-3 border-bs border-bg-3 px-5 font-sans text-base text-fg-3 transition-colors block-13 hover:text-fg-1"
          onclick={showMain}
        >
          <span
            class="grid place-items-center rounded-lg border border-bg-3 bg-bg-1 block-9 inline-9 group-active:scale-95"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              class="fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] block-4.5 inline-4.5"
              ><path d="M19 12H5m6-6-6 6 6 6" /></svg
            >
          </span>
          Back to main menu
        </button>
      </div>
    </div>
  </div>

  <nav
    aria-label="Primary"
    class={[
      "fixed inset-x-0 inset-be-0 z-40 flex items-center gap-3 bg-nav ps-4 pe-2 pbe-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_var(--color-bg-3)] transition-[translate] duration-200 ease-out block-[calc(3.5rem+env(safe-area-inset-bottom))] focus-within:translate-y-0 motion-reduce:transition-none",
      { "translate-y-full": !isBarVisible && !isOpen },
    ]}
  >
    <a
      href={resolve("/")}
      aria-label="Svelte Native home"
      class="flex shrink-0 items-center text-fg-1"
    >
      <Lockup class="block-7 inline-auto" />
    </a>
    {#if isDocs}
      <span
        class="truncate border-s border-bg-3 ps-3 font-sans text-[15px] text-fg-2"
        >Docs</span
      >
    {/if}
    <div class="ms-auto flex shrink-0 items-center">
      <button
        type="button"
        aria-label="Search the docs"
        class="grid place-items-center rounded-md text-fg-3 transition-colors block-11 inline-11 hover:text-fg-1"
        onclick={() => {
          isOpen = false;
          search.isOpen = true;
        }}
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
      <ThemeToggle />
      <button
        bind:this={toggle}
        type="button"
        aria-label="Menu"
        aria-expanded={isOpen}
        class="grid place-items-center rounded-md text-fg-3 transition-colors block-11 inline-11 hover:text-fg-1 aria-expanded:text-fg-1"
        onclick={async () => {
          if (isOpen) isOpen = false;
          else await open();
        }}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          class="fill-none stroke-current stroke-2 [stroke-linecap:round] block-5.5 inline-5.5"
        >
          <path
            d="M4 7h16"
            class={[
              "origin-center transition-[translate,rotate] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] transform-fill motion-reduce:transition-none",
              { "translate-y-[5px] rotate-45": isOpen },
            ]}
          />
          <path
            d="M4 12h16"
            class={[
              "transition-opacity duration-150 motion-reduce:transition-none",
              { "opacity-0": isOpen },
            ]}
          />
          <path
            d="M4 17h16"
            class={[
              "origin-center transition-[translate,rotate] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] transform-fill motion-reduce:transition-none",
              { "-translate-y-[5px] -rotate-45": isOpen },
            ]}
          />
        </svg>
      </button>
    </div>
  </nav>
</div>
