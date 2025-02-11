import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PreventDragDirective } from './prevent-drag.directive';

@Component({
    template: '<div appPreventDrag [appPreventDrag]="isActive"></div>',
    standalone: false,
})
class TestComponent {
    isActive: boolean = true;
}

describe('PreventDragDirective', () => {
    let component: TestComponent;
    let fixture: ComponentFixture<TestComponent>;
    let divElement: HTMLElement;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [PreventDragDirective],
            declarations: [TestComponent],
        });

        fixture = TestBed.createComponent(TestComponent);
        component = fixture.componentInstance;
        divElement = fixture.nativeElement.querySelector('div');
        fixture.detectChanges();
    });

    it('should prevent dragstart when isActive is true', () => {
        const event = new DragEvent('dragstart');
        spyOn(event, 'preventDefault');

        divElement.dispatchEvent(event);

        expect(event.preventDefault).toHaveBeenCalled();
    });

    it('should not prevent dragstart when isActive is false', () => {
        component.isActive = false;
        fixture.detectChanges();

        const event = new DragEvent('dragstart');
        spyOn(event, 'preventDefault');

        divElement.dispatchEvent(event);

        expect(event.preventDefault).not.toHaveBeenCalled();
    });
});
