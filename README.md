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

The site is a static SvelteKit app, and its home page is a real-time Three.js scene: parts ride a conveyor belt into a factory topped with the Svelte Native mark, and the boxes that come out build an app on an iPhone screen. The docs under `/docs` are built from the Markdown in the library's `documentation/docs` folder, so the library repository stays the one place to write them.

## Develop

You need Node.js at the version in `.nvmrc` and pnpm at the version in `packageManager` in `package.json`.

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

When Vite starts, it makes a shallow, sparse clone of the `documentation/docs` folder of [sveltenative/sveltenative](https://github.com/sveltenative/sveltenative) into `.docs-source`, and later runs fetch the latest commit into the same folder. The dev server keeps working offline with the copy it already has, but a build needs the network.

Two environment variables change where the docs come from, and you can also put them in `.env`:

| Variable      | What it does                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| `DOCS_REF`    | The branch or tag to clone. It defaults to `main`.                                                             |
| `DOCS_SOURCE` | A path to a local checkout of the library. The site reads its `documentation/docs` folder and skips the clone. |

With `DOCS_SOURCE` set, `pnpm dev` reloads the page when you save a docs file, so you can check a docs change on the site before you open a pull request for it.

The site takes everything from the tree, the way svelte.dev does. Each folder is a section whose `index.md` gives its title in frontmatter, and each other Markdown file is a page with its own `title`. Numeric prefixes such as `10-` set the order, and the slug is the file name without its prefix, so `98-reference/30-modifiers.md` becomes `/docs/modifiers`. The sections become the groups of the sidebar, in order, and previous and next follow the same order. The root `index.md` also gives the text at the top of `/docs`. Links between pages use the slug, like `modifiers#Typography`, and heading anchors follow svelte.dev's rules: a nested heading's anchor joins its parents' with dashes, and the case stays.

The build fails and names the file when a section or page has no title, when two pages share a slug, or when a link points to a page or heading that doesn't exist. If the ref has no `documentation/docs` folder, or no pages in it, the site builds with the landing page alone and hides every link to the docs.

When Vite starts, it writes each page to `src/routes/docs/(content)` as a `+page.md`, and [mdsvex](https://mdsvex.pngwn.at) compiles it into a Svelte component and draws the callouts, highlighted code, heading anchors, the outline, and diagrams at build time, and `pnpm check:links` checks the links to other sites. The build also writes `search.json` for the search dialog, `llms.txt` and `llms-full.txt` for AI tools, and `version.json` with the commit and the hash of the documentation tree it built from.

## Layout

| Path                 | Contents                                                                                                          |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `src/routes`         | The home page, the docs pages, the error page, and the generated files                                            |
| `src/lib/build`      | The Vite plugin that fetches the docs and writes them as pages, with their navigation and links                   |
| `src/lib/markdown`   | The docs page and overview templates, the code block and table components, and the Swift grammar for highlighting |
| `src/lib/components` | The header, the docs navigation, the search dialog, the showcase for the example app, and the scene canvas        |
| `src/lib/scene`      | The factory, the belt, the parts, the phone, and the iOS screen it draws                                          |
| `scripts`            | The external link check                                                                                           |
| `static`             | Favicons, the social card, and `robots.txt`                                                                       |

## Deploy

The site runs on Cloudflare, with `cloudflare.config.ts` naming the Worker and its domain, and every workflow that deploys uses the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets.

- The Deploy workflow builds the site and runs `cf deploy` on every push to `main`, and it also runs every hour to compare the hash of the `documentation/docs` tree on the library's `main` with the one in the live `version.json`, and it deploys only when they differ, so docs changes reach the site within the hour.
- The Preview workflow deploys every pull request from a branch in this repository with `cf previews deploy`, which names the preview after the branch and comments the preview link on the pull request.
- The CI workflow checks formatting, types, and lint, builds the site, and checks the external links on every pull request and once a week.

## License

[MIT](LICENSE)
