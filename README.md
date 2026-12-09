<div align="center">

<a href="https://sveltenative.dev"><img src="src/lib/assets/mark.svg" width="72" height="88" alt="Svelte Native logo"></a>

<h1>sveltenative.dev</h1>

<p>The website and docs for <a href="https://github.com/sveltenative/sveltenative">Svelte Native</a>.</p>

<p>
<a href="https://sveltenative.dev"><strong>sveltenative.dev</strong></a>
·
<a href="https://sveltenative.dev/docs">Docs</a>
·
<a href="https://github.com/sveltenative/sveltenative">Library</a>
·
<a href="CONTRIBUTING.md">Contributing</a>
</p>

</div>

The site is a static SvelteKit app. Its home page is a real-time Three.js scene: parts ride a conveyor belt into a factory topped with the Svelte Native mark. The boxes that come out build an app on an iPhone screen. Because the docs under `/docs` come from the Markdown in the library's `documentation/docs` folder, you write them in the library repository and nowhere else.

## Develop

You need Node.js (the version in `.nvmrc`) and pnpm (the version in `packageManager` in `package.json`).

```sh
pnpm install
pnpm dev
```

| Command            | What it does                                    |
| ------------------ | ----------------------------------------------- |
| `pnpm dev`         | Starts the dev server                           |
| `pnpm build`       | Builds the static site into `build`             |
| `pnpm preview`     | Serves the built site                           |
| `pnpm check`       | Type checks with `svelte-check`                 |
| `pnpm lint`        | Runs knip and ESLint                            |
| `pnpm format`      | Checks formatting with oxfmt                    |
| `pnpm check:links` | Checks the external links in `build`            |
| `pnpm run deploy`  | Builds the site and deploys it with `cf deploy` |

`pnpm lint:fix` and `pnpm format:fix` apply the fixes.

## Docs

The site builds the docs from the `documentation/docs` folder of [sveltenative/sveltenative](https://github.com/sveltenative/sveltenative) at the commit that `REF` in `docs.ts` names. When Vite starts, it makes a shallow, sparse clone of that commit into `.docs-source` and copies the pages into `src/docs`. The first build at a new `REF` needs the network. To publish a docs change, set `REF` to a newer library commit and push it to `main`.

To see a docs change on the site before it lands in the library, set `DOCS_SOURCE` to the path of your library checkout, either in the environment or in `.env`. The site then reads that checkout's `documentation/docs` folder instead of the clone. When you save a docs file, `pnpm dev` reloads the page.

Each folder is a section whose `index.md` gives its title in frontmatter, and each other Markdown file is a page with its own `title`. Numeric prefixes such as `01-` set the order. The slug is the file name without its prefix, so `02-core-concepts/02-styling.md` becomes `/docs/styling`. Links between pages use the slug, like `units-and-safe-areas#safe-areas`. A page with no body is a draft and stays off the site.

[mdsvex](https://mdsvex.pngwn.at) compiles each page into a Svelte component. It highlights code, with type hovers on fences marked `twoslash`, and runs the example that a fence names with `src=` and `run`. When screenshots named like `Counter.ios.webp` and `Counter.android.webp` sit next to `Counter.svelte`, the page shows them beside the running example. Alerts such as `> [!NOTE]` become callouts. The build fails when a link points to a page or heading that doesn't exist, while `pnpm check:links` checks the links to other sites. The build also writes `llms.txt` and `llms-full.txt` for AI tools, and Pagefind then indexes the built pages for the search dialog.

## Layout

| Path                 | Contents                                                                                                          |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `docs.ts`            | The Vite plugin that fetches the docs, and the mdsvex plugins for links and alerts                                |
| `src/routes`         | The home page, the docs pages, the error page, and the files for AI tools                                         |
| `src/lib/docs`       | The docs page template, the code block, the outline, and the Swift grammar for highlighting                       |
| `src/lib/components` | The header, the docs navigation, search, the theme toggle, the showcase for the example app, and the scene canvas |
| `src/lib/scene`      | The factory, the belt, the parts, the phone, and the iOS screen it draws                                          |
| `scripts`            | The external link check                                                                                           |
| `static`             | Favicons, the social card, and `robots.txt`                                                                       |

## Deploy

The site runs on Cloudflare, with the Worker and domain named in `cloudflare.config.ts`. The workflows that deploy use the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets.

- The Deploy workflow builds the site and runs `cf deploy` on every push to `main`. A docs change reaches the site when a commit that moves `REF` lands on `main`.
- The Preview workflow deploys every pull request from a branch in this repository with `cf previews deploy`, which names the preview after the branch. The workflow also comments the preview link on the pull request.
- The CI workflow checks formatting, types, and lint, builds the site, and checks the external links, on every pull request to `main` and once a week.

## License

[MIT](LICENSE)
