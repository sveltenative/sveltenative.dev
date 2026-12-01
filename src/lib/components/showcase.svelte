<script lang="ts">
  import screens from "#lib/assets/screens.webp";

  const SOURCE = `<script lang="ts">
  const todos = $state([
    { title: "Render Svelte with SwiftUI", done: true },
  ]);
  let draft = $state("");

  function add() {
    todos.push({ title: draft, done: false });
    draft = "";
  }
</${"script"}>

<navstack>
  <screen title="To-dos">
    <list>
      <hstack>
        <textfield placeholder="New to-do" bind:value={draft}
          onsubmit={add}></textfield>
        <btn variant="prominent" onclick={add}>Add</btn>
      </hstack>
      {#each todos as todo, index (index)}
        <toggle bind:checked={todo.done}>{todo.title}</toggle>
      {/each}
    </list>
  </screen>
</navstack>`;

  const PATTERN =
    /(?<string>"[^"]*")|(?<rune>\$state)|(?<keyword>\b(?:const|let|function|true|false|as)\b|\{#each|\{\/each\}|\}$)|(?<tag><\/?[a-z]+|\/?>)|(?<attribute>\b[a-z]+(?::[a-z]+)?(?==))|(?<call>\b(?:add|push)(?=\())/gm;

  const tokens: Array<{ kind: string; text: string }> = [];
  let cursor = 0;
  for (const match of SOURCE.matchAll(PATTERN)) {
    if (match.index > cursor)
      tokens.push({ kind: "plain", text: SOURCE.slice(cursor, match.index) });
    const kind =
      Object.keys(match.groups ?? {}).find(
        (key) => match.groups?.[key] !== undefined,
      ) ?? "plain";
    tokens.push({ kind, text: match[0] });
    cursor = match.index + match[0].length;
  }
  tokens.push({ kind: "plain", text: SOURCE.slice(cursor) });
</script>

<figure class="relative m-0 pbe-8 lg:-mbs-6">
  <div
    class="-rotate-1 overflow-hidden rounded-[10px] bg-[#16181c] shadow-[0_0_0_1px_hsl(220_10%_100%/0.07),0_24px_48px_-12px_rgb(0_0_0/0.55)]"
  >
    <div class="flex items-center gap-1.75 bg-[#1d2025] px-3.5 block-8.5">
      <span class="rounded-full bg-[hsl(220_6%_30%)] block-2.5 inline-2.5"
      ></span>
      <span class="rounded-full bg-[hsl(220_6%_30%)] block-2.5 inline-2.5"
      ></span>
      <span class="rounded-full bg-[hsl(220_6%_30%)] block-2.5 inline-2.5"
      ></span>
      <span class="ms-2.5 font-mono text-xs text-fg-4">App.svelte</span>
    </div>
    <pre
      class="m-0 overflow-x-auto px-5.5 pbs-4.5 pbe-5.5 font-mono text-[12.5px] leading-[1.6] text-[#c9ccd3] max-sm:text-[11px]"><code
        >{#each tokens as token, index (index)}<span
            class={{
              "text-[#ff7a52]": token.kind === "tag",
              "text-[#9db8e8]": token.kind === "attribute",
              "text-[#a8d4a0]": token.kind === "string",
              "text-[#d29ce8]": token.kind === "keyword",
              "text-[#ffb070]": token.kind === "rune",
              "text-[#7fc8e0]": token.kind === "call",
            }}>{token.text}</span
          >{/each}</code
      ></pre>
  </div>
  <a
    href="https://github.com/sveltenative/sveltenative"
    class="relative ms-auto mbs-[-12%] block rotate-[0.8deg] drop-shadow-[0_18px_30px_rgb(0_0_0/0.5)] transition-[scale] duration-250 inline-[78%] hover:scale-104 motion-reduce:transition-none max-sm:mbs-[-6%] max-sm:inline-full"
  >
    <img
      src={screens}
      width="1600"
      height="1083"
      loading="lazy"
      decoding="async"
      alt="Three iPhones running the example app: a to-do list with the finished to-dos highlighted, the Catalog tab listing elements by section, and the Playground tab with a sheet open over a counter"
      class="aspect-1600/1083 block-auto inline-full"
    />
  </a>
  <figcaption
    class="mbs-3 font-sans text-sm text-balance text-fg-3 sm:text-end"
  >
    That component is a real NavigationStack with a List, a TextField, a Button,
    and a Toggle for each to-do.
  </figcaption>
</figure>
