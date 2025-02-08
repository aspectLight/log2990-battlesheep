import { Directive, HostListener, Input } from '@angular/core';

@Directive({
    selector: '[appPreventZoom]',
})
export class PreventZoomDirective {
    @Input('appPreventZoom') isActive: boolean = true;

    @HostListener('wheel', ['$event'])
    onWheel(event: WheelEvent): void {
        if (this.isActive && event.ctrlKey) {
            event.preventDefault();
        }
    }
}
