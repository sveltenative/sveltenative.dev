<script lang="ts">
  import Factory from "#lib/components/factory.svelte";
  import Newsletter from "#lib/components/newsletter.svelte";
  import Showcase from "#lib/components/showcase.svelte";
  import { docsHref } from "#lib/paths.js";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();

  const TITLE = "Svelte Native • Native development for the rest of us";
  const DESCRIPTION =
    "Svelte Native, a native app platform built on the Svelte compiler, is coming soon, and you can follow its progress on GitHub.";
  const IMAGE = "https://sveltenative.dev/og-image.png";
  const IMAGE_ALT =
    "The Svelte Native logo, two interlocked orange links, beside the words Svelte Native and Native development for the rest of us";

  const FEATURES = [
    "Navigation",
    "Lists",
    "Forms",
    "Tabs",
    "Sheets",
    "Alerts",
    "Search",
    "Gestures",
    "Animations",
    "Haptics",
    "Dark mode",
    "Accessibility",
    "Localization",
    "Notifications",
    "Hot reload",
    "TypeScript",
    "Tailwind CSS",
  ];
</script>

<svelte:head>
  <title>{TITLE}</title>
  <meta name="description" content={DESCRIPTION} />
  <link rel="canonical" href="https://sveltenative.dev/" />
  <meta name="author" content="Firat Ciftci" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Svelte Native" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:url" content="https://sveltenative.dev/" />
  <meta property="og:title" content={TITLE} />
  <meta property="og:description" content={DESCRIPTION} />
  <meta property="og:image" content={IMAGE} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content={IMAGE_ALT} />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={TITLE} />
  <meta name="twitter:description" content={DESCRIPTION} />
  <meta name="twitter:image" content={IMAGE} />
  <meta name="twitter:image:alt" content={IMAGE_ALT} />
</svelte:head>

<main id="main" class="isolate" data-landing>
  <section
    class="relative mbe-4 lg:mbe-12 lg:block-[clamp(560px,calc(18rem+30vw),820px)] max-lg:pbs-14"
  >
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 -inset-bs-16 -z-1 block-[200%] hero-backdrop"
    ></div>
    <div
      class="relative z-1 flex flex-col items-center px-4 text-center text-shadow-[0_1px_1px_rgb(0_0_0/0.22),0_4px_20px_rgb(0_0_0/0.32)] lg:absolute lg:inset-s-[max(3rem,calc((100%-1200px)/2+3rem))] lg:inset-bs-[clamp(56px,calc(8vw-2rem),140px)] lg:items-start lg:px-0 lg:text-start lg:inline-[min(46vw,640px)]"
    >
      <p
        class="mbe-4.5 rounded-md bg-fg-2 px-2 py-0.75 font-sans text-[13px] tracking-[0.02em] text-bg-2 uppercase shadow-[0_1px_2px_rgb(0_0_0/0.25),0_6px_18px_-6px_rgb(0_0_0/0.45)] text-shadow-none"
      >
        Coming soon
      </p>
      <h1
        class="mbe-5 font-display text-[clamp(32px,9vw,56px)] leading-[1.2] font-normal text-balance text-fg-1 max-inline-[11em] lg:mbe-7 lg:text-[clamp(42px,calc(1.2rem+2.6vw),70px)]"
      >
        Native development for the rest of us
      </h1>
      {#if data.navigation.length > 0}
        <div
          class="flex flex-wrap items-center justify-center gap-x-7 gap-y-3 lg:justify-start"
        >
          <a
            href={docsHref("docs")}
            class="group inline-flex items-center gap-2 font-sans text-xl text-orange uppercase no-underline hover:underline hover:underline-offset-4"
            >Read the docs<svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              class="fill-none stroke-current stroke-2 transition-[translate] duration-200 [stroke-linecap:round] [stroke-linejoin:round] block-5 inline-5 group-hover:translate-x-0.75 motion-reduce:transition-none"
              ><path d="M5 12h14M13 6l6 6-6 6" /></svg
            ></a
          >
          <a
            href="https://github.com/sveltenative/sveltenative"
            class="font-sans text-xl text-fg-1 uppercase no-underline hover:underline hover:underline-offset-4"
            >Follow on GitHub</a
          >
        </div>
      {:else}
        <a
          href="https://github.com/sveltenative/sveltenative"
          class="group inline-flex items-center gap-2 font-sans text-xl text-orange uppercase no-underline hover:underline hover:underline-offset-4"
          >Follow on GitHub<svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            class="fill-none stroke-current stroke-2 transition-[translate] duration-200 [stroke-linecap:round] [stroke-linejoin:round] block-5 inline-5 group-hover:translate-x-0.75 motion-reduce:transition-none"
            ><path d="M5 12h14M13 6l6 6-6 6" /></svg
          ></a
        >
      {/if}
      <p
        class="mbs-3.5 font-sans text-[15px] leading-normal text-pretty text-fg-3 max-inline-[20em] lg:max-inline-[30em]"
      >
        <a
          href="#updates"
          class="text-fg-2 underline decoration-fg-4 underline-offset-3 hover:decoration-current"
          >Sign up at the bottom of the page</a
        > to hear when it's ready.
      </p>
    </div>
    <Factory />
  </section>

  <section
    class="mx-auto my-8 grid grid-cols-[minmax(0,1fr)] gap-y-12 px-4 max-inline-300 md:my-16 md:px-12 lg:grid-cols-2 lg:gap-16"
  >
    <p
      class="m-0 flex flex-col items-center gap-3.5 text-center lg:col-span-2 lg:flex-row lg:items-baseline lg:gap-6 lg:text-start"
    >
      <span
        lang="en-fonipa"
        class="font-serif text-[clamp(56px,calc(3rem+2.4vw),76px)] leading-none whitespace-nowrap text-orange text-shadow-[0_2px_18px_rgb(255_62_0/0.22)]"
        >/ˈneɪtɪv/</span
      >
      <span
        class="font-sans text-base whitespace-nowrap text-fg-2 max-sm:text-[15px]"
        ><span
          class="relative inset-be-px me-2.5 rounded-md bg-fg-2 px-[0.5em] py-[0.25em] text-[13px] text-bg-2 uppercase"
          >adjective</span
        > made for the device it runs on</span
      >
    </p>
    <div class="text-xl/normal text-pretty md:text-[22px]">
      <p class="mbe-[0.75em]">
        Svelte Native is a platform for building native apps with Svelte, where
        you write components the way you already do and the Svelte compiler
        turns them into apps built from each platform's own interface, with no
        web view in between.
      </p>
      <p class="mbe-[0.75em]">
        Your app looks and behaves the way people on that device expect and
        respects their accessibility and display settings.
      </p>
      <p>It's still early, and a lot will change before 1.0.</p>
    </div>
    <Showcase />
  </section>

  <section
    class="relative my-20 grid place-items-center gap-6 lg:mbs-36 lg:mbe-24 lg:gap-0"
  >
    <h2
      class="relative z-1 px-4 text-center font-display text-[clamp(36px,calc(1.4rem+2vw),52px)] leading-[1.2] font-normal text-balance text-fg-1 max-inline-[9.5em] text-shadow-[0_2px_16px_rgb(0_0_0/0.35)] lg:col-start-1 lg:row-start-1 lg:bg-[radial-gradient(closest-side,var(--color-bg-1)_72%,transparent)] lg:px-[1.2em]"
    >
      Native apps, written in Svelte
    </h2>
    <div
      aria-hidden="true"
      class="overflow-hidden mask-[linear-gradient(to_right,transparent,#000_10%,#000_90%,transparent)] inline-full motion-reduce:scrollbar-none motion-reduce:overflow-x-auto lg:col-start-1 lg:row-start-1"
    >
      <ul
        class="m-0 flex animate-marquee list-none p-0 inline-max motion-reduce:animate-none"
      >
        {#each [0, 1] as copy (copy)}
          {#each FEATURES as feature (feature)}
            <li
              class="px-4.5 font-sans text-[21px] leading-none font-medium tracking-[-0.01em] whitespace-nowrap text-[hsl(220_5%_42%)] lg:px-7 lg:text-[26px]"
            >
              {feature}
            </li>
          {/each}
        {/each}
      </ul>
    </div>
  </section>
</main>

<footer
  class="px-4 pbs-12 pbe-[calc(3rem+env(safe-area-inset-bottom))] text-center md:px-12 md:pbs-24"
>
  <div id="updates">
    <h2
      class="font-display text-[clamp(36px,calc(1.4rem+2vw),52px)] leading-[1.2] font-normal text-balance text-fg-1 text-shadow-[0_2px_16px_rgb(0_0_0/0.35)]"
    >
      Be there when it ships
    </h2>
    <Newsletter />
  </div>
  <div class="mx-auto mbs-20 text-[17px] text-fg-3 max-inline-190 md:mbs-28">
    <a
      href="https://www.firatciftci.com"
      class="group inline-flex items-center gap-3 font-display text-2xl/tight text-fg-1 no-underline hover:underline hover:decoration-1 hover:underline-offset-5"
      ><span
        aria-hidden="true"
        class="bg-current transition-[background-color,rotate] duration-300 block-9.25 inline-8.5 shahmaran group-hover:-rotate-6 group-hover:bg-orange motion-reduce:transition-none"
      ></span>Made by Firat Ciftci</a
    >
    <p class="mbs-3 text-balance">
      Svelte Native is <a
        href="https://github.com/sveltenative/sveltenative/blob/main/LICENSE"
        class="text-orange underline decoration-orange/40 underline-offset-3 hover:decoration-current"
        >free and open source software</a
      >, released under the MIT license. It's an independent project and isn't
      affiliated with the Svelte team.
    </p>
  </div>
</footer>
