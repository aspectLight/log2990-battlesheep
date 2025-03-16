import { GameStateEventType } from '@app/modules/live-session/events/types/game-state.event-type';
import { LiveSession, SessionState } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Subject } from 'rxjs';
import { EventBusService } from './event-bus.service';
import { GameStateManager } from './game-state-manager.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

describe('GameStateManager - Core', () => {
    let service: GameStateManager;
    let orchestrator: LiveSessionOrchestrator;
    let eventBus: EventBusService;
    let logger: Logger;

    const mockSession: LiveSession = {
        channelId: 'test-channel',
        roomId: 'test-channel',
        hostId: 'player1',
        config: {
            numberOfPlayers: 2,
            size: GameSize.Medium,
        },
        state: {
            currentTurnPlayerId: 'player1',
            nextPlayerId: 'player2',
            turnTimeRemaining: 60,
            activeParticipantCount: 2,
        },
        participants: [
            {
                id: 'player1',
                name: 'Player 1',
                avatar: Avatar.BlueArcher,
                hasAbandoned: false,
                spawnPoint: { row: 0, col: 0 },
                position: { row: 0, col: 0 },
                attributes: {
                    [Attribute.Health]: 100,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 5,
                    [Attribute.Speed]: 3,
                },
                maxAttributes: {
                    [Attribute.Health]: 100,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 5,
                    [Attribute.Speed]: 3,
                },
                attributeModifier: Attribute.Attack,
                combatsWon: 0,
            },
            {
                id: 'player2',
                name: 'Player 2',
                avatar: Avatar.RedPawn,
                hasAbandoned: false,
                spawnPoint: { row: 0, col: 0 },
                position: { row: 0, col: 0 },
                attributes: {
                    [Attribute.Health]: 100,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 5,
                    [Attribute.Speed]: 3,
                },
                maxAttributes: {
                    [Attribute.Health]: 100,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 5,
                    [Attribute.Speed]: 3,
                },
                attributeModifier: Attribute.Attack,
                combatsWon: 0,
            },
        ],
        worldMap: {
            size: GameSize.Medium,
            terrain: [],
            objects: [],
        },
        onGameEnd: new Subject<void>(),
        endGame: jest.fn(),
    };

    beforeEach(async () => {
        const loggerMock = {
            debug: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            log: jest.fn(),
            verbose: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameStateManager,
                {
                    provide: LiveSessionOrchestrator,
                    useValue: {
                        getSession: jest.fn(),
                        updateSession: jest.fn(),
                    },
                },
                {
                    provide: EventBusService,
                    useValue: {
                        emit: jest.fn(),
                    },
                },
                {
                    provide: Logger,
                    useValue: loggerMock,
                },
            ],
        }).compile();

        service = module.get<GameStateManager>(GameStateManager);
        orchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
        eventBus = module.get<EventBusService>(EventBusService);
        logger = module.get<Logger>(Logger);
    });

    describe('Game State Management', () => {
        it('should initialize game state', () => {
            service.initializeGameState('test-channel');
            expect(logger.debug).toHaveBeenCalledWith('Initialized game state for channel: test-channel');
        });

        it('should update game state and emit event', () => {
            service.updateGameState('test-channel');
            expect(logger.debug).toHaveBeenCalledWith('Updated game state for channel: test-channel');
            expect(eventBus.emit).toHaveBeenCalledWith(GameStateEventType.GameEnded, expect.objectContaining({ channelId: 'test-channel' }));
        });

        it('should get game state', () => {
            service.initializeGameState('test-channel');
            const state = service.getGameState('test-channel');
            expect(state).toEqual({});
            expect(logger.debug).toHaveBeenCalledWith('Retrieved game state for channel: test-channel');
        });

        it('should return undefined for non-existent game state', () => {
            const state = service.getGameState('non-existent');
            expect(state).toBeUndefined();
            expect(logger.debug).toHaveBeenCalledWith('Retrieved game state for channel: non-existent');
        });
    });

    describe('Session State Management', () => {
        beforeEach(() => {
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
            jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
        });

        it('should update session state successfully', () => {
            const result = service.updateSessionState('test-channel', (state) => {
                state.turnTimeRemaining = 30;
                return state;
            });

            expect(result).toBe(true);
            expect(orchestrator.updateSession).toHaveBeenCalled();
        });

        it('should fail to update session state for invalid session', () => {
            jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);

            const result = service.updateSessionState('invalid-channel', (state) => state);

            expect(result).toBe(false);
            expect(logger.warn).toHaveBeenCalledWith('Cannot update state: Session invalid-channel not found');
        });

        it('should fail to update session state with invalid state', () => {
            const updateFn = () => null as unknown as SessionState;
            const result = service.updateSessionState('test-channel', updateFn);

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalledWith('Invalid state update: State cannot be null');
        });

        it('should fail to update session state when validation fails', () => {
            const result = service.updateSessionState('test-channel', (state) => {
                const invalidState = { ...state };
                delete (invalidState as unknown).currentTurnPlayerId;
                return invalidState;
            });

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalledWith('Invalid state update: State validation failed');
        });

        it('should handle errors during state update', () => {
            const result = service.updateSessionState('test-channel', () => {
                throw new Error('Test error');
            });

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalledWith('Error updating session state: Test error');
        });
    });
});
