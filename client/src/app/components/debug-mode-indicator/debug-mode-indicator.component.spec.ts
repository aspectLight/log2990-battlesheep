/* eslint-disable @typescript-eslint/no-explicit-any */
/* import { provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { DebugModeIndicatorComponent } from './debug-mode-indicator.component';

fdescribe('DebugModeIndicatorComponent', () => {
    let component: DebugModeIndicatorComponent;
    let fixture: ComponentFixture<DebugModeIndicatorComponent>;
    let mockDebugModeStateService: jasmine.SpyObj<DebugModeStateService>;

    beforeEach(async () => {
        // Create a mock of the DebugModeStateService with signal properties
        mockDebugModeStateService = jasmine.createSpyObj('DebugModeStateService', [], {
            isDebugModeEnabled: signal(false),
            canToggleDebugMode: signal(false),
        });

        await TestBed.configureTestingModule({
            imports: [DebugModeIndicatorComponent],
            providers: [
                { provide: DebugModeStateService, useValue: mockDebugModeStateService },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(DebugModeIndicatorComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should not display debug indicator when debug mode is disabled', () => {
        (mockDebugModeStateService.isDebugModeEnabled as any).set(false);
        fixture.detectChanges();

        const indicator = fixture.debugElement.query(By.css('.debug-mode-indicator'));
        expect(indicator).toBeNull();
    });

    it('should display debug indicator when debug mode is enabled', () => {
        (mockDebugModeStateService.isDebugModeEnabled as any).set(true);
        fixture.detectChanges();

        const indicator = fixture.debugElement.query(By.css('.debug-mode-indicator'));
        expect(indicator).not.toBeNull();
    });

    it('should show message indicating user can toggle debug mode', () => {
        (mockDebugModeStateService.isDebugModeEnabled as any).set(true);
        (mockDebugModeStateService.canToggleDebugMode as any).set(true);
        fixture.detectChanges();

        const toggleHint = fixture.debugElement.query(By.css('.debug-mode-hint'));
        expect(toggleHint.nativeElement.textContent).toContain('Appuyez sur D pour désactiver');
    });

    it('should show message indicating only admin can toggle debug mode', () => {
        (mockDebugModeStateService.isDebugModeEnabled as any).set(true);
        (mockDebugModeStateService.canToggleDebugMode as any).set(false);
        fixture.detectChanges();

        const toggleHint = fixture.debugElement.query(By.css('.debug-mode-hint'));
        expect(toggleHint.nativeElement.textContent).toContain("Seul l'administrateur peut désactiver le mode debug");
    });

    it('should always show the debug mode enabled text', () => {
        (mockDebugModeStateService.isDebugModeEnabled as any).set(true);
        fixture.detectChanges();

        const debugText = fixture.debugElement.query(By.css('.debug-mode-text'));
        expect(debugText.nativeElement.textContent).toBe('MODE DEBUG ACTIVÉ');
    });

    it('should properly initialize with service values', () => {
        (mockDebugModeStateService.isDebugModeEnabled as any).set(true);
        (mockDebugModeStateService.canToggleDebugMode as any).set(true);

        // Re-create the component to test initialization
        fixture = TestBed.createComponent(DebugModeIndicatorComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();

        expect(component.isDebugModeEnabled()).toBeTrue();
        expect(component.canToggleDebugMode()).toBeTrue();
    });

    it('should update view when service signals change', () => {
        // Start with debug mode disabled
        (mockDebugModeStateService.isDebugModeEnabled as any).set(false);
        fixture.detectChanges();

        let indicator = fixture.debugElement.query(By.css('.debug-mode-indicator'));
        expect(indicator).toBeNull();

        // Enable debug mode
        (mockDebugModeStateService.isDebugModeEnabled as any).set(true);
        fixture.detectChanges();

        indicator = fixture.debugElement.query(By.css('.debug-mode-indicator'));
        expect(indicator).not.toBeNull();

        // Start with "admin only" message
        (mockDebugModeStateService.canToggleDebugMode as any).set(false);
        fixture.detectChanges();

        let hint = fixture.debugElement.query(By.css('.debug-mode-hint'));
        expect(hint.nativeElement.textContent).toContain('administrateur');

        // Change to "press D" message
        (mockDebugModeStateService.canToggleDebugMode as any).set(true);
        fixture.detectChanges();

        hint = fixture.debugElement.query(By.css('.debug-mode-hint'));
        expect(hint.nativeElement.textContent).toContain('Appuyez sur D');
    });
});
*/
