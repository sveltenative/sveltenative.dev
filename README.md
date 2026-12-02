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

The site is a static SvelteKit app whose home page is a real-time Three.js scene: parts ride a conveyor belt into a factory topped with the Svelte Native mark, and the boxes that come out build an app on an iPhone screen. The docs under `/docs` are built from the Markdown in the library's `docs` folder, so the library repository stays the one place to write them.

## Develop

You need Node.js, at the version in `.nvmrc`, and pnpm, at the version in `packageManager` in `package.json`.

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

When Vite starts, it makes a shallow, sparse clone of the `docs` and `.github/assets` folders of [sveltenative/sveltenative](https://github.com/sveltenative/sveltenative) into `.docs-source`, and later runs fetch the latest commit into the same folder. The dev server keeps working offline with the copy it already has, but a build needs the network.

Two environment variables, which you can also put in `.env`, change where the docs come from:

| Variable      | What it does                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `DOCS_REF`    | The branch or tag to clone. It defaults to `main`.                                               |
| `DOCS_SOURCE` | A path to a local checkout of the library. The site reads its `docs` folder and skips the clone. |

With `DOCS_SOURCE` set, `pnpm dev` reloads the page when you save a docs file, so you can check a docs change on the site before you open a pull request for it.

The build turns each Markdown file into a page and splits `docs/reference.md` into one page per element. When Vite starts, it writes each page to `src/routes/docs/(content)` as a `+page.md`, and [mdsvex](https://mdsvex.pngwn.at) compiles it into a Svelte component, with callouts, highlighted code, heading anchors, the outline, and diagrams all drawn at build time. The build rewrites links between docs files to site paths, and it rewrites links to other files in the library to GitHub. A link to a missing file or heading fails the build, and so does a link from a page to an anchor that isn't on it, because SvelteKit checks every link as it prerenders; links to other sites are checked by `pnpm check:links`. The build also writes `search.json` for the search dialog, `llms.txt` and `llms-full.txt` for AI tools, and `version.json` with the commit it built from.

## Layout

| Path                 | Contents                                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| `src/routes`         | The home page, the docs pages, the error page, and the generated files                                     |
| `src/lib/build`      | The Vite plugin that fetches the docs and writes them as pages, with their navigation and links            |
| `src/lib/markdown`   | The docs page template, the code block and table components, and the Swift grammar for highlighting        |
| `src/lib/components` | The header, the docs navigation, the search dialog, the showcase for the example app, and the scene canvas |
| `src/lib/scene`      | The factory, the belt, the parts, the phone, and the iOS screen it draws                                   |
| `scripts`            | The external link check                                                                                    |
| `static`             | Favicons, the social card, and `robots.txt`                                                                |

## Deploy

The site runs on Cloudflare, with `cloudflare.config.ts` naming the Worker and its domain, and every workflow that deploys uses the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets.

- The Deploy workflow builds the site and runs `cf deploy` on every push to `main`. It also runs every hour, comparing the `docs` folder on the library's `main` with the one in the live `version.json`, and deploys only when they differ, so docs changes reach the site within the hour.
- The Preview workflow deploys every pull request from a branch in this repository with `cf previews deploy`, which names the preview after the branch, and comments the preview link on the pull request.
- The CI workflow checks formatting, types, and lint, builds the site, and checks the external links on every pull request and once a week.

## License

[MIT](LICENSE)
