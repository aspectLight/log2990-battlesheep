/* eslint-disable @typescript-eslint/no-explicit-any */
import { provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DebugModeSocketService } from '@app/services/debug-mode-socket/debug-mode-socket.service';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { of } from 'rxjs';
import { DebugModeIndicatorComponent } from './debug-mode-indicator.component';

fdescribe('DebugModeIndicatorComponent', () => {
    let component: DebugModeIndicatorComponent;
    let fixture: ComponentFixture<DebugModeIndicatorComponent>;
    let debugModeService: DebugModeStateService;

    beforeEach(async () => {
        // Create a mock of the DebugModeStateService with signal properties
        const mockDebugModeStateService = {
            isDebugModeEnabled: signal(false),
            canToggleDebugMode: signal(false),
        };

        const gameStateSpy = jasmine.createSpyObj('GameStateService', ['myPlayerId', 'adminId', 'sessionId']);
        const debugModeSocketSpy = jasmine.createSpyObj('DebugModeSocketService', ['onDebugModeChanged']);

        gameStateSpy.myPlayerId.and.returnValue('player1');
        gameStateSpy.adminId.and.returnValue('admin1');
        gameStateSpy.sessionId.and.returnValue('session1');
        debugModeSocketSpy.onDebugModeChanged.and.returnValue(of({ debugModeEnabled: false }));

        await TestBed.configureTestingModule({
            imports: [DebugModeIndicatorComponent],
            providers: [
                { provide: DebugModeStateService, useValue: mockDebugModeStateService },
                { provide: GameStateService, useValue: gameStateSpy },
                { provide: DebugModeSocketService, useValue: debugModeSocketSpy },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        debugModeService = TestBed.inject(DebugModeStateService);
    });

    beforeEach(() => {
        fixture = TestBed.createComponent(DebugModeIndicatorComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should not display debug mode indicator when debug mode is disabled', () => {
        (debugModeService.isDebugModeEnabled as any).set(false);
        fixture.detectChanges();

        const debugIndicator = fixture.nativeElement.querySelector('.debug-mode-indicator');
        expect(debugIndicator).toBeNull();
    });

    it('should display debug mode indicator when debug mode is enabled', () => {
        (debugModeService.isDebugModeEnabled as any).set(true);
        fixture.detectChanges();

        const debugIndicator = fixture.nativeElement.querySelector('.debug-mode-indicator');
        expect(debugIndicator).toBeTruthy();
    });

    it('should display "MODE DEBUG ACTIVÉ" text when debug mode is enabled', () => {
        (debugModeService.isDebugModeEnabled as any).set(true);
        fixture.detectChanges();

        const debugText = fixture.nativeElement.querySelector('.debug-mode-text');
        expect(debugText.textContent.trim()).toBe('MODE DEBUG ACTIVÉ');
    });

    it('should display "D pour désactiver" when user can toggle debug mode', () => {
        (debugModeService.isDebugModeEnabled as any).set(true);
        (debugModeService.canToggleDebugMode as any).set(true);
        fixture.detectChanges();

        const debugHint = fixture.nativeElement.querySelector('.debug-mode-hint');
        expect(debugHint.textContent.trim()).toBe('D pour désactiver');
    });

    it('should display "Réservé à l\'admin" when user cannot toggle debug mode', () => {
        (debugModeService.isDebugModeEnabled as any).set(true);
        (debugModeService.canToggleDebugMode as any).set(false);
        fixture.detectChanges();

        const debugHint = fixture.nativeElement.querySelector('.debug-mode-hint');
        expect(debugHint.textContent.trim()).toBe("Réservé à l'admin");
    });

    it('should have correct ARIA live region attribute', () => {
        (debugModeService.isDebugModeEnabled as any).set(true);
        fixture.detectChanges();

        const debugIndicator = fixture.nativeElement.querySelector('.debug-mode-indicator');
        expect(debugIndicator.getAttribute('aria-live')).toBe('polite');
    });
});
