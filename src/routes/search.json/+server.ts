import { json } from "@sveltejs/kit";
import { getDocs } from "#lib/server/docs.js";

export const prerender = true;

export async function GET() {
  const docs = await getDocs();
  return json(docs.search);
}
