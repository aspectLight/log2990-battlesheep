/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { CombatAction } from '@app/enums/combat.enum';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import {
    CombatActionCompletedEventDto,
    CombatActionRequestDto,
    CombatActionType,
    CombatCompletedEventDto,
    CombatEndReasonType,
    CombatEvasionAttemptsUpdatedDto,
    CombatInitializedEventDto,
    CombatSocketEvent,
    CombatTimerUpdateDto,
    CombatTurnEventDto,
    CombatWinsUpdatedDto,
} from '@common/dtos/combat-event.dto';
import { Subject } from 'rxjs';
import { CombatSocketService } from './combat-socket.service';

const TIMEOUT = 10;

fdescribe('CombatSocketService', () => {
    let service: CombatSocketService;
    let socketClientMock: jasmine.SpyObj<SocketClientService>;

    // Subjects to simulate events
    const socketIdSubject = new Subject<string | null>();

    // Mock event data
    const mockPlayerId = 'player123';
    const mockChannelId = 'channel456';

    beforeEach(() => {
        socketClientMock = jasmine.createSpyObj('SocketClientService', ['send', 'on', 'getSocketId$']);
        socketClientMock.getSocketId$.and.returnValue(socketIdSubject.asObservable());

        // Setup socket.on with noop implementation - real implementations added in tests
        socketClientMock.on.and.callFake(() => {
            // No operation - implementations will be added in tests
        });

        TestBed.configureTestingModule({
            providers: [CombatSocketService, { provide: SocketClientService, useValue: socketClientMock }],
        });

        service = TestBed.inject(CombatSocketService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('performCombatAction', () => {
        it('should send combat action via socket client', () => {
            // Act
            service.performCombatAction(CombatAction.Attack, mockPlayerId, mockChannelId);

            // Assert
            const expectedPayload: CombatActionRequestDto = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                action: CombatAction.Attack,
            };
            expect(socketClientMock.send).toHaveBeenCalledWith(CombatSocketEvent.Action, expectedPayload);
        });

        it('should not send action if playerId is missing', () => {
            // Act
            service.performCombatAction(CombatAction.Attack, '', mockChannelId);

            // Assert
            expect(socketClientMock.send).not.toHaveBeenCalled();
        });

        it('should not send action if channelId is missing', () => {
            // Act
            service.performCombatAction(CombatAction.Attack, mockPlayerId, '');

            // Assert
            expect(socketClientMock.send).not.toHaveBeenCalled();
        });
    });

    describe('onCombatInitialized', () => {
        it('should return an observable that emits when combat is initialized', (done) => {
            // Arrange
            const mockEvent: CombatInitializedEventDto = {
                channelId: mockChannelId,
                attackerId: 'attacker123',
                defenderId: 'defender456',
                currentAttackerId: 'attacker123',
                turnTimeRemaining: 30,
                turnDuration: 30,
                evasionAttemptsLeft: { attacker123: 2, defender456: 2 },
            };

            // Mock socket.on implementation for this test
            socketClientMock.on.and.callFake((event: any, callback: any) => {
                if (event === CombatSocketEvent.Initialized) {
                    // Call the callback with mock data
                    setTimeout(() => callback(mockEvent), TIMEOUT);
                }
            });

            // Act & Assert
            service.onCombatInitialized().subscribe((event) => {
                expect(event).toEqual(mockEvent);
                expect(socketClientMock.on).toHaveBeenCalledWith(CombatSocketEvent.Initialized, jasmine.any(Function));
                done();
            });
        });
    });

    describe('onCombatTurn', () => {
        it('should return an observable that emits when a combat turn occurs', (done) => {
            // Arrange
            const mockEvent: CombatTurnEventDto = {
                channelId: mockChannelId,
                attackerId: 'attacker123',
                defenderId: 'defender456',
                currentAttackerId: 'defender456', // Switched roles
                turnTimeRemaining: 30,
                turnDuration: 30,
                evasionAttemptsLeft: { attacker123: 1, defender456: 2 },
            };

            // Mock socket.on for this test
            socketClientMock.on.and.callFake((event: any, callback: any) => {
                if (event === CombatSocketEvent.Turn) {
                    setTimeout(() => callback(mockEvent), TIMEOUT);
                }
            });

            // Act & Assert
            service.onCombatTurn().subscribe((event) => {
                expect(event).toEqual(mockEvent);
                expect(socketClientMock.on).toHaveBeenCalledWith(CombatSocketEvent.Turn, jasmine.any(Function));
                done();
            });
        });
    });

    describe('onCombatActionCompleted', () => {
        it('should return an observable that emits when a combat action is completed', (done) => {
            // Arrange
            const mockEvent: CombatActionCompletedEventDto = {
                channelId: mockChannelId,
                attackerId: mockPlayerId,
                defenderId: 'defender456',
                actionTaken: CombatAction.Attack,
                isSuccessful: true,
                actionType: CombatActionType.Manual,
            };

            // Mock socket.on for this test
            socketClientMock.on.and.callFake((event: any, callback: any) => {
                if (event === CombatSocketEvent.ActionCompleted) {
                    setTimeout(() => callback(mockEvent), TIMEOUT);
                }
            });

            // Act & Assert
            service.onCombatActionCompleted().subscribe((event) => {
                expect(event).toEqual(mockEvent);
                expect(socketClientMock.on).toHaveBeenCalledWith(CombatSocketEvent.ActionCompleted, jasmine.any(Function));
                done();
            });
        });
    });

    describe('onCombatCompleted', () => {
        it('should return an observable that emits when combat is completed', (done) => {
            // Arrange
            const mockEvent: CombatCompletedEventDto = {
                channelId: mockChannelId,
                attackerId: 'attacker123',
                defenderId: 'defender456',
                endReason: CombatEndReasonType.PlayerVictory,
                winnerId: 'attacker123',
                loserId: 'defender456',
            };

            // Mock socket.on for this test
            socketClientMock.on.and.callFake((event: any, callback: any) => {
                if (event === CombatSocketEvent.Completed) {
                    setTimeout(() => callback(mockEvent), TIMEOUT);
                }
            });

            // Act & Assert
            service.onCombatCompleted().subscribe((event) => {
                expect(event).toEqual(mockEvent);
                expect(socketClientMock.on).toHaveBeenCalledWith(CombatSocketEvent.Completed, jasmine.any(Function));
                done();
            });
        });
    });

    describe('onCombatTimerUpdate', () => {
        it('should return an observable that emits when combat timer is updated', (done) => {
            // Arrange
            const mockEvent: CombatTimerUpdateDto = {
                channelId: mockChannelId,
                turnTimeRemaining: 15,
            };

            // Mock socket.on for this test
            socketClientMock.on.and.callFake((event: any, callback: any) => {
                if (event === CombatSocketEvent.TimerUpdate) {
                    setTimeout(() => callback(mockEvent), TIMEOUT);
                }
            });

            // Act & Assert
            service.onCombatTimerUpdate().subscribe((event) => {
                expect(event).toEqual(mockEvent);
                expect(socketClientMock.on).toHaveBeenCalledWith(CombatSocketEvent.TimerUpdate, jasmine.any(Function));
                done();
            });
        });
    });

    describe('onEvasionAttemptsUpdated', () => {
        it('should return an observable that emits when evasion attempts are updated', (done) => {
            // Arrange
            const mockEvent: CombatEvasionAttemptsUpdatedDto = {
                channelId: mockChannelId,
                attackerId: 'attacker123',
                defenderId: 'defender456',
                playerId: 'attacker123',
                evasionAttemptsLeft: { attacker123: 1, defender456: 2 },
            };

            // Mock socket.on for this test
            socketClientMock.on.and.callFake((event: any, callback: any) => {
                if (event === CombatSocketEvent.EvasionAttemptsUpdated) {
                    setTimeout(() => callback(mockEvent), TIMEOUT);
                }
            });

            // Act & Assert
            service.onEvasionAttemptsUpdated().subscribe((event) => {
                expect(event).toEqual(mockEvent);
                expect(socketClientMock.on).toHaveBeenCalledWith(CombatSocketEvent.EvasionAttemptsUpdated, jasmine.any(Function));
                done();
            });
        });
    });

    describe('onCombatWinsUpdated', () => {
        it('should return an observable that emits when combat wins are updated', (done) => {
            // Arrange
            const mockEvent: CombatWinsUpdatedDto = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                newValue: 3,
            };

            // Mock socket.on for this test
            socketClientMock.on.and.callFake((event: any, callback: any) => {
                if (event === CombatSocketEvent.CombatWinsUpdated) {
                    setTimeout(() => callback(mockEvent), TIMEOUT);
                }
            });

            // Act & Assert
            service.onCombatWinsUpdated().subscribe((event) => {
                expect(event).toEqual(mockEvent);
                expect(socketClientMock.on).toHaveBeenCalledWith(CombatSocketEvent.CombatWinsUpdated, jasmine.any(Function));
                done();
            });
        });
    });

    describe('getSocketId$', () => {
        it('should return the socket ID from the socket client service', (done) => {
            // Act
            service.getSocketId$().subscribe((id) => {
                expect(id).toBe('socket-789');
                done();
            });

            // Simulate the socket ID being emitted
            socketIdSubject.next('socket-789');
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy$ subject on destroy', () => {
            // Create spies to watch the destroy$ subject
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const nextSpy = jasmine.createSpy('next');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const completeSpy = jasmine.createSpy('complete');

            // Replace methods with spies
            (service as any)['destroy$'].next = nextSpy;
            (service as any)['destroy$'].complete = completeSpy;

            // Act
            service.ngOnDestroy();

            // Assert
            expect(nextSpy).toHaveBeenCalled();
            expect(completeSpy).toHaveBeenCalled();
        });

        it('should unsubscribe from socket events when destroyed', (done) => {
            // Subscribe to an observable returned by the service
            const subscription = service.onCombatInitialized().subscribe({
                complete: () => {
                    // This should be called when destroy$ emits
                    done();
                },
            });

            // Trigger ngOnDestroy
            service.ngOnDestroy();

            // Clean up
            subscription.unsubscribe();
        });
    });
});
