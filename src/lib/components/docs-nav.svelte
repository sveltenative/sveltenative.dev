<script lang="ts">
  import { page } from "$app/state";
  import type { NavGroup } from "#lib/docs.js";
  import { docsHref } from "#lib/paths.js";

  const {
    navigation,
    onnavigate,
  }: { navigation: Array<NavGroup>; onnavigate?: () => void } = $props();
</script>

<nav aria-label="Docs">
  <ul class="flex flex-col gap-8">
    {#each navigation as group, index (index)}
      <li>
        <h2 class="mbe-1.5 font-display text-xl/tight text-fg-1">
          {group.title}
        </h2>
        <ul>
          {#each group.pages as item (item.path)}
            {const href = $derived(docsHref(item.path))}
            {const isCurrent = $derived(page.url.pathname === href)}
            <li>
              <a
                {href}
                aria-current={isCurrent ? "page" : undefined}
                class={[
                  "block py-0.75 font-body text-(length:--prose-size-small) leading-snug text-pretty no-underline transition-colors hover:text-fg-1 hover:underline hover:underline-offset-3",
                  {
                    "text-accent underline decoration-1 underline-offset-3":
                      isCurrent,
                    "text-fg-2": !isCurrent,
                  },
                ]}
                onclick={onnavigate}>{item.label}</a
              >
            </li>
          {/each}
        </ul>
      </li>
    {/each}
  </ul>
</nav>
