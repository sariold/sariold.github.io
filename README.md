# Diego Renzo Sariol’s Portfolio

This repository contains the React and Vite source for [sariold.github.io](https://sariold.github.io).

## Run the site locally

From the repository root:

```sh
npm ci
npm run dev
```

Open the loopback URL printed by Vite. Use `npm run lint` to check the source, `npm run build` to create the site in `dist/`, and `npm run preview` to inspect that build.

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

### Open the private board

```sh
node .dexavyr/runtime/scripts/board.js snapshot
node .dexboard/server.mjs --dexavyr --no-open
```

Open the printed loopback URL. The board is empty until the first save, which writes `.dexavyr-local/board`. Keep the board, installed tools, and local guidance out of Git and `public/`. Press Ctrl+C to stop DexBoard.
