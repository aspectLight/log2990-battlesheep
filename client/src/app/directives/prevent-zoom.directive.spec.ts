import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PreventZoomDirective } from './prevent-zoom.directive';

@Component({
    template: `<div appPreventZoom [appPreventZoom]="isActive"></div>`,
    standalone: false,
})
class TestComponent {
    isActive: boolean = true;
}

describe('PreventZoomDirective', () => {
    let component: TestComponent;
    let fixture: ComponentFixture<TestComponent>;
    let divElement: HTMLElement;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [PreventZoomDirective],
            declarations: [TestComponent],
        });

        fixture = TestBed.createComponent(TestComponent);
        component = fixture.componentInstance;
        divElement = fixture.nativeElement.querySelector('div');
        fixture.detectChanges();
    });

    it('should prevent zoom on wheel event when isActive is true and ctrlKey is pressed', () => {
        const event = new WheelEvent('wheel', { ctrlKey: true });
        spyOn(event, 'preventDefault');

        divElement.dispatchEvent(event);

        expect(event.preventDefault).toHaveBeenCalled();
    });

    it('should not prevent zoom on wheel event when isActive is false', () => {
        component.isActive = false;
        fixture.detectChanges();

        const event = new WheelEvent('wheel', { ctrlKey: true });
        spyOn(event, 'preventDefault');

        divElement.dispatchEvent(event);

        expect(event.preventDefault).not.toHaveBeenCalled();
    });
});
