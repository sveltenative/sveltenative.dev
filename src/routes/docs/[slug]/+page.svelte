<script lang="ts">
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();
</script>

<svelte:head>
  <title>{data.title} • Svelte Native Docs</title>
  <link rel="canonical" href="https://sveltenative.dev/docs/{data.slug}" />
</svelte:head>

<data.component
  section={data.section}
  path={data.path}
  previous={data.previous}
  next={data.next}
/>
