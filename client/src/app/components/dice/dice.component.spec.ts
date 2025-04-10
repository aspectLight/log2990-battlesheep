/* eslint-disable @typescript-eslint/no-explicit-any */
/* import { Component, provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DiceTypeOverview } from '@app/enums/game.enum';
import { DiceComponent } from './dice.component';

// Test host component to test the input binding
@Component({
    template: '<app-dice [type]="diceType"></app-dice>',
    imports: [DiceComponent],
    standalone: true,
})
class TestHostComponent {
    diceType = DiceTypeOverview.D4;
}

fdescribe('DiceComponent', () => {
    describe('Direct Component Tests', () => {
        let component: DiceComponent;
        let fixture: ComponentFixture<DiceComponent>;

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [DiceComponent],
                providers: [provideZoneChangeDetection({ eventCoalescing: false })],
            }).compileComponents();

            fixture = TestBed.createComponent(DiceComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();
        });

        it('should create', () => {
            expect(component).toBeTruthy();
        });

        it('should have diceTypeOverview property', () => {
            expect(component.diceTypeOverview).toBe(DiceTypeOverview);
        });

        it('should have default type of D4', () => {
            expect(component.type()).toBe(DiceTypeOverview.D4);
        });

        it('should render D4 dice with correct class and elements', () => {
            // D4 is default, so no need to set it

            // Check SVG element has correct class
            const svg = fixture.debugElement.query(By.css('svg'));
            expect(svg.nativeElement.classList.contains('dice')).toBeTrue();
            expect(svg.nativeElement.classList.contains('dice--d4')).toBeTrue();

            // Check the path and circles are rendered for D4
            const path = fixture.debugElement.query(By.css('path'));
            expect(path).toBeTruthy();

            const circles = fixture.debugElement.queryAll(By.css('circle'));
            expect(circles.length).toBe(4); // D4 has 4 circles in the SVG
        });

        it('should not render D6 dice when type is D4', () => {
            // D4 is default
            const rect = fixture.debugElement.query(By.css('rect'));
            expect(rect).toBeNull();
        });
    });

    describe('With Test Host Component', () => {
        let component: TestHostComponent;
        let fixture: ComponentFixture<TestHostComponent>;
        let diceElement: DiceComponent;

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [TestHostComponent],
                providers: [provideZoneChangeDetection({ eventCoalescing: false })],
            }).compileComponents();

            fixture = TestBed.createComponent(TestHostComponent);
            component = fixture.componentInstance;

            const diceDebugElement = fixture.debugElement.query(By.directive(DiceComponent));
            diceElement = diceDebugElement.componentInstance;

            fixture.detectChanges();
        });

        it('should create test host', () => {
            expect(component).toBeTruthy();
        });

        it('should pass D4 type input from host to dice component', () => {
            component.diceType = DiceTypeOverview.D4;
            fixture.detectChanges();

            expect(diceElement.type()).toBe(DiceTypeOverview.D4);

            // Check correct SVG classes
            const svg = fixture.debugElement.query(By.css('svg'));
            expect(svg.nativeElement.classList.contains('dice--d4')).toBeTrue();
        });

        it('should pass D6 type input from host to dice component', () => {
            component.diceType = DiceTypeOverview.D6;
            fixture.detectChanges();

            expect(diceElement.type()).toBe(DiceTypeOverview.D6);

            // Check correct SVG classes
            const svg = fixture.debugElement.query(By.css('svg'));
            expect(svg.nativeElement.classList.contains('dice--d6')).toBeTrue();

            // Check D6 elements are rendered
            const rect = fixture.debugElement.query(By.css('rect'));
            expect(rect).toBeTruthy();

            const circles = fixture.debugElement.queryAll(By.css('circle'));
            expect(circles.length).toBe(6); // D6 has 6 circles in the SVG
        });

        it('should not render D4 elements when type is D6', () => {
            component.diceType = DiceTypeOverview.D6;
            fixture.detectChanges();

            // D4 path should not be present
            const path = fixture.debugElement.query(By.css('path'));
            expect(path).toBeNull();
        });

        it('should handle changes to input binding', () => {
            // Start with D4
            component.diceType = DiceTypeOverview.D4;
            fixture.detectChanges();

            expect(diceElement.type()).toBe(DiceTypeOverview.D4);

            // Change to D6
            component.diceType = DiceTypeOverview.D6;
            fixture.detectChanges();

            expect(diceElement.type()).toBe(DiceTypeOverview.D6);

            // Change back to D4
            component.diceType = DiceTypeOverview.D4;
            fixture.detectChanges();

            expect(diceElement.type()).toBe(DiceTypeOverview.D4);
        });

        it('should handle None dice type', () => {
            component.diceType = DiceTypeOverview.None;
            fixture.detectChanges();

            expect(diceElement.type()).toBe(DiceTypeOverview.None);

            // Check that neither D4 nor D6 is rendered
            const svg = fixture.debugElement.query(By.css('svg'));
            expect(svg.nativeElement.classList.contains('dice--d4')).toBeFalse();
            expect(svg.nativeElement.classList.contains('dice--d6')).toBeFalse();

            const path = fixture.debugElement.query(By.css('path'));
            expect(path).toBeNull();

            const rect = fixture.debugElement.query(By.css('rect'));
            expect(rect).toBeNull();
        });

        it('should handle Unknown dice type', () => {
            component.diceType = DiceTypeOverview.Unknown;
            fixture.detectChanges();

            expect(diceElement.type()).toBe(DiceTypeOverview.Unknown);

            // Check that neither D4 nor D6 is rendered
            const svg = fixture.debugElement.query(By.css('svg'));
            expect(svg.nativeElement.classList.contains('dice--d4')).toBeFalse();
            expect(svg.nativeElement.classList.contains('dice--d6')).toBeFalse();
        });
    });
});
*/
