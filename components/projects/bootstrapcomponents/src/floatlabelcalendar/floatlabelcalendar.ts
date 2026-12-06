
import { Component, ChangeDetectionStrategy, SimpleChanges, SimpleChange, input, model } from '@angular/core';
import { ServoyBootstrapCalendar } from '../calendar/calendar';
import { ServoyPublicModule } from '@servoy/public';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'bootstrapcomponents-floatlabelcalendar',
    templateUrl: './floatlabelcalendar.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [ServoyPublicModule, FormsModule]
})
export class ServoyFloatLabelBootstrapCalendar extends ServoyBootstrapCalendar {

 	readonly floatLabelText = input<string | undefined>(undefined);
 	readonly errorMessage = input<string | undefined>(undefined);
    readonly errorShow = model<boolean>();
    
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
					nativeElement.querySelector('input')!.classList.add('bts-floatlabelcalendar-input-invalid');
					this.errorShow.set(true);
				} else {
					nativeElement.querySelector('input')!.classList.remove('bts-floatlabelcalendar-input-invalid');
					this.errorShow.set(false);
				}	
			}			
		}
	}

}
