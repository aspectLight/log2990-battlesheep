import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import { GameInitializationResponseDto } from '@common/dtos/game-event.dto';
import { GameStartedNotificationDto, StartGameFailureReason, StartLiveSessionResponseDto } from '@common/dtos/room-event.dto';
import { GameSize } from '@common/enums/game-size.enum';
import { GameSessionService } from './game-session.service';

describe('GameSessionService', () => {
    let service: GameSessionService;
    let mockWaitingRoomService: jasmine.SpyObj<WaitingRoomSocketService>;
    let mockSocketClient: jasmine.SpyObj<SocketClientService>;
    let mockGameInitializationService: jasmine.SpyObj<GameInitializationSocketService>;

    const mockRoomId = 'room-123';
    const mockPlayerId = 'player-123';

    const mockGameStartedNotification: GameStartedNotificationDto = {
        roomId: mockRoomId,
    };

    const mockStartLiveSessionSuccessResponse: StartLiveSessionResponseDto = {
        success: true,
    };

    const mockStartLiveSessionFailureResponse: StartLiveSessionResponseDto = {
        success: false,
        reason: StartGameFailureReason.NotEnoughPlayers,
    };

    const mockGameInitializationResponse: GameInitializationResponseDto = {
        success: true,
        sessionId: 'session-123',
        liveSession: {
            channelId: 'channel-123',
            hostId: 'host-123',
            config: {
                size: GameSize.Small,
                numberOfPlayers: 2,
            },
            state: {
                activePlayerId: 'player-123',
                currentTurnPlayerId: 'player-123',
                turnTimeRemaining: 30,
                activeParticipantCount: 2,
                possiblePositions: [],
            },
            participants: [],
            worldMap: {
                size: GameSize.Small,
                terrain: [],
                objects: [],
            },
        },
    };

    beforeEach(() => {
        mockWaitingRoomService = jasmine.createSpyObj('WaitingRoomSocketService', ['startLiveSession', 'onGameStarted']);
        mockSocketClient = jasmine.createSpyObj('SocketClientService', ['registerPlayerWithRoom']);
        mockGameInitializationService = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized']);

        TestBed.configureTestingModule({
            providers: [
                GameSessionService,
                { provide: WaitingRoomSocketService, useValue: mockWaitingRoomService },
                { provide: SocketClientService, useValue: mockSocketClient },
                { provide: GameInitializationSocketService, useValue: mockGameInitializationService },
            ],
        });

        service = TestBed.inject(GameSessionService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('startGameSession', () => {
        it('should call waitingRoomService.startLiveSession with correct roomId', () => {
            mockWaitingRoomService.startLiveSession.and.returnValue(of(mockStartLiveSessionSuccessResponse));

            const result = service.startGameSession(mockRoomId);

            expect(mockWaitingRoomService.startLiveSession).toHaveBeenCalledWith(mockRoomId);
            result.subscribe((response) => {
                expect(response).toEqual(mockStartLiveSessionSuccessResponse);
            });
        });

        it('should propagate error if startLiveSession fails', () => {
            const error = new Error('Network error');
            mockWaitingRoomService.startLiveSession.and.returnValue(throwError(() => error));

            const result = service.startGameSession(mockRoomId);

            result.subscribe({
                error: (err) => {
                    expect(err).toBe(error);
                },
            });
        });
    });

    describe('onGameSessionStarted', () => {
        it('should call waitingRoomService.onGameStarted', () => {
            mockWaitingRoomService.onGameStarted.and.returnValue(of(mockGameStartedNotification));

            const result = service.onGameSessionStarted();

            expect(mockWaitingRoomService.onGameStarted).toHaveBeenCalled();
            result.subscribe((notification) => {
                expect(notification).toEqual(mockGameStartedNotification);
            });
        });

        it('should propagate error if onGameStarted fails', () => {
            const error = new Error('Socket error');
            mockWaitingRoomService.onGameStarted.and.returnValue(throwError(() => error));

            const result = service.onGameSessionStarted();

            result.subscribe({
                error: (err) => {
                    expect(err).toBe(error);
                },
            });
        });
    });

    describe('onGameInitialized', () => {
        it('should call gameInitializationService.onGameInitialized', () => {
            mockGameInitializationService.onGameInitialized.and.returnValue(of(mockGameInitializationResponse));

            const result = service.onGameInitialized();

            expect(mockGameInitializationService.onGameInitialized).toHaveBeenCalled();
            result.subscribe((response) => {
                expect(response).toEqual(mockGameInitializationResponse);
            });
        });

        it('should propagate error if onGameInitialized fails', () => {
            const error = new Error('Initialization error');
            mockGameInitializationService.onGameInitialized.and.returnValue(throwError(() => error));

            const result = service.onGameInitialized();

            result.subscribe({
                error: (err) => {
                    expect(err).toBe(error);
                },
            });
        });
    });

    describe('startAndWaitForInitialization', () => {
        it('should successfully complete the game start flow', () => {
            mockWaitingRoomService.startLiveSession.and.returnValue(of(mockStartLiveSessionSuccessResponse));
            mockWaitingRoomService.onGameStarted.and.returnValue(of(mockGameStartedNotification));
            mockGameInitializationService.onGameInitialized.and.returnValue(of(mockGameInitializationResponse));

            const result = service.startAndWaitForInitialization(mockRoomId, mockPlayerId);

            result.subscribe((response) => {
                expect(response).toEqual(mockGameInitializationResponse);
                expect(mockWaitingRoomService.startLiveSession).toHaveBeenCalledWith(mockRoomId);
                expect(mockWaitingRoomService.onGameStarted).toHaveBeenCalled();
                expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith(mockGameStartedNotification.roomId, mockPlayerId);
                expect(mockGameInitializationService.onGameInitialized).toHaveBeenCalled();
            });
        });

        it('should handle failure in startLiveSession', () => {
            mockWaitingRoomService.startLiveSession.and.returnValue(of(mockStartLiveSessionFailureResponse));

            const result = service.startAndWaitForInitialization(mockRoomId, mockPlayerId);

            result.subscribe({
                error: (error) => {
                    expect(error.message).toContain('Failed to start game session');
                },
            });
        });

        it('should handle error in startLiveSession', () => {
            const error = new Error('Network error');
            mockWaitingRoomService.startLiveSession.and.returnValue(throwError(() => error));

            const result = service.startAndWaitForInitialization(mockRoomId, mockPlayerId);

            result.subscribe({
                error: (err) => {
                    expect(err).toBe(error);
                },
            });
        });

        it('should handle error in onGameStarted', () => {
            mockWaitingRoomService.startLiveSession.and.returnValue(of(mockStartLiveSessionSuccessResponse));
            const error = new Error('Socket error');
            mockWaitingRoomService.onGameStarted.and.returnValue(throwError(() => error));

            const result = service.startAndWaitForInitialization(mockRoomId, mockPlayerId);

            result.subscribe({
                error: (err) => {
                    expect(err).toBe(error);
                },
            });
        });

        it('should handle error in onGameInitialized', () => {
            mockWaitingRoomService.startLiveSession.and.returnValue(of(mockStartLiveSessionSuccessResponse));
            mockWaitingRoomService.onGameStarted.and.returnValue(of(mockGameStartedNotification));
            const error = new Error('Initialization error');
            mockGameInitializationService.onGameInitialized.and.returnValue(throwError(() => error));

            const result = service.startAndWaitForInitialization(mockRoomId, mockPlayerId);

            result.subscribe({
                error: (err) => {
                    expect(err).toBe(error);
                },
            });
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy subject', () => {
            const destroySpy = spyOn(service['destroy$'], 'complete');
            service.ngOnDestroy();
            expect(destroySpy).toHaveBeenCalled();
        });
    });
});
