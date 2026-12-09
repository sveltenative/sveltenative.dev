<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import DocsSearch from "#lib/components/docs-search.svelte";
  import Lockup from "#lib/components/lockup.svelte";
  import ThemeToggle from "#lib/components/theme-toggle.svelte";

  const isDocs = $derived(page.url.pathname.startsWith("/docs"));
</script>

<header
  class="relative z-5 flex items-center justify-between bg-nav ps-12 pe-10 shadow-[0_1px_0_var(--color-bg-3)] block-16 max-md:ps-4 max-md:pe-2 max-md:block-14"
>
  <a
    href={resolve("/")}
    aria-label="Svelte Native home"
    class="shrink-0 text-fg-1"
  >
    <Lockup class="block-8 inline-auto max-md:block-7" />
  </a>
  <nav class="flex items-center gap-1">
    <DocsSearch />
    <a
      href={resolve("/docs")}
      aria-current={isDocs ? "page" : undefined}
      class="grid place-items-center rounded-md px-3 font-sans text-[15px] tracking-[0.02em] text-fg-3 uppercase no-underline transition-colors block-11 hover:text-fg-1 aria-[current=page]:text-fg-1"
      >Docs</a
    >
    <a
      href="https://bsky.app/profile/sveltenative.dev"
      aria-label="Svelte Native on Bluesky"
      class="grid place-items-center rounded-md text-fg-3 transition-colors block-11 inline-11 hover:text-fg-1 max-sm:hidden"
    >
      <svg
        viewBox="0 0 600 530"
        aria-hidden="true"
        class="block-5.5 inline-5.5"
      >
        <path
          fill="currentColor"
          d="m135.72 44.03c66.496 49.921 138.02 151.14 164.28 205.46 26.262-54.316 97.782-155.54 164.28-205.46 47.98-36.021 125.72-63.892 125.72 24.795 0 17.712-10.155 148.79-16.111 170.07-20.703 73.984-96.144 92.854-163.25 81.433 117.3 19.964 147.14 86.092 82.697 152.22-122.39 125.59-175.91-31.511-189.63-71.766-2.514-7.3797-3.6904-10.832-3.7077-7.8964-0.0174-2.9357-1.1937 0.51669-3.7077 7.8964-13.714 40.255-67.233 197.36-189.63 71.766-64.444-66.128-34.605-132.26 82.697-152.22-67.108 11.421-142.55-7.4491-163.25-81.433-5.9562-21.282-16.111-152.36-16.111-170.07 0-88.687 77.742-60.816 125.72-24.795z"
        />
      </svg>
    </a>
    <a
      href="https://github.com/sveltenative/sveltenative"
      aria-label="Svelte Native on GitHub"
      class="grid place-items-center rounded-md text-fg-3 transition-colors block-11 inline-11 hover:text-fg-1"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" class="block-5.5 inline-5.5">
        <path
          fill="currentColor"
          d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
        />
      </svg>
    </a>
    <ThemeToggle />
  </nav>
</header>
