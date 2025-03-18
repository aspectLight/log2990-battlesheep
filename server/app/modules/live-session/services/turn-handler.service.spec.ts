import { PlayerAbandonmentType, PlayerEventType, PositionUpdateType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession, SessionState } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EventBusService } from './event-bus.service';
import { GameStateManager } from './game-state-manager.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
import { PlayerManager } from './player-manager.service';
import { TurnHandlerService } from './turn-handler.service';

import { TIMER_CONSTANTS } from '@app/modules/live-session/constants/timer.constants';
import { GameSize } from '@common/enums/game-size.enum';

// Test constants
const DEFAULT_SPAWN_POS = { row: 0, col: 0 };
const PLAYER_POS = { row: 1, col: 1 };
const FAR_POS = { row: 5, col: 5 };
const TEST_POS_A = { row: 2, col: 2 };
const DEFAULT_ATTR_VALUE = 3;
const MAX_ATTR_VALUE = 5;
const NO_SPEED = 0;
const POSITION_DIFF = 4; // Difference between PLAYER_POS and FAR_POS

describe('TurnHandlerService', () => {
    let service: TurnHandlerService;
    let sessionOrchestratorMock: Partial<LiveSessionOrchestrator>;
    let gameStateManagerMock: Partial<GameStateManager>;
    let eventBusMock: { emit: jest.Mock; on: jest.Mock };
    let playerManagerMock: Partial<PlayerManager>;
    let eventCallbacks: Record<string, ((data: any) => void)[]>;
    let loggerMock: Partial<Logger>;

    const mockChannelId = 'test-channel-id';
    const players: SessionParticipant[] = [
        createMockPlayer('player1', 'Player 1', false, DEFAULT_SPAWN_POS),
        createMockPlayer('player2', 'Player 2', false, PLAYER_POS),
        createMockPlayer('player3', 'Player 3', false, FAR_POS),
    ];

    const mockSession: LiveSession = {
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: 'player1',
        config: { size: GameSize.Medium, numberOfPlayers: 3 },
        state: {
            currentTurnPlayerId: 'player1',
            nextPlayerId: 'player2',
            turnTimeRemaining: 30,
            activeParticipantCount: 3,
            debugModeEnabled: false,
        },
        participants: [...players],
        worldMap: { size: GameSize.Medium, terrain: [[]], objects: [] },
    };

    function createMockPlayer(id: string, name: string, abandoned: boolean, position: GridCoordinate): SessionParticipant {
        return {
            id,
            name,
            avatar: Avatar.BluePawn,
            spawnPoint: position,
            position,
            attributeModifier: Attribute.Speed,
            attributes: {
                [Attribute.Health]: DEFAULT_ATTR_VALUE,
                [Attribute.Speed]: DEFAULT_ATTR_VALUE,
                [Attribute.Attack]: DEFAULT_ATTR_VALUE,
                [Attribute.Defense]: DEFAULT_ATTR_VALUE,
            },
            maxAttributes: {
                [Attribute.Health]: MAX_ATTR_VALUE,
                [Attribute.Speed]: MAX_ATTR_VALUE,
                [Attribute.Attack]: MAX_ATTR_VALUE,
                [Attribute.Defense]: MAX_ATTR_VALUE,
            },
            combatsWon: 0,
            hasAbandoned: abandoned,
            actionsPerRound: 1,
        };
    }

    beforeEach(async () => {
        eventCallbacks = {};
        eventBusMock = {
            emit: jest.fn(),
            on: jest.fn((event, callback) => {
                if (!eventCallbacks[event]) {
                    eventCallbacks[event] = [];
                }
                eventCallbacks[event].push(callback);
            }),
        };

        gameStateManagerMock = {
            updateSessionState: jest.fn().mockImplementation((channelId, updateFn) => {
                if (channelId === mockChannelId) {
                    const state = { ...mockSession.state };
                    updateFn(state);
                    return true;
                }
                return false;
            }),
        };

        sessionOrchestratorMock = {
            getSession: jest.fn().mockImplementation((channelId) => {
                if (channelId === mockChannelId) {
                    return { ...mockSession, participants: [...mockSession.participants] };
                }
                return null;
            }),
            updateSession: jest.fn().mockImplementation((channelId, updaterFn) => {
                if (channelId === mockChannelId) {
                    const session = { ...mockSession, participants: [...mockSession.participants] };
                    updaterFn(session);
                    return true;
                }
                return false;
            }),
        };

        playerManagerMock = {
            getPlayer: jest.fn().mockImplementation((channelId, playerId) => {
                if (channelId === mockChannelId) {
                    return mockSession.participants.find((p) => p.id === playerId) || null;
                }
                return null;
            }),
            updateActionsPerRound: jest.fn().mockReturnValue(true),
        };

        loggerMock = {
            log: jest.fn(),
            warn: jest.fn(),
            debug: jest.fn(),
            error: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                TurnHandlerService,
                { provide: EventBusService, useValue: eventBusMock },
                { provide: GameStateManager, useValue: gameStateManagerMock },
                { provide: LiveSessionOrchestrator, useValue: sessionOrchestratorMock },
                { provide: PlayerManager, useValue: playerManagerMock },
                { provide: Logger, useValue: loggerMock },
            ],
        }).compile();

        service = module.get<TurnHandlerService>(TurnHandlerService);
    });

    it('should be defined and handle events', () => {
        expect(service).toBeDefined();

        // Setup event handlers and verify
        service.onModuleInit();
        expect(eventBusMock.on).toHaveBeenCalledWith(TimerEventType.TimerExpired, expect.any(Function));
        expect(eventBusMock.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function));
        expect(eventBusMock.on).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, expect.any(Function));

        // Test position updates
        jest.spyOn(service, 'checkAutoEndTurn');
        const positionCallback = eventCallbacks[PlayerEventType.PositionUpdated][0];
        positionCallback({
            type: PlayerEventType.PositionUpdated,
            channelId: mockChannelId,
            playerId: 'player1',
            positionUpdate: PLAYER_POS,
            updateType: PositionUpdateType.Movement,
        });
        expect(service.checkAutoEndTurn).toHaveBeenCalledWith(mockChannelId, 'player1');

        // Test player abandonment
        jest.clearAllMocks();
        const abandonmentCallback = eventCallbacks[PlayerAbandonmentType.PlayerAbandoned][0];
        abandonmentCallback({
            type: PlayerAbandonmentType.PlayerAbandoned,
            channelId: mockChannelId,
            playerId: 'player1',
            isCurrentTurnPlayer: true,
        });
        expect(eventBusMock.emit).toHaveBeenCalledWith(
            TimerEventType.InternalTimerReset,
            expect.objectContaining({
                channelId: mockChannelId,
                newTime: TIMER_CONSTANTS.transitionThresholdSec,
            }),
        );
    });

    it('should manage player turns and handle edge cases', () => {
        service.onModuleInit();

        // Test updating next player
        let capturedState: SessionState = null;
        gameStateManagerMock.updateSessionState = jest.fn().mockImplementation((channelId, updateFn) => {
            if (channelId === mockChannelId) {
                capturedState = { ...mockSession.state };
                updateFn(capturedState);
                return true;
            }
            return false;
        });

        expect(service.updateNextPlayer(mockChannelId)).toBeTruthy();
        expect(capturedState?.nextPlayerId).toBe('player2');

        // Test advancing to next player
        jest.clearAllMocks();
        expect(service.advanceToNextPlayer(mockChannelId)).toBeTruthy();

        // Test with all abandoned players
        jest.clearAllMocks();
        const allAbandonedSession = {
            ...mockSession,
            participants: mockSession.participants.map((p) => ({ ...p, hasAbandoned: true })),
        };
        jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValueOnce(allAbandonedSession);
        expect(service.updateNextPlayer(mockChannelId)).toBeTruthy();

        // Test with invalid player ID
        jest.clearAllMocks();
        const invalidSession = {
            ...mockSession,
            state: { ...mockSession.state, currentTurnPlayerId: 'invalid-id' },
        };
        jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValueOnce(invalidSession);
        expect(service.updateNextPlayer(mockChannelId)).toBeTruthy();

        // Test null session
        jest.clearAllMocks();
        jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValueOnce(null);
        expect(service.updateNextPlayer(mockChannelId)).toBeFalsy();
    });

    it('should handle turn forwarding and auto-end turn', () => {
        service.onModuleInit();

        // Setup current player
        jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValue({
            ...mockSession,
            state: { ...mockSession.state, currentTurnPlayerId: 'player1' },
        });

        // Test turn forwarding
        expect(service.handleForwardTurn(mockChannelId, 'player1')).toBeTruthy();
        expect(eventBusMock.emit).toHaveBeenCalledWith(
            TimerEventType.InternalTimerReset,
            expect.objectContaining({
                channelId: mockChannelId,
                newTime: TIMER_CONSTANTS.transitionThresholdSec,
            }),
        );

        // Test auto-end for player with no speed
        jest.clearAllMocks();
        jest.spyOn(service, 'handleForwardTurn').mockReturnValue(true);

        const noSpeedPlayer = {
            ...players[0],
            attributes: { ...players[0].attributes, [Attribute.Speed]: NO_SPEED },
        };
        jest.spyOn(playerManagerMock, 'getPlayer').mockReturnValue(noSpeedPlayer);
        jest.spyOn(service as any, 'hasPlayersAround').mockReturnValue(false);

        service.checkAutoEndTurn(mockChannelId, 'player1');
        expect(service.handleForwardTurn).toHaveBeenCalledWith(mockChannelId, 'player1');
    });

    it('should calculate distances and handle player proximity', () => {
        service.onModuleInit();

        // Test distance calculation
        const posA = { row: PLAYER_POS.row, col: PLAYER_POS.col };
        const posB = { row: PLAYER_POS.row, col: FAR_POS.col };

        expect((service as any).calculateDistance(posA, posA)).toBe(0);
        expect((service as any).calculateDistance(posA, posB)).toBe(POSITION_DIFF);

        // Test player proximity
        const testPlayer = createMockPlayer('testPlayer', 'Test Player', false, TEST_POS_A);

        // Simply mock hasPlayersAround directly for testing
        jest.spyOn(service as any, 'hasPlayersAround').mockReturnValue(false);

        // Test with player alone
        jest.spyOn(service, 'handleForwardTurn').mockReturnValue(true);
        const noSpeedPlayer = {
            ...testPlayer,
            attributes: { ...testPlayer.attributes, [Attribute.Speed]: NO_SPEED },
        };

        jest.spyOn(playerManagerMock, 'getPlayer').mockReturnValue(noSpeedPlayer);
        jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValueOnce({
            ...mockSession,
            state: { ...mockSession.state, currentTurnPlayerId: 'testPlayer' },
            participants: [testPlayer],
        });

        service.checkAutoEndTurn(mockChannelId, 'testPlayer');
        expect(service.handleForwardTurn).toHaveBeenCalledWith(mockChannelId, 'testPlayer');

        // Reset player actions test
        jest.clearAllMocks();
        jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValueOnce({
            ...mockSession,
            participants: [
                { ...players[0], hasAbandoned: false },
                { ...players[1], hasAbandoned: true },
            ],
        });

        (service as any).resetAllPlayersActions(mockChannelId);
        expect(playerManagerMock.updateActionsPerRound).toHaveBeenCalledTimes(1);
    });
});
