# RHF Form Studio

Describe a form in JSON, render it with your own React components. React Hook Form owns the values and validation; the configuration describes fields, layout, conditions and repeated rows.

[Try the live demo](https://marynakamysheva.com/demos/config-studio/index.html) · [Read the case study](https://marynakamysheva.com/work/configurable-systems)

## What it does

- Text, number, date, checkbox, select and multi-select fields.
- Sections, groups, grids and nested repeated rows.
- Rules that show fields, limit options and validate, written as data. A configuration cannot run JavaScript.
- Your components, registered by field type or by name. Plain HTML controls are included.
- Narrow subscriptions, so typing in one field does not re-render the rest.
- Save receipts: edits made while a save is in flight are kept.
- A JSON configuration editor and a playground with 566 fields.

## Packages

One package, four entry points:

| Import                    | Purpose                                |
| ------------------------- | -------------------------------------- |
| `rhf-form-studio/schema`  | Parser, rules and form plan, no React  |
| `rhf-form-studio/react`   | React Hook Form hooks and the renderer |
| `rhf-form-studio/ui`      | Optional plain HTML controls           |
| `rhf-form-studio/builder` | Configuration editor with a preview    |

## Run it

Node.js 24 and npm. No backend, API key or environment file.

```sh
npm ci
npm run dev
```

That opens the playground. The demo from the link above lives in `apps/portfolio-demo`:

```sh
npx vite --config apps/portfolio-demo/vite.config.ts
```

## Use it in an app

The package is not on npm yet. Build a tarball and install it:

```sh
npm run build
npm pack --ignore-scripts
# in your application
npm install /path/to/rhf-form-studio-0.1.0.tgz react@19.3.0 react-hook-form@7.88.0
```

```tsx
import type { FormConfig } from 'rhf-form-studio/schema';
import { StudioForm, useStudioForm } from 'rhf-form-studio/react';
import { neutralRegistry } from 'rhf-form-studio/ui';
```

Start with the [client example](examples/components/ClientForm/ClientForm.tsx), then the [load and save example](examples/hooks/useDocumentWorkflow.ts) and the [integration guide](docs/integration.md).

## Checks

`npm run verify` runs lint, types, unit tests with a 100% coverage gate for the library, browser tests in Chromium, and an install of the packed library into a fresh Next.js app. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Limits

- Version 0.1.0. The API may change.
- The builder edits JSON and adds fields. It is not a drag-and-drop designer.
- Hidden fields keep their values unless your app clears them.
- Your app owns requests, permissions and the final check on the server.
