import { getDocs } from "#lib/server/docs.js";

export async function load() {
  const docs = await getDocs();
  return { navigation: docs.navigation };
}
