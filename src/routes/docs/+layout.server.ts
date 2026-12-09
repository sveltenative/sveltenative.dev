import { sections } from "#server/docs";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = () => ({ sections });
