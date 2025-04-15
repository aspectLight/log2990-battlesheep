/* eslint-disable @typescript-eslint/no-explicit-any */
import { provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DiceTypeOverview } from '@app/enums/game.enum';
import { DiceComponent } from './dice.component';

// Constants
const CIRCLE_COUNT_1 = 4;
const CIRCLE_COUNT_2 = 6;
fdescribe('DiceComponent', () => {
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

    it('should have DiceTypeOverview enum available', () => {
        expect(component.diceTypeOverview).toBe(DiceTypeOverview);
    });

    it('should default to D4 type', () => {
        expect(component.type()).toBe(DiceTypeOverview.D4);
    });

    it('should render D4 when type is D4', () => {
        fixture = TestBed.createComponent(DiceComponent);
        component = fixture.componentInstance;

        Object.defineProperty(component, 'type', {
            get: () => () => DiceTypeOverview.D4,
        });

        fixture.detectChanges();

        const svg = fixture.nativeElement.querySelector('svg');
        expect(svg.classList.contains('dice--d4')).toBeTrue();
        expect(svg.classList.contains('dice--d6')).toBeFalse();

        const path = svg.querySelector('path');
        expect(path).toBeTruthy();
        expect(path.getAttribute('d')).toBe('M12 2L2 22h20L12 2z');

        const circles = svg.querySelectorAll('circle');
        expect(circles.length).toBe(CIRCLE_COUNT_1);
    });

    it('should render D6 when type is D6', () => {
        fixture = TestBed.createComponent(DiceComponent);
        component = fixture.componentInstance;

        Object.defineProperty(component, 'type', {
            get: () => () => DiceTypeOverview.D6,
        });

        fixture.detectChanges();

        const svg = fixture.nativeElement.querySelector('svg');
        expect(svg.classList.contains('dice--d6')).toBeTrue();
        expect(svg.classList.contains('dice--d4')).toBeFalse();

        const rect = svg.querySelector('rect');
        expect(rect).toBeTruthy();
        expect(rect.getAttribute('x')).toBe('2');
        expect(rect.getAttribute('y')).toBe('2');
        expect(rect.getAttribute('width')).toBe('20');
        expect(rect.getAttribute('height')).toBe('20');

        const circles = svg.querySelectorAll('circle');
        expect(circles.length).toBe(CIRCLE_COUNT_2);
    });

    it('should have correct SVG attributes', () => {
        const svg = fixture.nativeElement.querySelector('svg');
        expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
        expect(svg.getAttribute('width')).toBe('16');
        expect(svg.getAttribute('height')).toBe('16');
    });

    it('should have correct D4 styling', () => {
        fixture = TestBed.createComponent(DiceComponent);
        component = fixture.componentInstance;

        Object.defineProperty(component, 'type', {
            get: () => () => DiceTypeOverview.D4,
        });

        fixture.detectChanges();

        const path = fixture.nativeElement.querySelector('path');
        expect(path.getAttribute('fill')).toBe('#6c757d');
        expect(path.getAttribute('stroke')).toBe('rgba(0,0,0,0.1)');
        expect(path.getAttribute('stroke-width')).toBe('1');
    });

    it('should have correct D6 styling', () => {
        fixture = TestBed.createComponent(DiceComponent);
        component = fixture.componentInstance;

        Object.defineProperty(component, 'type', {
            get: () => () => DiceTypeOverview.D6,
        });

        fixture.detectChanges();

        const rect = fixture.nativeElement.querySelector('rect');
        expect(rect.getAttribute('fill')).toBe('#e67e22');
        expect(rect.getAttribute('stroke')).toBe('rgba(0,0,0,0.1)');
        expect(rect.getAttribute('stroke-width')).toBe('1');
    });

    it('should have white dots on both dice types', () => {
        fixture = TestBed.createComponent(DiceComponent);
        component = fixture.componentInstance;

        Object.defineProperty(component, 'type', {
            get: () => () => DiceTypeOverview.D4,
        });

        fixture.detectChanges();

        const d4Circles = fixture.nativeElement.querySelectorAll('circle');
        d4Circles.forEach((circle: Element) => {
            expect(circle.getAttribute('fill')).toBe('white');
        });

        fixture = TestBed.createComponent(DiceComponent);
        component = fixture.componentInstance;

        Object.defineProperty(component, 'type', {
            get: () => () => DiceTypeOverview.D6,
        });

        fixture.detectChanges();

        const d6Circles = fixture.nativeElement.querySelectorAll('circle');
        d6Circles.forEach((circle: Element) => {
            expect(circle.getAttribute('fill')).toBe('white');
        });
    });
});
