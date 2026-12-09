# Contributing

Thanks for helping with the site. Bugs and ideas for Svelte Native itself belong in [sveltenative/sveltenative](https://github.com/sveltenative/sveltenative/issues).

Setup and scripts are in the [README](README.md).

## Pull requests

- Keep each pull request to one change.
- Run `pnpm check`, `pnpm lint`, and `pnpm format` before you push. CI runs them and builds the site.
- Check the page at phone width and with reduced motion turned on. A change to the scene should keep it smooth on a laptop.
- If the change is visible, add a screenshot.
- The docs pages come from the `documentation/docs` folder in [sveltenative/sveltenative](https://github.com/sveltenative/sveltenative), so you should fix their text there. To see a docs change on the site first, set `DOCS_SOURCE` to your checkout of the library, as the [README](README.md#docs) describes.
- Write the title as a [Conventional Commit](https://www.conventionalcommits.org), such as `fix: keep the phone in frame on tablets`. Pull requests are squash-merged, and the title becomes the commit message.

Merged changes deploy to [sveltenative.dev](https://sveltenative.dev) on their own.
