
import { Component, ChangeDetectionStrategy, SimpleChanges, SimpleChange, input, model } from '@angular/core';
import { ServoyBootstrapTextarea } from '../textarea/textarea';
import { ServoyPublicModule } from '@servoy/public';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'bootstrapcomponents-floatlabeltextarea',
    templateUrl: './floatlabeltextarea.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [ServoyPublicModule, FormsModule]
})
export class ServoyFloatLabelBootstrapTextarea extends ServoyBootstrapTextarea {
    
    readonly floatLabelText = input<string | undefined>(undefined);
    readonly errorMessage = input<string | undefined>(undefined);
    readonly errorShow = model<boolean>();

    svyOnInit() {
        super.svyOnInit();
    }

    svyOnChanges(changes: SimpleChanges) {
        super.svyOnChanges(changes);
        if (this.servoyApi().isInDesigner()) {
			this.toggleErrorMessage(true);
		}
    }
    
    setPlaceHolderText(_change : SimpleChange){
        // ignore, float label text is the placeholder text
    }
    
    /** set when the error message was shown because onDataChange rejected the value, so only that is undone on a valid change */
    private errorShownByDataChange = false;

    /**
     * onDataChange returned false or a (error) string: besides marking the field invalid (base class),
     * also show the floatlabel errorMessage; a later accepted value hides it again.
     */
    onDataChangeCallback(event: any, returnval: any) {
        super.onDataChangeCallback(event, returnval);
        const rejected = returnval === false || typeof returnval === 'string' || returnval instanceof String;
        if (rejected) {
            this.errorShownByDataChange = true;
            this.toggleErrorMessage(true);
        } else if (this.errorShownByDataChange) {
            this.errorShownByDataChange = false;
            this.toggleErrorMessage(false);
        }
    }
    toggleErrorMessage(show: boolean) {
		if (this.errorMessage()) {
			//designer
			if (this.servoyApi().isInDesigner()) {
				this.errorShow.set(true);
			} else {
				const nativeElement = this.elementRef()!.nativeElement as HTMLElement;
				if (show) {
					nativeElement.classList.add('bts-floatlabeltextarea-input-invalid');
					this.errorShow.set(true);
				} else {
					nativeElement.classList.remove('bts-floatlabeltextarea-input-invalid');
					this.errorShow.set(false);
				}	
			}			
		}
	}

}
