import { ServoyBootstrapBaseLabel } from '../bts_baselabel';
import { Component, ChangeDetectionStrategy, SimpleChanges, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ServoyPublicModule } from '@servoy/public';

@Component({
    selector: 'bootstrapcomponents-label',
    templateUrl: './label.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [ServoyPublicModule, NgTemplateOutlet]
})
export class ServoyBootstrapLabel extends ServoyBootstrapBaseLabel<HTMLSpanElement> {

    readonly labelFor = input<string | undefined>(undefined);
    readonly styleClassExpression = input<string | undefined>(undefined);

    svyOnInit() {
        super.svyOnInit();
        if (this.onDoubleClickMethodID()) {
            this.renderer.listen(this.elementRef()!.nativeElement, 'dblclick', (e) => {
                if(this.enabled()) this.onDoubleClickMethodID()!(e, this.getDataTarget(e));
            });
        }
        if (this.labelFor() && (this.onActionMethodID() || this.onDoubleClickMethodID() || this.onRightClickMethodID())) {
            const focusElement = this.getFocusElement();
            this.renderer.listen(focusElement, 'mousedown', (e: MouseEvent) => e.preventDefault());
            this.renderer.listen(focusElement, 'click', (e: MouseEvent) => {
                if (!e.defaultPrevented) return;
                const labelEl = (e.target as HTMLElement | null)?.closest?.('label.bts-label-text') as HTMLLabelElement | null;
                if (labelEl && focusElement.contains(labelEl)) this.activateLabelForTarget(labelEl);
            });
        }
    }

    private activateLabelForTarget(labelEl: HTMLLabelElement) {
        const focusableSelector = 'input, textarea, select, button, [tabindex]';
        let target = (labelEl.control ?? document.getElementById(this.labelFor()!)) as HTMLElement | null;
        if (target && !target.matches(focusableSelector)) {
            target = target.querySelector<HTMLElement>(focusableSelector);
        }
        if (!target) return;
        if (target instanceof HTMLInputElement && (target.type === 'checkbox' || target.type === 'radio')) {
            target.click();
        } else {
            target.focus();
        }
    }

    svyOnChanges(changes: SimpleChanges) {
        if (changes) {
            for (const property of Object.keys(changes)) {
                const change = changes[property];
                switch (property) {
                    case 'styleClassExpression':
                        if (change.previousValue) {
                            const array = change.previousValue.toString().trim().split(' ');
                            array.filter((element: string) => element !== '').forEach((element: string) => this.renderer.removeClass(this.getStyleClassElement(), element));
                        }
                        if (change.currentValue) {
                            const array = change.currentValue.toString().trim().split(' ');
                            array.filter((element: string) => element !== '').forEach((element: string) => this.renderer.addClass(this.getStyleClassElement(), element));
                        }
                        break;
                }
            }
        }
        super.svyOnChanges(changes);
    }
}
