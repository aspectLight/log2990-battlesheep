import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerMovementFacadeService } from '@app/modules/live-session/services/player-movement-facade.service';
import { GridCoordinateDto } from '@common/dto/board-event.dto';
import { GameSocketEvent } from '@common/dto/game-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { GameTurnGateway } from './game-turn.gateway';

describe('GameTurnGateway', () => {
    let gateway: GameTurnGateway;
    let eventBusMock: Partial<EventBusService>;
    let playerMovementServiceMock: Partial<PlayerMovementFacadeService>;
    let serverMock: Partial<Server>;
    let loggerMock: Partial<Logger>;

    const mockChannelId = 'mock-channel-id';
    const mockPlayerId = 'mock-player-id';
    const mockNextPlayerId = 'mock-next-player-id';

    beforeEach(async () => {
        eventBusMock = {
            on: jest.fn().mockReturnValue({ unsubscribe: jest.fn() }),
            emit: jest.fn(),
        };

        playerMovementServiceMock = {
            handlePlayerTurnTransition: jest.fn(),
            calculatePossibleMovesForPlayer: jest.fn(),
        };

        serverMock = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        };

        loggerMock = {
            log: jest.fn(),
            debug: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameTurnGateway,
                {
                    provide: EventBusService,
                    useValue: eventBusMock,
                },
                {
                    provide: PlayerMovementFacadeService,
                    useValue: playerMovementServiceMock,
                },
            ],
        }).compile();

        gateway = module.get<GameTurnGateway>(GameTurnGateway);
        (gateway as any).server = serverMock;
        (gateway as any).logger = loggerMock;
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('afterInit', () => {
        it('should log initialization message', () => {
            gateway.afterInit();
            expect(loggerMock.log).toHaveBeenCalledWith('Game Turn Gateway initialized');
        });
    });

    describe('onModuleInit', () => {
        it('should set up event listeners', () => {
            (gateway as any).setupEventListeners = jest.fn();

            gateway.onModuleInit();

            expect(gateway['setupEventListeners']).toHaveBeenCalled();
            expect(loggerMock.log).toHaveBeenCalledWith(expect.stringContaining('event listeners set up'));
        });
    });

    describe('onModuleDestroy', () => {
        it('should clean up event listeners', () => {
            (gateway as any).cleanupEventListeners = jest.fn();

            gateway.onModuleDestroy();

            expect(gateway['cleanupEventListeners']).toHaveBeenCalled();
            expect(loggerMock.log).toHaveBeenCalledWith(expect.stringContaining('cleaned up'));
        });
    });

    describe('handleCurrentPlayerChangedEvent', () => {
        it('should emit current player changed event', () => {
            const event = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
            };

            jest.spyOn(gateway as any, 'emitCurrentPlayerChanged').mockImplementation();

            (gateway as any).handleCurrentPlayerChangedEvent(event);

            expect(gateway['emitCurrentPlayerChanged']).toHaveBeenCalledWith({
                channelId: mockChannelId,
                playerId: mockPlayerId,
            });
        });

        it('should handle errors during event processing', () => {
            const event = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
            };

            jest.spyOn(gateway as any, 'emitCurrentPlayerChanged').mockImplementation(() => {
                throw new Error('Test error');
            });

            (gateway as any).handleCurrentPlayerChangedEvent(event);

            expect(loggerMock.error).toHaveBeenCalled();
        });
    });

    describe('handleNextPlayerChangedEvent', () => {
        it('should emit next player changed event', () => {
            const event = {
                channelId: mockChannelId,
                playerId: mockNextPlayerId,
            };

            jest.spyOn(gateway as any, 'emitNextPlayerChanged').mockImplementation();

            (gateway as any).handleNextPlayerChangedEvent(event);

            expect(gateway['emitNextPlayerChanged']).toHaveBeenCalledWith({
                channelId: mockChannelId,
                playerId: mockNextPlayerId,
            });
        });
    });

    describe('handlePlayerTurnTransition', () => {
        it('should get possible moves for player transition', () => {
            const mockMoves: GridCoordinateDto[] = [
                { row: 1, col: 1 },
                { row: 1, col: 2 },
            ];

            const mockResult = {
                success: true,
                possibleMoves: mockMoves,
            };

            playerMovementServiceMock.handlePlayerTurnTransition = jest.fn().mockReturnValue(mockResult);

            const result = (gateway as any).handlePlayerTurnTransition(mockChannelId, mockPlayerId);

            expect(playerMovementServiceMock.handlePlayerTurnTransition).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(result).toEqual(mockResult);
        });

        it('should return null when no transition result available', () => {
            playerMovementServiceMock.handlePlayerTurnTransition = jest.fn().mockReturnValue(null);

            const result = (gateway as any).handlePlayerTurnTransition(mockChannelId, mockPlayerId);

            expect(result).toBeNull();
        });
    });

    describe('broadcastCurrentPlayerChanged', () => {
        it('should emit to channel with current player payload', () => {
            const mockMoves: GridCoordinateDto[] = [
                { row: 1, col: 1 },
                { row: 1, col: 2 },
            ];

            jest.spyOn(gateway as any, 'emitToChannel');
            jest.spyOn(gateway as any, 'createCurrentPlayerChangedPayload').mockReturnValue({
                channelId: mockChannelId,
                playerId: mockPlayerId,
                possiblePositions: mockMoves,
            });

            (gateway as any).broadcastCurrentPlayerChanged(mockChannelId, mockPlayerId, mockMoves);

            expect(gateway['createCurrentPlayerChangedPayload']).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockMoves);
            expect(gateway['emitToChannel']).toHaveBeenCalledWith(
                mockChannelId,
                GameSocketEvent.CurrentPlayerChanged,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockPlayerId,
                    possiblePositions: mockMoves,
                }),
            );
        });
    });
});
