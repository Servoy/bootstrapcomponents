# Spec: SVY-20424 — Bootstrap-label: labelFor conflicts with onActionMethodID

## 1. Goal
When a bootstrap label has `labelFor` set and also any handler (`onActionMethodID`, `onDoubleClickMethodID`, `onRightClickMethodID`), clicking the label must move focus to (or activate) the associated input, the same as a label without handlers, and the handlers must still fire. Same behaviour in the Angular layer and the legacy AngularJS layer.

## 2. Background
- Reported: with `labelFor` set, adding a handler breaks `labelFor`. User verified in a browser (http://localhost:8183/solution/double_window_test#main): with a handler the outer span receives focus on click and the target textbox does not; without handlers no focus goes to the label and `labelFor` works.
- First attempt (binding `sabloTabseq` to `-2` when `labelFor` is set) was tested by the user and **did not work**; it was reverted. Reason: `SabloTabseq` (`@servoy/public`, `sablotabseq.directive.ts`) never removes the attribute for `-2`; it writes `tabindex="-1"`, which is still mouse-focusable.
- Two mechanisms break the native `<label for>` activation when a handler is attached:
  1. **Focus**: the outer `<span class="bts-label">` carries a `tabindex` and takes focus on mousedown (made visible by the `.bts-label:focus` outline from SVY-21251).
  2. **preventDefault**: the NG2 handler wrapper (`servoy-eclipse/.../ngclient/form/form_component.component.ts` `getHandler`, line ~363) calls `event.preventDefault()` on the event passed to the handler. For `onActionMethodID` that is the `click` event, which cancels the native label activation (focus of the target input).
- `bts_baselabel.ts` attaches the click / keydown (Enter, SVY-21251) / contextmenu listeners on `getFocusElement()` (the outer span). `label.ts` adds `dblclick`.
- `labelFor` value sent to the client is the target's markup id (`LabelForPropertyType.toJSON` → `ComponentFactory.getMarkupId`), so `document.getElementById(labelFor)` resolves the target element (or its wrapper).
- SVY-21251 (`8531754`, Enter triggers onAction) is unrelated: it is keydown only, and this ticket predates it (created 2025-07-24).

## 3. Design

### 3.1 Angular layer (`label.ts`)
Only when `labelFor()` is set, in `svyOnInit()` after `super.svyOnInit()` (so these listeners run after the base handler listeners):
- **mousedown** on the outer span (`getFocusElement()`): `preventDefault()`. This stops the span from taking focus on click. Click and handler events still fire.
- **click** on the outer span: if `event.defaultPrevented` (the handler wrapper cancelled native activation) and the click target is inside the inner `<label>` element, activate the target ourselves:
  - resolve the target: `labelElement.control ?? document.getElementById(labelFor())`; if the resolved element is not itself focusable, use the first `input, textarea, select, button, [tabindex]` inside it.
  - checkbox / radio input → `target.click()`; anything else → `target.focus()`.
  - if `event.defaultPrevented` is false, do nothing (native activation already happened; avoid double toggling of checkboxes).
- No change to `label.html`, `bts_baselabel.ts`, the `.spec` file, or the tabseq binding. Labels without `labelFor` are untouched (including Enter-to-action and tab order).

### 3.2 Legacy AngularJS layer
No change. The user verified that `labelFor` with handlers already works in NG1 (AngularJS), so the problem is specific to the NG2 Angular layer.

### 3.3 Out of the label's control
If, after a handler round trip, the server explicitly requests focus elsewhere, that wins. Not addressed here.

## 4. Implementation plan
1. `components/projects/bootstrapcomponents/src/label/label.ts`: add the mousedown and click listeners from 3.1 in `svyOnInit()` (use `this.renderer.listen`), plus a small private helper to resolve and activate the target.
2. No change to the legacy `components/label/` files (NG1 already works).
3. `components/projects/bootstrapcomponents/src/label/label.spec.ts`: tests (test phase):
   - labelFor + onAction: mousedown on the label is `defaultPrevented`.
   - labelFor + onAction: a click whose default is prevented focuses the target input (target input rendered in the test DOM with id = labelFor).
   - labelFor + onAction with checkbox target: prevented click toggles the checkbox exactly once.
   - labelFor, click not prevented: target is not focused/clicked by our code (no double activation).
   - no labelFor: mousedown not prevented, no extra activation.
   - handler still fires on click.
4. From `components/`: `npm run build`, `npx ng lint`, run `label.spec.ts`.

## 5. Acceptance criteria
- [ ] With `labelFor` + any handler, clicking the label focuses the target textbox and the outer span does not get focus (verified by user in the browser).
- [ ] `onAction` / `onDoubleClick` / `onRightClick` still fire.
- [ ] Checkbox / radio targets toggle exactly once.
- [ ] Labels without `labelFor` behave exactly as before.
- [ ] Legacy NG1 label files are unchanged (NG1 already works).
- [ ] Build passes, no new lint warnings, label tests pass.

## 6. Out of scope
- Changing the core `getHandler` `preventDefault()` in servoy-eclipse, or `SabloTabseq`.
- Server-side focus requests after the handler.
- Other components (button, datalabel).

## 7. Open questions
| Question | Owner | Status |
|---|---|---|
| Does NG1 need a fix? | User | closed: NG1 works, no change |
| Should mousedown prevention also apply when no handler is attached? It is harmless but also prevents text selection by mouse on the label. Current choice: whenever `labelFor` is set. | Reporter | assumed yes |
