import { Component, provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CONFETTI_PIECE_COUNT } from '@app/constants/confetti.constants';
import { ConfettiComponent } from './confetti.component';

// Create a test host component
@Component({
    template: '<app-confetti [active]="isActive"></app-confetti>',
    imports: [ConfettiComponent],
    standalone: true,
})
class TestHostComponent {
    isActive = false;
}

fdescribe('ConfettiComponent', () => {
    let component: ConfettiComponent;
    let fixture: ComponentFixture<ConfettiComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ConfettiComponent],
            providers: [provideZoneChangeDetection({ eventCoalescing: false })],
        }).compileComponents();

        fixture = TestBed.createComponent(ConfettiComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize with active input as false', () => {
        expect(component.active()).toBe(false);
    });

    it('should generate the correct number of confetti pieces on initialization', () => {
        expect(component.confettiPieces.length).toBe(CONFETTI_PIECE_COUNT);
    });

    it('should fill confetti pieces array with sequential indices', () => {
        // Check that array contains sequential numbers from 0 to CONFETTI_PIECE_COUNT-1
        for (let i = 0; i < CONFETTI_PIECE_COUNT; i++) {
            expect(component.confettiPieces).toContain(i);
        }
    });

    it('should not display confetti when active is false', () => {
        // Default value of active is false
        fixture.detectChanges();

        // Verify no confetti is displayed
        const confettiWrapper = fixture.nativeElement.querySelector('.confetti-wrapper');
        expect(confettiWrapper).toBeNull();
    });

    it('should initialize confetti pieces during ngOnInit', () => {
        // Clear the confetti pieces array
        component.confettiPieces = [];
        expect(component.confettiPieces.length).toBe(0);

        // Call ngOnInit
        component.ngOnInit();

        // Verify that confetti pieces were generated
        expect(component.confettiPieces.length).toBe(CONFETTI_PIECE_COUNT);
    });
});

fdescribe('ConfettiComponent with TestHost', () => {
    let hostComponent: TestHostComponent;
    let hostFixture: ComponentFixture<TestHostComponent>;
    let confettiElement: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TestHostComponent],
            providers: [provideZoneChangeDetection({ eventCoalescing: false })],
        }).compileComponents();

        hostFixture = TestBed.createComponent(TestHostComponent);
        hostComponent = hostFixture.componentInstance;
        hostFixture.detectChanges();
        confettiElement = hostFixture.nativeElement.querySelector('app-confetti');
    });

    it('should not show confetti when active is false', () => {
        hostComponent.isActive = false;
        hostFixture.detectChanges();

        const confettiWrapper = confettiElement.querySelector('.confetti-wrapper');
        expect(confettiWrapper).toBeNull();
    });

    it('should show confetti when active is true', () => {
        hostComponent.isActive = true;
        hostFixture.detectChanges();

        const confettiWrapper = confettiElement.querySelector('.confetti-wrapper');
        expect(confettiWrapper).not.toBeNull();

        const confettiPieces = confettiElement.querySelectorAll('.confetti-piece');
        expect(confettiPieces.length).toBe(CONFETTI_PIECE_COUNT);
    });
});
