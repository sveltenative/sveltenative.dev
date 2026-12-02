<script lang="ts">
  import type { Path } from "$app/types";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import type { NavGroup } from "#lib/docs.js";
  import Lockup from "#lib/components/lockup.svelte";
  import MobileMenu from "#lib/components/mobile-menu.svelte";
  import ThemeToggle from "#lib/components/theme-toggle.svelte";
  import { searchState } from "#lib/search.svelte.js";

  const { navigation }: { navigation: Array<NavGroup> | undefined } = $props();

  const links = [
    { path: "docs", label: "Docs" },
    { path: "docs/reference", label: "Reference" },
  ] as const;

  function isCurrent(target: Path): boolean {
    const current = page.url.pathname;
    const href = resolve(target);
    const isReference = current.startsWith(resolve("docs/reference"));
    if (target === "docs/reference") return isReference;
    return (current === href || current.startsWith(`${href}/`)) && !isReference;
  }
</script>

<header
  class="sticky inset-bs-0 z-30 flex items-center gap-2 bg-nav ps-4 pe-2 shadow-[0_1px_0_var(--color-line)] block-nav md:gap-8 md:ps-8 md:pe-5"
>
  <a
    href={resolve("")}
    aria-label="Svelte Native home"
    class="shrink-0 text-fg-1"
  >
    <Lockup class="block-7.5 inline-auto max-md:block-7" />
  </a>

  <nav aria-label="Primary" class="flex gap-1 max-md:hidden">
    {#each links as link (link.path)}
      {const isActive = $derived(isCurrent(link.path))}
      <a
        href={resolve(link.path)}
        aria-current={isActive ? "page" : undefined}
        class={[
          "rounded-md px-3 py-2 font-sans text-[15px] no-underline transition-colors hover:text-fg-1",
          {
            "text-fg-1 underline decoration-accent decoration-2 underline-offset-[0.6em]":
              isActive,
            "text-fg-3": !isActive,
          },
        ]}>{link.label}</a
      >
    {/each}
  </nav>

  <div class="ms-auto flex items-center gap-1">
    <button
      type="button"
      class="group flex items-center gap-2.5 rounded-lg border border-line bg-bg-2 ps-3 pe-2 font-sans text-[15px] text-fg-4 transition-colors block-9.5 inline-56 hover:border-fg-4 hover:text-fg-3 active:scale-[0.99] lg:inline-64 max-md:hidden"
      aria-keyshortcuts="Meta+K Control+K"
      onclick={() => {
        searchState.isOpen = true;
      }}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        class="fill-none stroke-current stroke-[1.8] [stroke-linecap:round] block-4.5 inline-4.5"
        ><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.4-4.4" /></svg
      >
      Search
      <kbd
        class="ms-auto rounded-sm border border-line bg-bg-1 px-1.5 py-px font-sans text-xs text-fg-4 [:root[data-platform=apple]_&]:hidden"
        >Ctrl K</kbd
      >
      <kbd
        class="ms-auto hidden rounded-sm border border-line bg-bg-1 px-1.5 py-px font-sans text-xs text-fg-4 [:root[data-platform=apple]_&]:inline"
        >⌘K</kbd
      >
    </button>
    <button
      type="button"
      aria-label="Search the docs"
      class="grid place-items-center rounded-md text-fg-3 block-10 inline-10 hover:bg-bg-3 hover:text-fg-1 md:hidden"
      onclick={() => {
        searchState.isOpen = true;
      }}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        class="fill-none stroke-current stroke-[1.8] [stroke-linecap:round] block-5 inline-5"
        ><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.4-4.4" /></svg
      >
    </button>

    <a
      href="https://github.com/sveltenative/sveltenative"
      aria-label="Svelte Native on GitHub"
      class="grid place-items-center rounded-md text-fg-3 transition-colors block-10 inline-10 hover:bg-bg-3 hover:text-fg-1 max-md:hidden"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" class="block-5 inline-5">
        <path
          fill="currentColor"
          d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
        />
      </svg>
    </a>
    <a
      href="https://bsky.app/profile/sveltenative.dev"
      aria-label="Svelte Native on Bluesky"
      class="grid place-items-center rounded-md text-fg-3 transition-colors block-10 inline-10 hover:bg-bg-3 hover:text-fg-1 max-md:hidden"
    >
      <svg
        viewBox="0 0 600 530"
        aria-hidden="true"
        class="block-4.5 inline-4.5"
      >
        <path
          fill="currentColor"
          d="m135.72 44.03c66.496 49.921 138.02 151.14 164.28 205.46 26.262-54.316 97.782-155.54 164.28-205.46 47.98-36.021 125.72-63.892 125.72 24.795 0 17.712-10.155 148.79-16.111 170.07-20.703 73.984-96.144 92.854-163.25 81.433 117.3 19.964 147.14 86.092 82.697 152.22-122.39 125.59-175.91-31.511-189.63-71.766-2.514-7.3797-3.6904-10.832-3.7077-7.8964-0.0174-2.9357-1.1937 0.51669-3.7077 7.8964-13.714 40.255-67.233 197.36-189.63 71.766-64.444-66.128-34.605-132.26 82.697-152.22-67.108 11.421-142.55-7.4491-163.25-81.433-5.9562-21.282-16.111-152.36-16.111-170.07 0-88.687 77.742-60.816 125.72-24.795z"
        />
      </svg>
    </a>
    <ThemeToggle />
    <MobileMenu {links} {navigation} />
  </div>
</header>
