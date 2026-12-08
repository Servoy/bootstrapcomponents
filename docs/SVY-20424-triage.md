# Triage Report — SVY-20424
**Subject:** Bootstrap-label: labelFor property getting into conflict with onActionMethodId
**Verdict:** PROCEED

## Reported problem
When a bootstrap label has `labelFor` set (so clicking it should focus or activate the associated input) and also has an `onActionMethodID`, the `labelFor` behavior no longer works. The reporter expects both to work, as they do with `onRightClick` and `onDoubleClick`.

Jira status is In Progress, priority Minor, fix version 2027.3. There are no attachments or links. The only comment is from Johan Compagner: "how does this work for NG1? (or even webclient)... I wonder how this works if this is not just browser behavior."

## Root-cause assessment
I did not reproduce this in a browser. The findings below come from reading the code, so the cause is a hypothesis.

Angular layer (`components/projects/bootstrapcomponents/src/label/`):
- `label.html` renders an outer `<span #element>`. Inside it, `labelForTemplate` renders a native `<label for="{{labelFor()}}">` when `labelFor()` is set.
- `ServoyBootstrapBaseLabel.svyOnInit` (`bts_baselabel.ts`) attaches the `click` listener for `onActionMethodID` to `getFocusElement()`, which is the outer span. That listener does not call `preventDefault` or `stopPropagation`.
- The click therefore bubbles from the inner `<label>` to the span, and the browser's label activation should still run.
- `sablo-tabseq` is applied to the outer span whenever `onActionMethodID`, `onDoubleClickMethodID` or `onRightClickMethodID` is set. With a handler present, the span gets a tabindex and becomes focusable. Without a handler it gets `-2`, which is not focusable.
- Plausible mechanism: with a handler, the mousedown focuses the focusable span, and the handler's server round-trip (or the framework's restore-focus-after-handler logic) then keeps or puts focus back on the span. That would override the focus the `<label for>` moves to the input. This also explains why `onRightClick` and `onDoubleClick` look fine: they don't change focus or run a click handler that triggers a server round-trip.
- I did not confirm this in the browser, so it could be wrong. The part of the cause that lives in `@servoy/public` or the server is outside this repo.
- `onDoubleClick` is a separate matter. In `bts_baselabel.ts`, when both `onAction` and `onDoubleClick` are set, the action fires after a 250 ms timeout. That is unrelated to `labelFor`.

Legacy AngularJS layer (`components/label/`):
- `label.js` picks `labelfor.html` when `model.labelFor` is set. That template has the same structure: an outer span with `svy-click` and an inner `<label for>`.
- So NG1 should behave the same way. This answers Johan's question: it is not special to the Angular layer, and the structure is identical.

## Ticket premise check
- The ticket proposes no solution, only expected behavior. That expectation is reasonable.
- The problem is in this project's markup and event handling. It is not a spec problem: `labelFor` and `onActionMethodID` are independent properties in `label.spec`.
- Johan asks whether this is just browser behavior. The native `<label for>` plus a bubbling click handler should work, so the conflict probably comes from focus handling (tabindex on the span, and server-side focus after the handler) and not from the browser.

## Approaches considered
1. **No code change needed.** I rejected this tentatively. The reporter says it fails, and the markup suggests a focus conflict.
2. **Make the `<label>` element the click and focus target when `labelFor` is set.** Move the tabseq/tabindex and the click handlers off the outer span, or set `tabindex=-1` on the span when `labelFor` is set. This is a small change in `label.html`/`label.ts`. Layer 1 (`labelfor.html`) would need the same change.
3. **Programmatically focus the target element in the click handler.** In the Angular layer, call `document.getElementById(labelFor())?.focus()` after or before the action. This duplicates native behavior and is brittle. It also does not fix the legacy layer, and `labelFor` may name a Servoy element whose id is not the DOM id. Rejected.
4. **Fix in `@servoy/public` or the server** if the restore-focus-after-handler logic is the cause. This is outside this repo, so it needs confirmation first.

## Recommendation
Proceed, but start by reproducing in a browser. Check these things in order:
1. Does the click on the `<label>` reach the input when `onActionMethodID` is set and `tabSeq` is enabled?
2. Does the problem go away when the span's tabindex is removed?
3. Does focus get moved back after the handler returns?

If it is the tabindex or focus, take approach 2 and keep the native `<label for>`. Apply it to both layers and add a Vitest test. The test should render with `labelFor` plus `onActionMethodID`, click the `<label>`, and assert that the handler fires and the span is not focusable.

## Addendum (after browser verification)
- The first fix (bind `sabloTabseq` to `-2` when `labelFor` is set) did not work in the browser and was reverted. `SabloTabseq` writes `tabindex="-1"` for `-2`, which keeps the span mouse-focusable.
- The user confirmed in the browser that with a handler attached the span takes focus on click. Without handlers it does not, and `labelFor` works.
- There is a second contributing cause. The NG2 handler wrapper (`form_component.component.ts` `getHandler`) calls `event.preventDefault()` on the click passed to `onAction`, which cancels the native label activation.
- The revised approach is in the spec, §3:
  - when `labelFor` is set, prevent default on mousedown so the span cannot take focus;
  - on click, if the default was prevented, focus or click the target ourselves.

## Git history findings
- `label.html` and `labelfor.html` already had the `labelFor` branching before the Angular migration. `labelFor` was added to the label in the original code, and the last relevant commit (`b7cf441`) only moved the source to a subdirectory.
- Recent label/base-label commits are migrations (signal base class, standalone, DI, Vitest) and `8531754` (SVY-21251, datalabel onAction does not trigger on Enter). None touch the `labelFor` behavior, so this is not a regression from a recent intentional change.
- `label.spec.ts` has no `labelFor` test.
