import { TestBed, ComponentFixture } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ServoyApiTesting, ServoyPublicTestingModule } from '@servoy/public';
import { ServoyBootstrapLabel } from './label';

describe('ServoyBootstrapLabel', () => {
    let fixture: ComponentFixture<ServoyBootstrapLabel>;
    let component: ServoyBootstrapLabel;

    async function createComponent(overrides: Record<string, any> = {}) {
        fixture = TestBed.createComponent(ServoyBootstrapLabel);
        component = fixture.componentInstance;

        const defaults: Record<string, any> = {
            servoyApi: new ServoyApiTesting(),
            enabled: true,
            showAs: 'text',
            text: 'Label',
            ...overrides
        };

        for (const [key, value] of Object.entries(defaults)) {
            if (value !== undefined) {
                fixture.componentRef.setInput(key, value);
            }
        }

        fixture.detectChanges();
        await fixture.whenStable();
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ServoyPublicTestingModule, FormsModule, ServoyBootstrapLabel],
            schemas: [NO_ERRORS_SCHEMA]
        }).compileComponents();

        await createComponent();
    });

    it('should create', async () => {
        expect(component).toBeTruthy();
        const el = fixture.nativeElement.querySelector('.bts-label');
        expect(el).not.toBeNull();
    });

    it('should return a valid native element from getNativeElement()', () => {
        expect(component.getNativeElement()).not.toBeNull();
        expect(component.getNativeElement()).toBeInstanceOf(HTMLElement);
    });

    it('should show the text value', async () => {
        const span = fixture.nativeElement.querySelector('.bts-label span');
        expect(span.textContent).toBe('Label');
    });

    it('should show as HTML the value', async () => {
        fixture.componentRef.setInput('text', '<b>Label</b>');
        fixture.componentRef.setInput('showAs', 'html');
        fixture.detectChanges();
        await fixture.whenStable();
        const span = fixture.nativeElement.querySelector('.bts-label span');
        expect(span.innerHTML).toContain('<b>Label</b>');
    });

    it('show a style class', async () => {
        const el = fixture.nativeElement.querySelector('.bts-label') as HTMLElement;
        expect(el.classList.contains('mystyleclass')).toBe(false);
        fixture.componentRef.setInput('styleClass', 'mystyleclass');
        fixture.detectChanges();
        await fixture.whenStable();
        expect(el.classList.contains('mystyleclass')).toBe(true);
    });

    it('show more than 1 style class', async () => {
        fixture.componentRef.setInput('styleClass', 'classA classB');
        fixture.detectChanges();
        await fixture.whenStable();
        const el = fixture.nativeElement.querySelector('.bts-label') as HTMLElement;
        expect(el.classList.contains('classA')).toBe(true);
        expect(el.classList.contains('classB')).toBe(true);
    });

    it('should be disabled', async () => {
        fixture.componentRef.setInput('enabled', false);
        fixture.detectChanges();
        await fixture.whenStable();
        const el = fixture.nativeElement.querySelector('.bts-label') as HTMLElement;
        expect(el.hasAttribute('disabled')).toBe(true);
    });

    it('should handle onaction event', async () => {
        const onActionMethodID = vi.fn();
        await createComponent({ onActionMethodID });
        const el = fixture.nativeElement.querySelector('.bts-label') as HTMLElement;
        el.click();
        fixture.detectChanges();
        await fixture.whenStable();
        expect(onActionMethodID).toHaveBeenCalled();
    });

    it('should not fire onAction when disabled', async () => {
        const onActionMethodID = vi.fn();
        await createComponent({ onActionMethodID, enabled: false });
        const el = fixture.nativeElement.querySelector('.bts-label') as HTMLElement;
        el.click();
        fixture.detectChanges();
        await fixture.whenStable();
        expect(onActionMethodID).not.toHaveBeenCalled();
    });

    describe('labelFor with handlers', () => {
        const targetId = 'svy-labelfor-target';
        let addedElements: HTMLElement[];

        function addTarget(element: HTMLElement): HTMLElement {
            document.body.appendChild(element);
            addedElements.push(element);
            return element;
        }

        function createTextInput(id = targetId): HTMLInputElement {
            const inputEl = document.createElement('input');
            inputEl.type = 'text';
            inputEl.id = id;
            return addTarget(inputEl) as HTMLInputElement;
        }

        function createCheckbox(): HTMLInputElement {
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.id = targetId;
            return addTarget(checkbox) as HTMLInputElement;
        }

        function preventingHandler(spy: (e: Event, data?: any) => void) {
            return (e: Event, data?: any) => {
                e.preventDefault();
                spy(e, data);
            };
        }

        function getOuterSpan(): HTMLElement {
            return fixture.nativeElement.querySelector('.bts-label') as HTMLElement;
        }

        function getInnerLabel(): HTMLLabelElement {
            return fixture.nativeElement.querySelector('label.bts-label-text') as HTMLLabelElement;
        }

        function dispatchMouseDown(element: HTMLElement): MouseEvent {
            const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
            element.dispatchEvent(event);
            return event;
        }

        beforeEach(() => {
            addedElements = [];
        });

        afterEach(() => {
            addedElements.forEach(element => element.remove());
        });

        it('should fire onAction and focus the target text input when the handler prevents default', async () => {
            const textInput = createTextInput();
            const actionSpy = vi.fn();
            await createComponent({ labelFor: targetId, onActionMethodID: preventingHandler(actionSpy) });
            getInnerLabel().click();
            expect(actionSpy).toHaveBeenCalledTimes(1);
            expect(document.activeElement).toBe(textInput);
        });

        it('should prevent default of mousedown on the label when labelFor is set', async () => {
            createTextInput();
            await createComponent({ labelFor: targetId, onActionMethodID: preventingHandler(vi.fn()) });
            const event = dispatchMouseDown(getInnerLabel());
            expect(event.defaultPrevented).toBe(true);
        });

        it('should toggle a checkbox target exactly once when the handler prevents default', async () => {
            const checkbox = createCheckbox();
            const changeSpy = vi.fn();
            checkbox.addEventListener('change', changeSpy);
            const actionSpy = vi.fn();
            await createComponent({ labelFor: targetId, onActionMethodID: preventingHandler(actionSpy) });
            expect(checkbox.checked).toBe(false);
            getInnerLabel().click();
            expect(actionSpy).toHaveBeenCalledTimes(1);
            expect(checkbox.checked).toBe(true);
            expect(changeSpy).toHaveBeenCalledTimes(1);
        });

        it('should not activate the target itself when the handler does not prevent default', async () => {
            const textInput = createTextInput();
            const focusSpy = vi.spyOn(textInput, 'focus');
            const actionSpy = vi.fn();
            await createComponent({ labelFor: targetId, onActionMethodID: actionSpy });
            getInnerLabel().click();
            expect(actionSpy).toHaveBeenCalledTimes(1);
            expect(focusSpy).not.toHaveBeenCalled();
        });

        it('should toggle a checkbox target exactly once when the handler does not prevent default', async () => {
            const checkbox = createCheckbox();
            const changeSpy = vi.fn();
            checkbox.addEventListener('change', changeSpy);
            await createComponent({ labelFor: targetId, onActionMethodID: vi.fn() });
            getInnerLabel().click();
            expect(checkbox.checked).toBe(true);
            expect(changeSpy).toHaveBeenCalledTimes(1);
        });

        it('should focus the inner input when the labelFor target is a wrapper element', async () => {
            const wrapper = document.createElement('div');
            wrapper.id = targetId;
            const innerInput = document.createElement('input');
            innerInput.type = 'text';
            wrapper.appendChild(innerInput);
            addTarget(wrapper);
            await createComponent({ labelFor: targetId, onActionMethodID: preventingHandler(vi.fn()) });
            getInnerLabel().click();
            expect(document.activeElement).toBe(innerInput);
        });

        it('should not prevent mousedown nor focus another element when labelFor is not set', async () => {
            const textInput = createTextInput();
            const focusSpy = vi.spyOn(textInput, 'focus');
            const actionSpy = vi.fn();
            await createComponent({ onActionMethodID: preventingHandler(actionSpy) });
            const span = getOuterSpan();
            const event = dispatchMouseDown(span);
            span.click();
            expect(actionSpy).toHaveBeenCalledTimes(1);
            expect(event.defaultPrevented).toBe(false);
            expect(focusSpy).not.toHaveBeenCalled();
            expect(document.activeElement).not.toBe(textInput);
        });

        it('should not prevent mousedown when labelFor is set without any handler', async () => {
            createTextInput();
            await createComponent({ labelFor: targetId });
            const event = dispatchMouseDown(getInnerLabel());
            expect(event.defaultPrevented).toBe(false);
        });

        it('should fire onRightClick and prevent mousedown when labelFor is set with only a right click handler', async () => {
            createTextInput();
            const rightClickSpy = vi.fn();
            await createComponent({ labelFor: targetId, onRightClickMethodID: preventingHandler(rightClickSpy) });
            const label = getInnerLabel();
            const mouseDown = dispatchMouseDown(label);
            label.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
            expect(rightClickSpy).toHaveBeenCalledTimes(1);
            expect(mouseDown.defaultPrevented).toBe(true);
        });
    });
});
