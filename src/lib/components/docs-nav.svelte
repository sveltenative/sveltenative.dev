<script lang="ts">
  import { resolve } from "$app/paths";

  const {
    sections,
    current,
  }: {
    sections: Array<{
      title: string;
      pages: Array<{ slug: string; title: string }>;
    }>;
    current: string | undefined;
  } = $props();
</script>

<ul class="flex flex-col gap-7">
  {#each sections as section (section.title)}
    <li>
      <h2
        class="mbe-2 font-sans text-[13px] font-medium tracking-[0.06em] text-fg-4 uppercase"
      >
        {section.title}
      </h2>
      <ul class="flex flex-col border-s border-bg-3">
        {#each section.pages as entry (entry.slug)}
          <li>
            <a
              href={resolve("/docs/[slug]", { slug: entry.slug })}
              aria-current={entry.slug === current ? "page" : undefined}
              class="-ms-px block border-s border-transparent py-1 ps-4 font-sans text-[15px] text-fg-3 no-underline transition-colors hover:text-fg-1 aria-[current=page]:border-orange aria-[current=page]:text-fg-1"
              >{entry.title}</a
            >
          </li>
        {/each}
      </ul>
    </li>
  {/each}
</ul>
