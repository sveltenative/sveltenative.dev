<script lang="ts">
  const ENDPOINT =
    "https://buttondown.com/api/emails/embed-subscribe/firatciftci";

  const id = $props.id();
  let phase = $state<"idle" | "sending" | "done" | "failed">("idle");
</script>

<form
  action={ENDPOINT}
  method="post"
  target="_blank"
  class="mx-auto mbs-4 max-inline-140"
  onsubmit={async (event) => {
    event.preventDefault();
    if (phase === "sending") return;
    phase = "sending";
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        body: new FormData(event.currentTarget),
      });
      phase = response.ok ? "done" : "failed";
    } catch {
      phase = "failed";
    }
  }}
>
  <label
    for="{id}-email"
    class="block text-xl/normal text-balance md:text-[22px]"
  >
    Leave your email, and you'll get a note when Svelte Native is ready to try.
  </label>
  <input type="hidden" name="embed" value="1" />
  <input type="hidden" name="tag" value="sveltenative" />
  {#if phase !== "done"}
    <div class="mbs-6 flex gap-2.5 max-sm:flex-col">
      <input
        id="{id}-email"
        type="email"
        name="email"
        required
        autocomplete="email"
        spellcheck="false"
        placeholder="you@example.com"
        aria-describedby="{id}-status"
        class="appearance-none rounded-md border border-[hsl(220_8%_26%)] bg-bg-2 px-4 font-sans text-[17px] text-fg-1 transition-colors block-12 min-inline-0 placeholder:text-fg-4 hover:border-[hsl(220_8%_34%)] focus-visible:border-orange focus-visible:outline-none sm:flex-1"
      />
      <button
        type="submit"
        disabled={phase === "sending"}
        aria-busy={phase === "sending"}
        class="rounded-md bg-orange px-5.5 font-sans text-base font-medium tracking-[0.04em] text-white uppercase transition-[background-color,scale] duration-150 block-12 hover:bg-[#ff5a24] active:scale-97 disabled:cursor-default disabled:opacity-70"
        >{phase === "sending" ? "Signing up…" : "Sign up"}</button
      >
    </div>
  {/if}
  <p id="{id}-status" role="status" class="mbs-3 min-block-6">
    {#if phase === "done"}
      <span class="text-[22px] text-fg-1"
        >Thanks. Check your inbox for a link to confirm your address.</span
      >
    {:else if phase === "failed"}
      <span class="font-sans text-[15px] text-fg-3"
        >That didn't go through. Try again in a minute.</span
      >
    {/if}
  </p>
</form>
