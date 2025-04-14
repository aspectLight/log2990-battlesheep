import { DestroyRef, provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DebugModeSocketService } from '@app/services/debug-mode-socket/debug-mode-socket.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { DebugModeChangedEventDto, DebugModeToggleResponseDto } from '@common/dtos/debug-event.dto';
import { Subject } from 'rxjs';
import { DebugModeStateService } from './debug-mode-state.service';

fdescribe('DebugModeStateService', () => {
    let service: DebugModeStateService;
    let gameStateMock: jasmine.SpyObj<GameStateService>;
    let debugModeSocketMock: jasmine.SpyObj<DebugModeSocketService>;

    let debugModeChangedSubject: Subject<DebugModeChangedEventDto>;
    let toggleDebugModeResponseSubject: Subject<DebugModeToggleResponseDto>;

    const mockMyPlayerId = 'player123';
    const mockAdminId = 'player123';
    const mockSessionId = 'session456';

    const mockDestroyRef = {
        onDestroy: jasmine.createSpy('onDestroy').and.callFake((fn: () => void) => {
            mockDestroyRef.destroyFn = fn;
            return mockDestroyRef;
        }),
        destroyFn: null as any as (() => void) | null,
    };

    beforeEach(() => {
        debugModeChangedSubject = new Subject<DebugModeChangedEventDto>();
        toggleDebugModeResponseSubject = new Subject<DebugModeToggleResponseDto>();

        gameStateMock = jasmine.createSpyObj('GameStateService', [], {
            myPlayerId: jasmine.createSpy('myPlayerId').and.returnValue(mockMyPlayerId),
            adminId: jasmine.createSpy('adminId').and.returnValue(mockAdminId),
            sessionId: jasmine.createSpy('sessionId').and.returnValue(mockSessionId),
        });

        debugModeSocketMock = jasmine.createSpyObj('DebugModeSocketService', ['toggleDebugMode', 'onDebugModeChanged']);

        debugModeSocketMock.onDebugModeChanged.and.returnValue(debugModeChangedSubject.asObservable());
        debugModeSocketMock.toggleDebugMode.and.returnValue(toggleDebugModeResponseSubject.asObservable());

        TestBed.configureTestingModule({
            providers: [
                DebugModeStateService,
                { provide: GameStateService, useValue: gameStateMock },
                { provide: DebugModeSocketService, useValue: debugModeSocketMock },
                { provide: DestroyRef, useValue: mockDestroyRef },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(DebugModeStateService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('isDebugModeEnabled signal', () => {
        it('should initialize with false', () => {
            expect(service.isDebugModeEnabled()).toBeFalse();
        });

        it('should update when debug mode change event is received', () => {
            debugModeChangedSubject.next({ channelId: 'channel1', debugModeEnabled: true });

            expect(service.isDebugModeEnabled()).toBeTrue();

            debugModeChangedSubject.next({ channelId: 'channel1', debugModeEnabled: false });

            expect(service.isDebugModeEnabled()).toBeFalse();
        });

        it('should handle events with undefined or null channelId', () => {
            debugModeChangedSubject.next({
                channelId: undefined as unknown as string,
                debugModeEnabled: true,
            });

            expect(service.isDebugModeEnabled()).toBeTrue();

            debugModeChangedSubject.next({
                channelId: null as unknown as string,
                debugModeEnabled: false,
            });

            expect(service.isDebugModeEnabled()).toBeFalse();
        });
    });

    describe('canToggleDebugMode computed signal', () => {
        it('should be true when user is admin and sessionId is defined', () => {
            expect(service.canToggleDebugMode()).toBeTrue();
        });

        it('should be false when user is not admin', () => {
            (gameStateMock.adminId as jasmine.Spy).and.returnValue('differentAdmin');

            expect(service.canToggleDebugMode()).toBeFalse();
        });

        it('should be false when sessionId is undefined', () => {
            (gameStateMock.sessionId as jasmine.Spy).and.returnValue(undefined);

            expect(service.canToggleDebugMode()).toBeFalse();
        });
    });

    describe('toggleDebugMode', () => {
        it('should do nothing if user cannot toggle debug mode', () => {
            (gameStateMock.adminId as jasmine.Spy).and.returnValue('differentAdmin');

            service.toggleDebugMode();

            expect(debugModeSocketMock.toggleDebugMode).not.toHaveBeenCalled();
        });

        it('should do nothing if sessionId is undefined', () => {
            (gameStateMock.sessionId as jasmine.Spy).and.returnValue(undefined);

            service.toggleDebugMode();

            expect(debugModeSocketMock.toggleDebugMode).not.toHaveBeenCalled();
        });

        it('should do nothing if sessionId is null (line 33 check)', () => {
            (gameStateMock.sessionId as jasmine.Spy).and.returnValue(null);

            debugModeChangedSubject.next({ channelId: 'channel1', debugModeEnabled: false });
            expect(service.isDebugModeEnabled()).toBeFalse();

            service.toggleDebugMode();

            expect(debugModeSocketMock.toggleDebugMode).not.toHaveBeenCalled();
        });

        it('should call toggleDebugMode with channelId and inverted state', () => {
            expect(service.isDebugModeEnabled()).toBeFalse();

            service.toggleDebugMode();

            expect(debugModeSocketMock.toggleDebugMode).toHaveBeenCalledWith(mockSessionId, true);

            debugModeChangedSubject.next({ channelId: 'channel1', debugModeEnabled: true });

            service.toggleDebugMode();

            expect(debugModeSocketMock.toggleDebugMode).toHaveBeenCalledWith(mockSessionId, false);
        });
    });

    describe('getDebugModeState$', () => {
        it('should return an observable of the debug mode state', (done) => {
            const values: boolean[] = [];
            service.getDebugModeState$().subscribe({
                next: (value) => {
                    values.push(value);

                    if (values.length === 2) {
                        expect(values).toEqual([false, true]);
                        done();
                    }
                },
                error: (err) => done.fail(err),
            });

            expect(values[0]).toBeFalse();

            debugModeChangedSubject.next({ channelId: 'channel1', debugModeEnabled: true });
        });
    });

    describe('setupDebugModeListener', () => {
        it('should update subject and signal when debug mode changes', () => {
            expect(debugModeSocketMock.onDebugModeChanged).toHaveBeenCalled();

            const subjectSpy = spyOn((service as any).isDebugModeEnabledSubject, 'next');

            debugModeChangedSubject.next({ channelId: 'channel1', debugModeEnabled: true });

            expect(subjectSpy).toHaveBeenCalledWith(true);
            expect(service.isDebugModeEnabled()).toBeTrue();
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete destroy subject', () => {
            const nextSpy = spyOn((service as any).destroy$, 'next');
            const completeSpy = spyOn((service as any).destroy$, 'complete');

            service.ngOnDestroy();

            expect(nextSpy).toHaveBeenCalled();
            expect(completeSpy).toHaveBeenCalled();
        });
    });
});
