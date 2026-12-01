<script lang="ts">
  import screens from "#lib/assets/screens.webp";
</script>

<figure class="m-0 self-center">
  <a
    href="https://github.com/sveltenative/sveltenative"
    class="block rotate-[0.8deg] drop-shadow-[0_18px_30px_rgb(0_0_0/0.5)] transition-[scale] duration-250 hover:scale-104 motion-reduce:transition-none"
  >
    <img
      src={screens}
      width="1600"
      height="1083"
      loading="lazy"
      decoding="async"
      alt="Three iPhones running the example app: a to-do list with the finished to-dos highlighted, a catalog of interface elements, and a playground with a sheet open over a counter"
      class="aspect-1600/1083 block-auto inline-full"
    />
  </a>
  <figcaption
    class="mbs-3 font-sans text-sm text-balance text-fg-3 sm:text-end"
  >
    The example app, written in Svelte and running on iPhone.
  </figcaption>
</figure>
