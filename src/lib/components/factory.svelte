<script lang="ts">
  import { on } from "svelte/events";

  let ready = $state(false);

  function hasWebGL() {
    try {
      return document.createElement("canvas").getContext("webgl2") != null;
    } catch {
      return false;
    }
  }

  function mount(canvas: HTMLCanvasElement) {
    let dispose: (() => void) | undefined;
    let isCancelled = false;
    const hasCancelled = () => isCancelled;
    if (!hasWebGL()) return;
    const start = () => {
      const run = async () => {
        const { mountFactory } = await import("#lib/scene/factory.js");
        if (hasCancelled()) return;
        dispose = await mountFactory(canvas);
        if (hasCancelled()) dispose();
        else ready = true;
      };
      if ("requestIdleCallback" in window)
        window.requestIdleCallback(() => void run(), { timeout: 1200 });
      else setTimeout(() => void run(), 200);
    };
    const off =
      document.readyState === "complete"
        ? undefined
        : on(window, "load", start, { once: true });
    if (off == null) start();
    return () => {
      isCancelled = true;
      off?.();
      dispose?.();
    };
  }
</script>

<div
  role="img"
  aria-label="A factory machine with the Svelte Native logo on top. Parts ride a conveyor belt into it, orange boxes come out, and the belt carries them into an iPhone, where they become the screens of an app."
  class="pointer-events-none absolute inset-0 overflow-hidden max-lg:relative max-lg:mbs-2 max-lg:block-[min(88vw,560px)]"
>
  <canvas
    {@attach mount}
    aria-hidden="true"
    class={[
      "transition-opacity duration-1200 block-full inline-full motion-reduce:transition-none",
      { "opacity-0": !ready },
    ]}
  ></canvas>
</div>
