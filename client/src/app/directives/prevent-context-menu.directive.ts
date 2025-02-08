import { Directive, HostListener, Input } from '@angular/core';

@Directive({
    selector: '[appPreventContextMenu]',
})
export class PreventContextMenuDirective {
    @Input('appPreventContextMenu') isActive: boolean = true;

    @HostListener('contextmenu', ['$event'])
    onRightClick(event: MouseEvent): void {
        if (this.isActive) {
            event.preventDefault();
        }
    }
}
