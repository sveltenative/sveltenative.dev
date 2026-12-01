<div align="center">

<a href="https://sveltenative.dev"><img src="src/lib/assets/mark.svg" width="72" height="88" alt="Svelte Native logo"></a>

<h1>sveltenative.dev</h1>

<p>The website for <a href="https://github.com/sveltenative/sveltenative">Svelte Native</a>.</p>

<p>
<a href="https://sveltenative.dev"><strong>sveltenative.dev</strong></a>
·
<a href="https://github.com/sveltenative/sveltenative">Library</a>
·
<a href="CONTRIBUTING.md">Contributing</a>
</p>

</div>

The site is a static SvelteKit app. Its hero is a real-time Three.js scene: parts ride a conveyor belt into a factory topped with the Svelte Native mark, and the boxes that come out build an app on an iPhone screen.

## Develop

You need Node.js, at the version in `.nvmrc`, and pnpm, at the version in `packageManager` in `package.json`.

```sh
pnpm install
pnpm dev
```

| Command           | What it does                                    |
| ----------------- | ----------------------------------------------- |
| `pnpm dev`        | Starts the dev server                           |
| `pnpm build`      | Builds the static site into `build`             |
| `pnpm preview`    | Serves the built site                           |
| `pnpm check`      | Type checks with `svelte-check`                 |
| `pnpm lint`       | Runs knip and ESLint                            |
| `pnpm format`     | Checks formatting with oxfmt                    |
| `pnpm run deploy` | Builds the site and deploys it with `cf deploy` |

`pnpm lint:fix` and `pnpm format:fix` apply the fixes.

## Layout

| Path                 | Contents                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| `src/routes`         | The page, the layout, and the error page                                                        |
| `src/lib/components` | The header, the showcase for the example app, the newsletter form, and the canvas for the scene |
| `src/lib/scene`      | The factory, the belt, the parts, the phone, and the iOS screen it draws                        |
| `static`             | Favicons, the social card, and `robots.txt`                                                     |

## Deploy

Every push to `main` deploys to Cloudflare. The Deploy workflow builds the site and runs `cf deploy` with the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets. `cloudflare.config.ts` names the Worker and its domain.

## License

[MIT](LICENSE)
