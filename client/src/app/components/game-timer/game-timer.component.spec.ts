import { Signal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TIME_ADJUSTMENT_SECONDS, TIME_FORMAT } from '@app/constants/game-state.constants';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { GameTimerComponent } from './game-timer.component';

// Test constants
const TEST_VALUES = {
    singleDigitSeconds: 5,
    doubleDigitMinutes: 10,
    arbSecondsForPauseTest: 123,
    timeInSecondsForDisplay: 75, // 1:15
    secondsLessThanSixty: 45,
    smallSingleDigitSeconds: 9,
} as const;

fdescribe('GameTimerComponent', () => {
    let component: GameTimerComponent;
    let fixture: ComponentFixture<GameTimerComponent>;
    let mockGameStateService: jasmine.SpyObj<GameStateService>;
    let timerSignal: { set: (value: number) => void };
    let pausedSignal: { set: (value: boolean) => void };

    beforeEach(() => {
        timerSignal = signal(0);
        pausedSignal = signal(false);

        mockGameStateService = jasmine.createSpyObj('GameStateService', [], {
            timer: timerSignal as unknown as Signal<number>,
            isTimerPaused: pausedSignal as unknown as Signal<boolean>,
        });

        TestBed.configureTestingModule({
            imports: [GameTimerComponent],
            providers: [{ provide: GameStateService, useValue: mockGameStateService }],
        });

        fixture = TestBed.createComponent(GameTimerComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should format time as 00:00 when timer is 0', () => {
        timerSignal.set(0);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('00:00');
    });

    it('should format time correctly for seconds less than 60', () => {
        // Adding TIME_ADJUSTMENT_SECONDS to account for the adjustment in the component
        const testSeconds = TEST_VALUES.secondsLessThanSixty + TIME_ADJUSTMENT_SECONDS;
        timerSignal.set(testSeconds);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('00:45');
    });

    it('should format time correctly for minutes and seconds', () => {
        // Adding TIME_ADJUSTMENT_SECONDS to account for the adjustment in the component
        const testSeconds = TIME_FORMAT.secondsInMinute * 2 + TEST_VALUES.singleDigitSeconds + TIME_ADJUSTMENT_SECONDS;
        timerSignal.set(testSeconds);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('02:05');
    });

    it('should format time correctly for single-digit minutes and seconds', () => {
        // Adding TIME_ADJUSTMENT_SECONDS to account for the adjustment in the component
        const testSeconds = TIME_FORMAT.secondsInMinute + TEST_VALUES.singleDigitSeconds + TIME_ADJUSTMENT_SECONDS;
        timerSignal.set(testSeconds);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('01:05');
    });

    it('should format time correctly for double-digit minutes', () => {
        // Adding TIME_ADJUSTMENT_SECONDS to account for the adjustment in the component
        const testSeconds = TIME_FORMAT.secondsInMinute * TEST_VALUES.doubleDigitMinutes + TEST_VALUES.singleDigitSeconds + TIME_ADJUSTMENT_SECONDS;
        timerSignal.set(testSeconds);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('10:05');
    });

    it('should return default display when timer is undefined', () => {
        // Créer un mock du service avec un timer qui retourne undefined
        const undefinedTimerService = jasmine.createSpyObj('GameStateService', [], {
            timer: (() => undefined) as unknown as Signal<number>,
            isTimerPaused: pausedSignal as unknown as Signal<boolean>,
        });

        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            imports: [GameTimerComponent],
            providers: [{ provide: GameStateService, useValue: undefinedTimerService }],
        });

        const undefinedFixture = TestBed.createComponent(GameTimerComponent);
        const undefinedComponent = undefinedFixture.componentInstance;
        undefinedFixture.detectChanges();

        expect(undefinedComponent.formattedTime()).toBe(TIME_FORMAT.defaultDisplay);
    });

    it('should return default display when timer is null', () => {
        // Créer un mock du service avec un timer qui retourne null
        const nullTimerService = jasmine.createSpyObj('GameStateService', [], {
            timer: (() => null) as unknown as Signal<number>,
            isTimerPaused: pausedSignal as unknown as Signal<boolean>,
        });

        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            imports: [GameTimerComponent],
            providers: [{ provide: GameStateService, useValue: nullTimerService }],
        });

        const nullFixture = TestBed.createComponent(GameTimerComponent);
        const nullComponent = nullFixture.componentInstance;
        nullFixture.detectChanges();

        expect(nullComponent.formattedTime()).toBe(TIME_FORMAT.defaultDisplay);
    });

    it('should pad minutes with leading zeros', () => {
        // Adding TIME_ADJUSTMENT_SECONDS to account for the adjustment in the component
        const testSeconds = TIME_FORMAT.secondsInMinute + TIME_ADJUSTMENT_SECONDS;
        timerSignal.set(testSeconds);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('01:00');
    });

    it('should pad seconds with leading zeros', () => {
        // Adding TIME_ADJUSTMENT_SECONDS to account for the adjustment in the component
        const singleDigitSeconds = TEST_VALUES.smallSingleDigitSeconds + TIME_ADJUSTMENT_SECONDS;
        timerSignal.set(singleDigitSeconds);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('00:09');
    });

    describe('timer paused state', () => {
        it('should show "--:--" when timer is paused', () => {
            // Set paused state to true
            pausedSignal.set(true);
            timerSignal.set(TEST_VALUES.arbSecondsForPauseTest); // Some non-zero value
            fixture.detectChanges();

            // Verify it shows the paused placeholder regardless of timer value
            expect(component.formattedTime()).toBe('--:--');
        });

        it('should correctly reflect the paused state from GameStateService', () => {
            // Initial state (not paused)
            expect(component.isTimerPaused()).toBeFalse();

            // Set to paused
            pausedSignal.set(true);
            fixture.detectChanges();
            expect(component.isTimerPaused()).toBeTrue();

            // Set back to not paused
            pausedSignal.set(false);
            fixture.detectChanges();
            expect(component.isTimerPaused()).toBeFalse();
        });

        it('should update display when pause state changes', () => {
            // Set initial state (not paused, showing timer)
            // Adding TIME_ADJUSTMENT_SECONDS to account for the adjustment in the component
            timerSignal.set(TEST_VALUES.timeInSecondsForDisplay + TIME_ADJUSTMENT_SECONDS); // 1:15
            pausedSignal.set(false);
            fixture.detectChanges();
            expect(component.formattedTime()).toBe('01:15');

            // Change to paused
            pausedSignal.set(true);
            fixture.detectChanges();
            expect(component.formattedTime()).toBe('--:--');

            // Change back to not paused
            pausedSignal.set(false);
            fixture.detectChanges();
            expect(component.formattedTime()).toBe('01:15');
        });
    });
});
