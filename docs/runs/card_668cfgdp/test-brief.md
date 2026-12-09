You are writing ONE test file for a UI change that is already implemented. Work only in
/home/deploy/tmp/bco-empty-state (git branch fix/bucket-empty-state-action off
origin/master, 0.106.0). Node 22, tests are plain node:test files, no test framework.

Do not modify any source file. The only files you may create or edit are
`tests/bucket-gallery-empty.test.mjs` (new) and nothing else.

## The behaviour to pin

`components/board/card-gallery.tsx` now renders a composed empty state when the gallery
has zero cards. Its action is optional: the host passes `action?: { label: string;
run: () => void }` and the gallery renders a primary button only when it is passed.

1. `CardGalleryDialog` with `cards: []` and NO `action` renders the empty block
   (`data-gallery-empty`) and NO `<button>` anywhere in the dialog body.
2. `CardGalleryDialog` with `cards: []` and an `action` renders exactly ONE button whose
   label is the passed `action.label`, and clicking it calls `action.run` exactly once.
3. `BucketGalleryButton` given a `createAction` prop renders that action when its gallery
   dialog is opened, i.e. the prop is not dropped between the button, the hook and the
   dialog. (Import `BucketGalleryButton` from the same module.)

Each test must FAIL if the behaviour breaks. Verify that yourself: after the tests pass,
temporarily remove the `action` conditional (render the button unconditionally) and confirm
test 1 goes red; temporarily stop passing the prop through `BucketGalleryButton` and confirm
test 3 goes red; restore the code and confirm green again. Report exactly what you changed
and what you observed.

## How to render

Follow the existing inline-stub pattern in `tests/bucket-order-modal.test.mjs` (read its
first ~140 lines: `loadComponent`, `renderTree`, `stubs()`). It renders the REAL component
with small stubs for `ui/dialog`, `ui/button`, `ui/icon`, `useState`. Reuse that pattern
rather than inventing a harness, and do not depend on `tests/helpers/bucket-gallery.mjs`
(that file does not exist on this branch).

Run with:

    NODE_ENV=test node --experimental-strip-types --import ./tests/register-tsx.mjs \
      --import ./tests/dom-setup.mjs --test tests/bucket-gallery-empty.test.mjs

`node_modules` is a symlink to the main checkout's; nothing needs installing.

Also run `node tests/source-shape.test.mjs` (the repo's line/function budget check) and
`npx oxlint tests/bucket-gallery-empty.test.mjs` if available, and report both.

## Report back

Reply with: the file path, the three test names, the red/green evidence (which mutation made
which test fail), and the exact command output summary. Do not claim a result you did not see.
