import { Test, TestingModule } from '@nestjs/testing';
import { Socket } from 'socket.io';

import { TurnConditionService } from '@app/modules/live-session/services/turn-condition/turn-condition.service';
import { PlayerEndTurnRequestDto } from '@common/dtos/player-event.dto';
import { PlayerTurnGateway } from './player-turn.gateway';

describe('PlayerTurnGateway', () => {
    let gateway: PlayerTurnGateway;
    let turnConditionService: TurnConditionService;

    // Mock data
    const mockChannelId = 'channel123';
    const mockPlayerId = 'player123';
    const mockSocket = {} as Socket;

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerTurnGateway,
                {
                    provide: TurnConditionService,
                    useValue: {
                        handleForwardTurn: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<PlayerTurnGateway>(PlayerTurnGateway);
        turnConditionService = module.get<TurnConditionService>(TurnConditionService);
    });

    describe('handleEndTurn', () => {
        it('should forward the turn request to the service and return success response when successful', () => {
            // Arrange
            const request: PlayerEndTurnRequestDto = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
            };

            jest.spyOn(turnConditionService, 'handleForwardTurn').mockReturnValue(true);

            // Act
            const result = gateway.handleEndTurn(mockSocket, request);

            // Assert
            expect(turnConditionService.handleForwardTurn).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(result).toEqual({ success: true });
        });

        it('should forward the turn request to the service and return failure response when unsuccessful', () => {
            // Arrange
            const request: PlayerEndTurnRequestDto = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
            };

            jest.spyOn(turnConditionService, 'handleForwardTurn').mockReturnValue(false);

            // Act
            const result = gateway.handleEndTurn(mockSocket, request);

            // Assert
            expect(turnConditionService.handleForwardTurn).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(result).toEqual({ success: false });
        });
    });
});
