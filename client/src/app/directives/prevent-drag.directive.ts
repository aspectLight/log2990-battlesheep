import { Directive, HostListener, Input } from '@angular/core';

@Directive({
    selector: '[appPreventDrag]',
})
export class PreventDragDirective {
    @Input('appPreventDrag') isActive: boolean = true;

    @HostListener('dragstart', ['$event'])
    onDragStart(event: DragEvent): void {
        if (this.isActive) {
            event.preventDefault();
        }
    }
}
