/* import { Signal, provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TIME_FORMAT } from '@app/constants/game-state.constants';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { GameTimerComponent } from './game-timer.component';

// Test constants
const TEST_VALUES = {
    singleDigitSeconds: 5,
    doubleDigitMinutes: 10,
    timerPauseTest: 120,
} as const;

fdescribe('GameTimerComponent', () => {
    let component: GameTimerComponent;
    let fixture: ComponentFixture<GameTimerComponent>;
    let mockGameStateService: jasmine.SpyObj<GameStateService>;
    let timerSignal: { set: (value: number) => void };
    let isPausedSignal: { set: (value: boolean) => void };

    beforeEach(() => {
        timerSignal = signal(0);
        isPausedSignal = signal(false);

        mockGameStateService = jasmine.createSpyObj('GameStateService', [], {
            timer: timerSignal as unknown as Signal<number>,
            isTimerPaused: isPausedSignal as unknown as Signal<boolean>,
        });

        TestBed.configureTestingModule({
            imports: [GameTimerComponent],
            providers: [{ provide: GameStateService, useValue: mockGameStateService }, provideZoneChangeDetection({ eventCoalescing: false })],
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
        const testSeconds = 45;
        timerSignal.set(testSeconds);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('00:45');
    });

    it('should format time correctly for minutes and seconds', () => {
        const testSeconds = TIME_FORMAT.secondsInMinute * 2 + TEST_VALUES.singleDigitSeconds; // 2 minutes and 5 seconds
        timerSignal.set(testSeconds);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('02:05');
    });

    it('should format time correctly for single-digit minutes and seconds', () => {
        const testSeconds = TIME_FORMAT.secondsInMinute + TEST_VALUES.singleDigitSeconds; // 1 minute and 5 seconds
        timerSignal.set(testSeconds);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('01:05');
    });

    it('should format time correctly for double-digit minutes', () => {
        const testSeconds = TIME_FORMAT.secondsInMinute * TEST_VALUES.doubleDigitMinutes + TEST_VALUES.singleDigitSeconds; // 10 minutes and 5 seconds
        timerSignal.set(testSeconds);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('10:05');
    });

    it('should return default display when timer is undefined', () => {
        // Créer un mock du service avec un timer qui retourne undefined
        const undefinedTimerService = jasmine.createSpyObj('GameStateService', [], {
            timer: (() => undefined) as unknown as Signal<number>,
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
        const testSeconds = TIME_FORMAT.secondsInMinute; // 1 minute
        timerSignal.set(testSeconds);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('01:00');
    });

    it('should pad seconds with leading zeros', () => {
        const singleDigitSeconds = 9; // Single digit that needs padding
        timerSignal.set(singleDigitSeconds);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('00:09');
    });

    it('should display --:-- when timer is paused', () => {
        // Set the timer to a value to ensure it's not returning the default format
        timerSignal.set(TEST_VALUES.timerPauseTest);

        // Pause the timer
        isPausedSignal.set(true);
        fixture.detectChanges();

        expect(component.formattedTime()).toBe('--:--');
    });
});
*/
