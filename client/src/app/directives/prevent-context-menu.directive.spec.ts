import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PreventContextMenuDirective } from './prevent-context-menu.directive';

@Component({
    template: '<div appPreventContextMenu [appPreventContextMenu]="isActive"></div>',
    standalone: false,
})
class TestComponent {
    isActive: boolean = true;
}

describe('PreventContextMenuDirective', () => {
    let component: TestComponent;
    let fixture: ComponentFixture<TestComponent>;
    let divElement: HTMLElement;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [PreventContextMenuDirective],
            declarations: [TestComponent],
        });

        fixture = TestBed.createComponent(TestComponent);
        component = fixture.componentInstance;
        divElement = fixture.nativeElement.querySelector('div');
        fixture.detectChanges();
    });

    it('should prevent context menu when isActive is true', () => {
        const event = new MouseEvent('contextmenu');
        spyOn(event, 'preventDefault');

        divElement.dispatchEvent(event);

        expect(event.preventDefault).toHaveBeenCalled();
    });

    it('should not prevent context menu when isActive is false', () => {
        component.isActive = false;
        fixture.detectChanges();

        const event = new MouseEvent('contextmenu');
        spyOn(event, 'preventDefault');

        divElement.dispatchEvent(event);

        expect(event.preventDefault).not.toHaveBeenCalled();
    });
});
