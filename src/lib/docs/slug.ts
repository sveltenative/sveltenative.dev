export function slug(file: string): string {
  return file
    .slice(file.lastIndexOf("/") + 1)
    .replace(/^\d+-/, "")
    .replace(/\.md$/, "");
}
