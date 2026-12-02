import { createSubscriber } from "svelte/reactivity";

type Scheme = "light" | "dark";

const KEY = "sveltenative:scheme";

function store(scheme: Scheme | undefined): void {
  try {
    if (scheme == null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, scheme);
  } catch {}
}

function observe(update: () => void): () => void {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-scheme"],
  });
  return () => {
    observer.disconnect();
  };
}

class SchemeState {
  #subscribe = createSubscriber(observe);

  get current(): Scheme {
    if (typeof document === "undefined") return "light";
    this.#subscribe();
    return document.documentElement.dataset.scheme === "dark"
      ? "dark"
      : "light";
  }

  toggle(): void {
    const next = this.current === "dark" ? "light" : "dark";
    const isSystem =
      matchMedia("(prefers-color-scheme: dark)").matches === (next === "dark");
    store(isSystem ? undefined : next);
    document.documentElement.dataset.scheme = next;
    document.documentElement.classList.toggle("dark", next === "dark");
  }
}

export const scheme = new SchemeState();
