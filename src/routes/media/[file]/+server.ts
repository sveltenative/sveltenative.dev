import { error } from "@sveltejs/kit";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getDocs, sourcePath } from "#lib/server/docs.js";
import type { EntryGenerator, RequestHandler } from "./$types";

export const prerender = true;

const TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
};

export const entries: EntryGenerator = async () => {
  const docs = await getDocs();
  return docs.assets
    .keys()
    .map((file) => ({ file }))
    .toArray();
};

export const GET: RequestHandler = async ({ params }) => {
  const docs = await getDocs();
  const asset = docs.assets.get(params.file);
  if (asset == null) error(404, "There's no image at this address.");
  const body = await readFile(sourcePath(asset));
  return new Response(body, {
    headers: {
      "content-type": TYPES[path.extname(asset)] ?? "application/octet-stream",
    },
  });
};
