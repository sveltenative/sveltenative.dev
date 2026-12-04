<script lang="ts">
  import { scheme } from "#lib/scheme.svelte.js";
</script>

<button
  type="button"
  aria-label={scheme.current === "dark"
    ? "Switch to light theme"
    : "Switch to dark theme"}
  class="grid place-items-center rounded-md text-fg-3 transition-[color,background-color] block-10 inline-10 hover:bg-bg-3 hover:text-fg-1 active:scale-95 [:root:has([data-landing])_&]:hidden"
  onclick={() => {
    scheme.toggle();
  }}
>
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    class="fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round] block-5 inline-5"
  >
    {#if scheme.current === "dark"}
      <circle cx="12" cy="12" r="4" />
      <path
        d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"
      />
    {:else}
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    {/if}
  </svg>
</button>
