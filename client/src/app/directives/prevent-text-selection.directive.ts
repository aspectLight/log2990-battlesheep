import { Directive, HostListener, Input } from '@angular/core';

@Directive({
    selector: '[appPreventTextSelection]',
})
export class PreventTextSelectionDirective {
    @Input('appPreventTextSelection') isActive: boolean = true;

    @HostListener('selectstart', ['$event'])
    onSelectStart(event: Event): void {
        if (this.isActive) {
            event.preventDefault();
        }
    }
}
