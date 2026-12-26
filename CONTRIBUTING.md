# Contributing

Use Node 24 and the committed npm lockfile. Run `npm ci` before development. API usage is in [docs/integration.md](docs/integration.md).

## Quality commands and commit hook

Normal `npm install` / `npm ci` runs `prepare` to install the portable Husky hook. Before each local commit the hook formats/lints only the staged snapshot in a new private temporary checkout, then typechecks that staged project. This workspace has one shared TypeScript project, so its full typecheck is the affected-project check. The hook does not run the test suite. Irreparable lint/type errors block the commit with an explanation.

The hook never writes working files or uses stash/restore. It updates only the index after all checks succeed and after verifying the index has not changed concurrently. Partially staged, untracked and simultaneous editor changes remain untouched. Because formatting applies to the staged snapshot, a working file may still show a formatting difference after the commit; review that difference without discarding your unstaged edits. Unsupported index/filesystem states fail before installing results. The permanent hook tests document the enforced boundary.

| Command                 | Purpose                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run lint:fix`      | Explicit working-tree lint fixes (not the hook's staged-only scope)                             |
| `npm run format`        | Explicit working-tree formatting                                                                |
| `npm run lint`          | Read-only lint                                                                                  |
| `npm run format:check`  | Read-only formatting check                                                                      |
| `npm run typecheck`     | Shared TypeScript project check                                                                 |
| `npm test`              | Unit/integration/source consumer regressions                                                    |
| `npm run test:coverage` | Source tests with 100% statements, branches, functions and lines per production file            |
| `npm run build`         | Production package/playground and dependency/export checks                                      |
| `npm run check`         | Fast lint/format/type and source-structure checks                                               |
| `npm run verify`        | Full checks, hook preservation, builds, built acceptance, production browser and installed Next |
| `npm run test:hooks`    | Actual commits in private repositories; preservation and failure cases                          |
| `npm run test:consumer` | Acceptance suite against built package exports (run build first)                                |

Coverage includes every TypeScript/TSX source under `packages/*/src`, `apps/playground/src` and `examples`, including unimported modules, fixtures and entrypoints. Each file must reach 100% in all four metrics; CI and `verify` enforce the same gate. Tests and declaration files are the only explicit coverage exclusions. Generated `dist` outputs are outside those source roots. Type-only modules and export-only entrypoints remain listed with zero executable counters: strict typechecking, installed type-consumer checks and export/import architecture checks validate their contracts. No coverage-ignore pragmas are permitted. `scripts/coverage-policy.test.mjs` proves that an unimported runtime file fails the real coverage command in an isolated fixture.

The single GitHub `quality` job checks without fixing or committing source. Every PR update triggers it; obsolete runs for the same PR are cancelled. Shared-form changes always run consumer and browser/performance regressions. Lint and formatting do not prove architecture, safety or absence of bugs; bounded review remains required.

## Hook integrity boundary

Checks trust the repository scripts, formatter/linter configuration and installed dependencies. They reject symlinks, submodules, unresolved index entries and concurrent index replacement. Same-file editor changes are safe because no working-tree writes occur. Handled SIGINT/SIGTERM abort before publication; SIGKILL may leave a private temporary directory or an owned index lock. Do not delete a lock without establishing that its creating process has exited and that you own it. Windows behavior has not been exercised. No live database, environment file or service is used by hook tests.

The hook preservation matrix includes successful partial staging, lint and type failures, unrelated/config/untracked content, symlink collisions, concurrent editors and index writers, interruption/retry, alternate commit indexes and parallel private repositories. Tests derive their fixture identity from the repository author and create no published commits.

## Pull requests

Keep each pull request focused, with its tests and documentation. Say what changed for the user of the library, which commands you ran and what is not covered.

## Commit limits

Path-only commits (`git commit -- path` / `--only`) and custom index files are rejected before publication because Git can maintain a second index for those modes. Use `git add` (including partial staging) followed by `git commit` without path arguments. Ordinary commits and `git commit --all` are tested. JavaScript and TypeScript staged extensions include `.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts` and `.cts`.

## Installed consumer and evidence

`npm run test:next` creates a fresh temporary consumer, installs a locally packed archive and pinned Next/React/RHF dependencies, checks public declarations, builds production SSR and runs Playwright hydration/save/builder checks. It requires network access.

Use `npm run check:structure` for module placement, hook naming, deep relative imports, runtime import cycles, one component per PascalCase file, colocated test presence, formatted component length, presentation request/subscription/validation entry points, centralized JSX routes/options, inline JSX text and exact repeated function-body checks. It prints its scope and limits. Performance runs should not overlap dependency installations or other heavy work; retain failures and explain variance. Generated evidence stays in fresh temporary directories, outside Git.
