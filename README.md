# Diego Renzo Sariol’s Portfolio

[sariol.dev](https://sariol.dev) is an interactive train ride built with React, TypeScript and Vite. The four stops cover my experience, skills, research and GitHub projects.

## Run the site locally

From the repository root:

```sh
npm ci
npm run dev
```

Open the loopback URL printed by Vite. Use `npm run build` to create the site in `dist/` and `npm run preview` to inspect that build.

## Check a change

After `npm ci`, install WebKit once and run the same checks as the pull request workflow.

```sh
npx playwright install webkit
npm run check
```

On Linux, use `npx playwright install --with-deps webkit` for system libraries. The check runs lint, type checking, a production build and Playwright tests at desktop and phone sizes. To rerun only the browser tests against an existing build, use `npm test`. The tests start a temporary preview on loopback port 4183.

## Bootstrap local project tooling

Maintainers can install Dexavyr and DexBoard with Node.js 26, Git, and tar. The bootstrap uses trusted sibling `dexavyr` and `dexboard` clones by default. Access to those private repositories is required.

From the portfolio root, use a task branch. In a fresh clone, create one with `git switch -c chore/bootstrap-local-tooling`. Preview the pinned setup.

```sh
node scripts/bootstrap-tools.mjs --dry-run
```

Review the preview, then apply it if it lists only ignored tooling files.

```sh
node scripts/bootstrap-tools.mjs
```

A repeat run should report `No changes`. To use checkouts in other locations, pass the Dexavyr path first and the DexBoard path second in both commands. If a pin is missing, obtain that exact commit from the trusted source.

For an existing install, use the pinned Dexavyr source and runtime digest in `scripts/bootstrap-tools.mjs`. From the portfolio root, preview `node ../dexavyr/scripts/project.js update . --pin=<runtime-digest> --dry-run`. Review the preview, repeat without `--dry-run`, then rerun the bootstrap preview.

When upgrading from `32d1fb6`, the preview may flag `docs/dexavyr/adapter.md`. Compare it with `git -C ../dexavyr show 32d1fb6:templates/adapter.md`. Only if it matches the old default, refresh it from `.dexavyr/runtime/templates/adapter.md` and repeat the preview. Preserve custom adapters and review differences before making changes.

### Open the private board

```sh
node .dexavyr/runtime/scripts/board.js snapshot
node .dexboard/server.mjs --dexavyr --no-open
```

Open the printed loopback URL. The board is empty until the first save, which writes `.dexavyr-local/board`. Keep the board, installed tools, and local guidance out of Git and `public/`. Press Ctrl+C to stop DexBoard.
