# Integration

Configuration is JSON data, not executable JavaScript. Fields support text, number, ISO date, checkbox, single select and multi-select. Group, section and recursively repeated object rows carry optional grid metadata. Field names are dotted paths; inside an array they are relative to that row. A top-level name cannot be `root` or start with `root.`, because RHF reserves that error path and would skip its validation. Rules can address the root explicitly with `$root.`. Option IDs are immutable values; labels are presentation.

Hidden or unmounted fields retain values by default. Hidden fields do not block renderer submission. Clearing or migrating retained values is an explicit consumer action. An optional select accepts null/empty; an unavailable prior option ID remains in the data and produces an error. A placeholder is never a valid option ID. When a person leaves a native number or date input half-typed, the neutral control stores `NaN`, which fails validation; JSON turns it into `null` in a draft. These are library defaults, not final product policy decisions.

A draft snapshot does not claim full validation. Full submission validates through the renderer. The server remains responsible for final permissions, authorization and data validation. Supply server errors through the explicit path bridge; guard asynchronous field results, including root fields, with identity tokens. Applied server errors last until the next submit through `StudioForm`, which validates again. An error for a path without a visible control stays in RHF `formState.errors`, where the consumer can show it.

Save tokens capture immutable request snapshots. Acknowledgement sets the baseline to that snapshot while retaining subsequent edits. Older receipts are stale; failure and conflict retain local data. Presentation normalization belongs in a pure deterministic normalization adapter, with canonical persistence values chosen by the consumer.

## Consumer example

[`examples/components/ClientForm/ClientForm.tsx`](../examples/components/ClientForm/ClientForm.tsx) is typechecked and uses a Next.js client boundary. Its `persist` callback is supplied by the consumer; the library has no endpoint. Stable configuration and registry objects should be defined outside render. RHF `defaultValues` initializes a document; use an explicit `studio.resetDocument(nextValues)` when loading another document. It replaces the canonical baseline and invalidates outstanding save/identity tokens, even when the next values are identical. Mounted controls restart with the new document, so a field it omits starts empty instead of keeping the previous value. RHF controllers that the consumer adds itself, including in `StudioForm` children, need their own `key` for each document. Direct `studio.form.reset` remains a low-level same-document RHF operation; it does not establish a new document boundary. Locale changes are passed to adapters; labels remain configuration-owned.

```tsx
import { StudioForm, useStudioForm, type ComponentRegistry } from 'rhf-form-studio/react';
import { neutralRegistry } from 'rhf-form-studio/ui';
import type { FormConfig } from 'rhf-form-studio/schema';
import { FormBuilder } from 'rhf-form-studio/builder';
```

A custom component receives `FieldComponentProps`: field configuration, RHF-compatible binding, immutable option IDs, local error, locale, required/disabled/readOnly flags and document-unique IDs. Forward `binding.ref`, `name`, `onChange`, `onBlur`, `value` and accessibility attributes to the actual input. A presentation-only field frame can use `id`, `${id}-help`, `${id}-error`; merge existing `aria-describedby`. Arrays use generated RHF row identities rather than data values or indices as keys. DOM IDs encode the form instance, config identity, ordered row identities and node identity as a structured tuple; help/error suffixes are disjoint. Whitespace and delimiter-shaped semantic IDs cannot break ARIA references or collide with nested controls. Treat generated DOM IDs as opaque. No custom input should subscribe to the entire form.

One package provides four subpath exports, checked after every build. It is not on npm: build it and install the tarball.

## Normalized architecture

```mermaid
flowchart LR
  JSON[Raw JSON] --> Parse[Bounded parser]
  Parse --> Semantic[IDs, paths, grid and dependency checks]
  Semantic --> Plan[Immutable FormPlan]
  Plan --> Walker[Small node walker]
  Walker --> Fields[Field registry + useFieldBinding]
  Walker --> Layouts[Layout registry]
  Walker --> Rows[useRepeatedRows]
  Fields --> RHF[React Hook Form]
  Rows --> RHF
```

`compileFormPlan(config)` returns independent frozen nodes, IDs, kinds, path templates, normalized layout and a dependency index. Cyclic JSON, duplicate IDs, overlapping names, missing dependency paths and spans exceeding their parent grid are rejected. Conditions are read-only: mutual condition references are allowed because they do not recursively assign values. The dependency paths must refer to configured fields/arrays; external context should be an explicit form field or mapped into config by the consumer.

`StudioForm` validates mutable input before serialization on a parent render. It reuses a compiled plan for semantically identical JSON. This preserves leaf identity while detecting caller mutations; the parent parsing/serialization cost is included in the performance fixture. Ordinary leaf edits do not rerender that parent. Fields select concrete dependency paths from one public RHF notification source per form. The source forwards values without retaining them; React caches only derived conditions/options. Path matching includes ancestor replacement and descendant edits, and identical derived results do not rerender controls. Fields without dependencies do not subscribe to this source. Meaningful config changes are projected immediately even before a new RHF value event.

`registry` selects a component by `field.component ?? field.type`. `layouts` optionally overrides the complete `LayoutRegistry`; `defaultLayouts` provides native fieldset/grid presentation. `resolveRenderer` only accepts own registrations, never inherited object members. Unknown entries throw before rendering. Product decorators/viewers/actions belong in consumer components or slots, not JSON callbacks.

`messages` is a complete `StudioMessages` adapter; `englishMessages` is the default. Missing keys fail explicitly. Builder messages use `BuilderMessages`/`englishBuilderMessages`. Locale is context for adapters, not an automatic translation of consumer labels. Changing messages revalidates existing errors without changing input IDs.

## Consumer orchestration and external state

`FormAdapter<T>`, `FormDocument<T>` and `PersistResult` describe load/save boundaries without selecting a transport or store. The example `useDocumentWorkflow` loads and validates config before exposing it for rendering, resets the document baseline, ignores aborted/stale loads and saves, and applies delayed server errors using captured identities. A consumer shell can select an explicitly registered static form or `StudioForm`, keeping its viewer/selection outside the form. Tests exercise both through the same shell.

Only durable configuration/snapshots and loading/saving/status flags should enter an external Redux/Zustand store. Keystrokes stay in RHF. Backend endpoint mappings, listener middleware, request transforms/cache invalidation, roles and route builders remain application responsibilities. Loading/failed/no-options states for remotely supplied choices must be represented honestly by the consumer adapter; the library never invents a successful load or silently changes an unavailable selected ID.

## Installed-consumer verification

`npm run test:next` packs this package, installs it into a newly created temporary Next.js 16.3.6 application, checks declarations and pure server schema import, builds production SSR, then uses Playwright to verify hydration, editing, exact snapshot save and builder updates. All four subpaths are imported from the installed archive. The build also checks the generated dependency graph: schema cannot depend on React/RHF, and renderer cannot pull builder/UI/playground.

## Memoization and measurements

Memoized Tree/Node/Field components isolate unchanged branches. The runtime context memo preserves identity across parent updates but includes locale/messages/registry/layouts/disabled/readOnly so those updates reach controls. Dependency-path memos avoid subscription churn; repeated-row callbacks preserve callback identity. The final field element is memoized with its complete presentation props; meaningful binding, error, option, locale, message and layout changes invalidate it. Plan identity follows validated semantic content, not only object identity.

Production measurements use 566 controls with nested arrays, four warmups and twenty measured samples per operation, and three separate mounts. An even iteration count preserves the original toggle end states between scenarios. Reports retain median/p95, browser/Node/platform, root/array render counters and raw samples. Input timing runs from captured DOM event to the second animation frame. Programmatic timing starts inside the browser immediately before the complete operation (including save receipt creation and acknowledgement), awaits its completion, then records two animation frames on the same performance clock. The 150 ms ceiling is unchanged (explicit validation: 1500 ms). A controlled 180 ms acknowledgement mutation must fail that exact gate and prove a meaningful UI update is present at the second frame. No product work is deferred or skipped. Prior cross-roundtrip CI samples remain diagnostics; current reports also retain outer transport-inclusive timings, including the harness's additional settling frames. These diagnostic spans are not product latency gates. RHF still broadcasts acknowledgement/full validation; unchanged leaf presentation is memoized. Local edits must not render unrelated root or array controls. Snapshot/dirty serialization is an explicit operation, not a keystroke subscription. Budgets are regression ceilings with runner headroom, not service guarantees.

## Source ownership

Each subpath keeps only its public `index.ts` at the `src` root. React components live in owned `components/StudioForm` and `components/DefaultLayouts` modules, while bindings, lifecycle, conditions and repeated-row behavior live in hooks. Schema separates constants/types/pure utilities. UI and builder own their components, hooks and mappings. The separate playground uses `src/app` for bootstrap/composition and `src/features/playground` for its components, hooks, fixtures, routes and constants. Tests are colocated with their subject. Internal aliases resolve from the shared TypeScript configuration; consumers only use public subpaths.

Array `grid.span` positions the array within its parent grid. Array `grid.columns` defines the grid of each repeated row, including nested rows; child spans therefore have the same meaning in compiler checks and final DOM layout. Omitted columns/span default to one. Row actions occupy a separate full-width grid cell.
