import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PreventTextSelectionDirective } from './prevent-text-selection.directive';

@Component({
    template: '<div appPreventTextSelection [appPreventTextSelection]="isActive"></div>',
    standalone: false,
})
class TestComponent {
    isActive: boolean = true;
}

describe('PreventTextSelectionDirective', () => {
    let component: TestComponent;
    let fixture: ComponentFixture<TestComponent>;
    let divElement: HTMLElement;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [PreventTextSelectionDirective],
            declarations: [TestComponent],
        });

        fixture = TestBed.createComponent(TestComponent);
        component = fixture.componentInstance;
        divElement = fixture.nativeElement.querySelector('div');
        fixture.detectChanges();
    });

    it('should prevent text selection when isActive is true', () => {
        const event = new Event('selectstart');
        spyOn(event, 'preventDefault');

        divElement.dispatchEvent(event);

        expect(event.preventDefault).toHaveBeenCalled();
    });

    it('should not prevent text selection when isActive is false', () => {
        component.isActive = false;
        fixture.detectChanges();

        const event = new Event('selectstart');
        spyOn(event, 'preventDefault');

        divElement.dispatchEvent(event);

        expect(event.preventDefault).not.toHaveBeenCalled();
    });
});
