import { Signal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TIME_FORMAT } from '@app/constants/game-state.constants';
import { GameStateService } from '@app/services/game-info.service';
import { GameTimerComponent } from './game-timer.component';

describe('GameTimerComponent', () => {
    let component: GameTimerComponent;
    let fixture: ComponentFixture<GameTimerComponent>;
    let mockGameStateService: jasmine.SpyObj<GameStateService>;
    let timerSignal: { set: (value: number) => void };

    beforeEach(() => {
        timerSignal = signal(0);
        
        mockGameStateService = jasmine.createSpyObj('GameStateService', [], {
            timer: timerSignal as unknown as Signal<number>
        });

        TestBed.configureTestingModule({
            imports: [GameTimerComponent],
            providers: [
                { provide: GameStateService, useValue: mockGameStateService }
            ]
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
        timerSignal.set(45);
        fixture.detectChanges();
        
        expect(component.formattedTime()).toBe('00:45');
    });

    it('should format time correctly for minutes and seconds', () => {
        timerSignal.set(125); // 2 minutes and 5 seconds
        fixture.detectChanges();
        
        expect(component.formattedTime()).toBe('02:05');
    });

    it('should format time correctly for single-digit minutes and seconds', () => {
        timerSignal.set(65); // 1 minute and 5 seconds
        fixture.detectChanges();
        
        expect(component.formattedTime()).toBe('01:05');
    });

    it('should format time correctly for double-digit minutes', () => {
        timerSignal.set(605); // 10 minutes and 5 seconds
        fixture.detectChanges();
        
        expect(component.formattedTime()).toBe('10:05');
    });

    it('should return default display when timer is undefined', () => {
        // Créer un mock du service avec un timer qui retourne undefined
        const undefinedTimerService = jasmine.createSpyObj('GameStateService', [], {
            timer: (() => undefined) as unknown as Signal<number>
        });
        
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            imports: [GameTimerComponent],
            providers: [
                { provide: GameStateService, useValue: undefinedTimerService }
            ]
        });
        
        const undefinedFixture = TestBed.createComponent(GameTimerComponent);
        const undefinedComponent = undefinedFixture.componentInstance;
        undefinedFixture.detectChanges();
        
        expect(undefinedComponent.formattedTime()).toBe(TIME_FORMAT.defaultDisplay);
    });

    it('should return default display when timer is null', () => {
        // Créer un mock du service avec un timer qui retourne null
        const nullTimerService = jasmine.createSpyObj('GameStateService', [], {
            timer: (() => null) as unknown as Signal<number>
        });
        
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            imports: [GameTimerComponent],
            providers: [
                { provide: GameStateService, useValue: nullTimerService }
            ]
        });
        
        const nullFixture = TestBed.createComponent(GameTimerComponent);
        const nullComponent = nullFixture.componentInstance;
        nullFixture.detectChanges();
        
        expect(nullComponent.formattedTime()).toBe(TIME_FORMAT.defaultDisplay);
    });

    it('should pad minutes with leading zeros', () => {
        timerSignal.set(60); // 1 minute
        fixture.detectChanges();
        
        expect(component.formattedTime()).toBe('01:00');
    });

    it('should pad seconds with leading zeros', () => {
        timerSignal.set(9); // 9 seconds
        fixture.detectChanges();
        
        expect(component.formattedTime()).toBe('00:09');
    });
});
