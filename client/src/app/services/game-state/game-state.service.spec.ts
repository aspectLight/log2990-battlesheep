/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';

import { Player } from '@app/interfaces/player/player-state.interface';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { TimerSocketService } from '@app/services/timer-socket/timer-socket.service';
import { CurrentPlayerChangedEventDto, GameInitializationResponseDto, NextPlayerChangedEventDto, TerrainTileDto } from '@common/dtos/game-event.dto';
import { TimerPausedEventDto, TimerResumedEventDto, TimerUpdateEventDto } from '@common/dtos/time-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { TileType } from '@common/enums/tile.enum';
import { Subject } from 'rxjs';
import { GameStateService } from './game-state.service';

fdescribe('GameStateService', () => {
    let service: GameStateService;
    let gameStateSocketMock: jasmine.SpyObj<GameStateSocketService>;
    let timerSocketMock: jasmine.SpyObj<TimerSocketService>;
    let gamePlayerServiceMock: jasmine.SpyObj<GamePlayerService>;
    let socketClientMock: jasmine.SpyObj<SocketClientService>;
    let gameInitSocketMock: jasmine.SpyObj<GameInitializationSocketService>;

    const timerUpdateSubject = new Subject<TimerUpdateEventDto>();
    const timerPausedSubject = new Subject<TimerPausedEventDto>();
    const timerResumedSubject = new Subject<TimerResumedEventDto>();
    const currentPlayerChangedSubject = new Subject<CurrentPlayerChangedEventDto>();
    const nextPlayerChangedSubject = new Subject<NextPlayerChangedEventDto>();
    const socketIdSubject = new Subject<string | null>();
    const gameInitializedSubject = new Subject<GameInitializationResponseDto>();

    const mockPlayers: Player[] = [
        {
            id: 'player1',
            name: 'Player 1',
            avatar: Avatar.BlueArcher,
            spawnPoint: { row: 0, col: 0 },
            attributeModifier: Attribute.Attack,
            attributes: {
                [Attribute.Health]: 100,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 20,
                [Attribute.Defense]: 15,
            },
            maxAttributes: {
                [Attribute.Health]: 100,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 20,
                [Attribute.Defense]: 15,
            },
            combatsWon: 0,
            hasAbandoned: false,
            position: { row: 0, col: 0 },
            actionsPerRound: 3,
        },
        {
            id: 'player2',
            name: 'Player 2',
            avatar: Avatar.BluePawn,
            spawnPoint: { row: 1, col: 1 },
            attributeModifier: Attribute.Defense,
            attributes: {
                [Attribute.Health]: 90,
                [Attribute.Speed]: 15,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 25,
            },
            maxAttributes: {
                [Attribute.Health]: 90,
                [Attribute.Speed]: 15,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 25,
            },
            combatsWon: 1,
            hasAbandoned: false,
            position: { row: 1, col: 1 },
            actionsPerRound: 3,
        },
    ];

    beforeEach(() => {
        gameStateSocketMock = jasmine.createSpyObj('GameStateSocketService', [
            'onCurrentPlayerChanged',
            'onNextPlayerChanged',
            'onAdminRoleTransferred',
        ]);

        timerSocketMock = jasmine.createSpyObj('TimerSocketService', ['onTimerUpdated', 'onTimerPaused', 'onTimerResumed']);

        gamePlayerServiceMock = jasmine.createSpyObj('GamePlayerService', ['players']);

        socketClientMock = jasmine.createSpyObj('SocketClientService', ['getSocketId$']);

        gameInitSocketMock = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized']);

        gameStateSocketMock.onCurrentPlayerChanged.and.returnValue(currentPlayerChangedSubject.asObservable());
        gameStateSocketMock.onNextPlayerChanged.and.returnValue(nextPlayerChangedSubject.asObservable());
        timerSocketMock.onTimerUpdated.and.returnValue(timerUpdateSubject.asObservable());
        timerSocketMock.onTimerPaused.and.returnValue(timerPausedSubject.asObservable());
        timerSocketMock.onTimerResumed.and.returnValue(timerResumedSubject.asObservable());
        socketClientMock.getSocketId$.and.returnValue(socketIdSubject.asObservable());
        gameInitSocketMock.onGameInitialized.and.returnValue(gameInitializedSubject.asObservable());

        // Mock players with proper set method by overriding property descriptor
        const playersFn = jasmine.createSpy('players').and.returnValue(mockPlayers);
        (playersFn as any).set = jasmine.createSpy('set');

        // Override the property descriptor to allow setting players
        Object.defineProperty(gamePlayerServiceMock, 'players', {
            get: () => playersFn,
            configurable: true,
        });

        // Add mock for getPlayers method that returns the same as the players signal
        gamePlayerServiceMock.getPlayers = jasmine.createSpy('getPlayers').and.callFake(() => playersFn());

        TestBed.configureTestingModule({
            providers: [
                GameStateService,
                { provide: GameStateSocketService, useValue: gameStateSocketMock },
                { provide: TimerSocketService, useValue: timerSocketMock },
                { provide: GamePlayerService, useValue: gamePlayerServiceMock },
                { provide: SocketClientService, useValue: socketClientMock },
                { provide: GameInitializationSocketService, useValue: gameInitSocketMock },
            ],
        });

        service = TestBed.inject(GameStateService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should initialize signals with default values', () => {
        expect(service.timer()).toBe(0);
        expect(service.currentPlayerId()).toBeUndefined();
        expect(service.nextPlayerId()).toBeUndefined();
        expect(service.myPlayerId()).toBeNull();
        expect(service.isMyTurn()).toBeFalse();
        expect(service.adminId()).toBeUndefined();
        expect(service.sessionId()).toBeUndefined();
        expect(service.gameSize()).toBeUndefined();
        expect(service.isTimerPaused()).toBeFalse();
    });

    it('should update timer signal when timerSocket emits', () => {
        const mockTimeRemaining = 30;
        timerUpdateSubject.next({
            timeRemaining: mockTimeRemaining,
            channelId: 'channel1',
        });
        expect(service.timer()).toBe(mockTimeRemaining);
    });

    it('should update currentPlayerId when gameStateSocket emits current player changed event', () => {
        const mockPlayerId = 'player1';
        currentPlayerChangedSubject.next({
            playerId: mockPlayerId,
            channelId: 'channel1',
        });
        expect(service.currentPlayerId()).toBe(mockPlayerId);
    });

    it('should update nextPlayerId when gameStateSocket emits next player changed event', () => {
        const mockPlayerId = 'player2';
        nextPlayerChangedSubject.next({
            playerId: mockPlayerId,
            channelId: 'channel1',
        });
        expect(service.nextPlayerId()).toBe(mockPlayerId);
    });

    it('should update myPlayerId when socketClient emits socket id', () => {
        const mockSocketId = 'socket123';
        socketIdSubject.next(mockSocketId);
        expect(service.myPlayerId()).toBe(mockSocketId);
    });

    it('should update isMyTurn signal correctly when current player id is my id', () => {
        const myId = 'player1';
        socketIdSubject.next(myId);
        currentPlayerChangedSubject.next({
            playerId: myId,
            channelId: 'channel1',
        });
        expect(service.isMyTurn()).toBeTrue();
    });

    it('should update isMyTurn signal to false when current player id is not my id', () => {
        socketIdSubject.next('player1');
        currentPlayerChangedSubject.next({
            playerId: 'player2',
            channelId: 'channel1',
        });
        expect(service.isMyTurn()).toBeFalse();
    });

    it('should initialize game state when game initialization socket emits', () => {
        const mockSessionConfig = {
            size: GameSize.Medium,
            numberOfPlayers: 2,
        };

        const mockSessionState = {
            activePlayerId: 'player2',
            currentTurnPlayerId: 'player1',
            turnTimeRemaining: 60,
            activeParticipantCount: 2,
            possiblePositions: [],
        };

        const mockTerrainTile: TerrainTileDto = {
            position: { row: 0, col: 0 },
            type: TileType.Grass,
        };

        const mockTerrain: TerrainTileDto[][] = [[mockTerrainTile]];

        const mockWorldMap = {
            size: GameSize.Medium,
            terrain: mockTerrain,
            objects: [],
        };

        const mockLiveSession = {
            channelId: 'channel1',
            hostId: 'host123',
            config: mockSessionConfig,
            state: mockSessionState,
            participants: [],
            worldMap: mockWorldMap,
        };

        const mockGameInitData: GameInitializationResponseDto = {
            success: true,
            sessionId: 'session123',
            liveSession: mockLiveSession,
        };

        gameInitializedSubject.next(mockGameInitData);

        expect(service.adminId()).toBe('host123');
        expect(service.sessionId()).toBe('session123');
        expect(service.gameSize()).toBe(GameSize.Medium);
        expect(service.currentPlayerId()).toBe('player1');
        expect(service.nextPlayerId()).toBe('player2');
    });

    it('should not update game state when game initialization fails', () => {
        const mockFailedInitData = {
            success: false,
            sessionId: 'failed-session',
        } as GameInitializationResponseDto;

        gameInitializedSubject.next(mockFailedInitData);

        expect(service.adminId()).toBeUndefined();
        expect(service.sessionId()).toBeUndefined();
        expect(service.gameSize()).toBeUndefined();
        expect(service.currentPlayerId()).toBeUndefined();
        expect(service.nextPlayerId()).toBeUndefined();
    });

    it('should correctly compute currentPlayerName signal', () => {
        currentPlayerChangedSubject.next({
            playerId: 'player1',
            channelId: 'channel1',
        });

        expect(service.currentPlayerName()).toBe('Player 1');
    });

    it('should return placeholder for currentPlayerName when currentPlayerId is not set', () => {
        expect(service.currentPlayerName()).toBe('—');
    });

    it('should return placeholder for currentPlayerName when player not found', () => {
        currentPlayerChangedSubject.next({
            playerId: 'nonexistent',
            channelId: 'channel1',
        });
        expect(service.currentPlayerName()).toBe('—');
    });

    it('should correctly compute playerCount signal', () => {
        expect(service.playerCount()).toBe(2);
    });

    it('should correctly compute playerCount excluding abandoned players', () => {
        const playersWithAbandoned = [
            ...mockPlayers,
            {
                ...mockPlayers[0],
                id: 'player3',
                hasAbandoned: true,
            },
        ];

        (gamePlayerServiceMock.players as any).and.returnValue(playersWithAbandoned);

        expect(service.playerCount()).toBe(2);
    });

    it('should correctly compute myPlayer signal', () => {
        socketIdSubject.next('player1');
        expect(service.myPlayer()).toBe(mockPlayers[0]);
    });

    it('should return undefined for myPlayer when myPlayerId is not set', () => {
        socketIdSubject.next(null);
        expect(service.myPlayer()).toBeUndefined();
    });

    it('should return undefined for myPlayer when player not found', () => {
        socketIdSubject.next('nonexistent');
        expect(service.myPlayer()).toBeUndefined();
    });

    it('should correctly compute otherPlayers signal', () => {
        socketIdSubject.next('player1');
        const others = service.otherPlayers();
        expect(others.length).toBe(1);
        expect(others[0].id).toBe('player2');
    });

    it('should return all players in otherPlayers when myPlayerId is not set', () => {
        socketIdSubject.next(null);
        expect(service.otherPlayers().length).toBe(2);
    });

    it('should return all players in otherPlayers when myPlayerId is not found in players', () => {
        socketIdSubject.next('nonexistent');
        expect(service.otherPlayers().length).toBe(2);
    });

    it('should update isTimerPaused signal to true when timer is paused', () => {
        // Arrange
        expect(service.isTimerPaused()).toBeFalse();

        // Act
        timerPausedSubject.next({
            channelId: 'channel1',
            timeRemaining: 45,
        });

        // Assert
        expect(service.isTimerPaused()).toBeTrue();
    });

    it('should update isTimerPaused signal to false when timer is resumed', () => {
        // Arrange
        timerPausedSubject.next({
            channelId: 'channel1',
            timeRemaining: 45,
        });
        expect(service.isTimerPaused()).toBeTrue();

        // Act
        timerResumedSubject.next({
            channelId: 'channel1',
            timeRemaining: 45,
        });

        // Assert
        expect(service.isTimerPaused()).toBeFalse();
    });

    // New tests to cover missing branches

    it('should reset player actions when current player changes to a different player', () => {
        // Arrange
        const previousId = 'player1';
        const newId = 'player2';

        // Set initial player ID
        currentPlayerChangedSubject.next({
            playerId: previousId,
            channelId: 'channel1',
        });

        // Reset the set spy count
        (gamePlayerServiceMock.players.set as jasmine.Spy).calls.reset();

        // Act - Change to a different player
        currentPlayerChangedSubject.next({
            playerId: newId,
            channelId: 'channel1',
        });

        // Assert
        expect(gamePlayerServiceMock.players.set).toHaveBeenCalledTimes(1);
        expect(gamePlayerServiceMock.players.set).toHaveBeenCalledWith(
            jasmine.arrayContaining([
                jasmine.objectContaining({
                    id: 'player1',
                    actionsPerRound: 1, // This should be set to defaultActionsPerRound (1)
                }),
                jasmine.objectContaining({
                    id: 'player2',
                    actionsPerRound: 1, // This should be set to defaultActionsPerRound (1)
                }),
            ]),
        );
    });

    it('should not reset player actions when current player ID does not change', () => {
        // Arrange
        const playerId = 'player1';

        // Set initial player ID
        currentPlayerChangedSubject.next({
            playerId,
            channelId: 'channel1',
        });

        // Reset the set spy count
        (gamePlayerServiceMock.players.set as jasmine.Spy).calls.reset();

        // Act - Set the same player ID again
        currentPlayerChangedSubject.next({
            playerId,
            channelId: 'channel1',
        });

        // Assert
        expect(gamePlayerServiceMock.players.set).not.toHaveBeenCalled();
    });

    it('should not update players when resetPlayerActions is called with empty players array', () => {
        // Arrange
        // Mock empty players array
        (gamePlayerServiceMock.getPlayers as jasmine.Spy).and.returnValue([]);

        // Reset the set spy count
        (gamePlayerServiceMock.players.set as jasmine.Spy).calls.reset();

        // Act - Trigger player change to call resetPlayerActions
        currentPlayerChangedSubject.next({
            playerId: 'newPlayer',
            channelId: 'channel1',
        });

        // Assert
        expect(gamePlayerServiceMock.players.set).not.toHaveBeenCalled();
    });
});
