import { createContext } from "svelte";

export const [getPageTitle, setPageTitle] = createContext<() => string>();
