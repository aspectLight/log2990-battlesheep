import { TurnHandlerService } from '@app/modules/live-session/services/turn-handler.service';
import { PlayerEndTurnRequestDto, PlayerEndTurnResponseDto } from '@common/dto/player-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { PlayerTurnGateway } from './player-turn.gateway';

describe('PlayerTurnGateway', () => {
    let gateway: PlayerTurnGateway;
    let turnHandlerService: jest.Mocked<TurnHandlerService>;
    let server: jest.Mocked<Server>;
    let mockSocket: Socket;
    let logger: { log: jest.Mock; warn: jest.Mock; error: jest.Mock };

    // Mock data
    const mockChannelId = 'test-channel';
    const mockPlayerId = 'test-player';

    const mockEndTurnRequest: PlayerEndTurnRequestDto = {
        channelId: mockChannelId,
        playerId: mockPlayerId,
    };

    // Socket factory
    const createMockSocket = (id: string): Socket => {
        return {
            id,
            join: jest.fn(),
            emit: jest.fn(),
            to: jest.fn().mockReturnThis(),
            leave: jest.fn(),
            handshake: {},
            rooms: new Set(),
            data: {},
            disconnect: jest.fn(),
        } as unknown as Socket;
    };

    beforeEach(async () => {
        logger = {
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        jest.spyOn(Logger.prototype, 'log').mockImplementation(logger.log);
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(logger.warn);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(logger.error);

        mockSocket = createMockSocket(mockPlayerId);

        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        turnHandlerService = {
            handleForwardTurn: jest.fn().mockReturnValue(true),
        } as unknown as jest.Mocked<TurnHandlerService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerTurnGateway,
                {
                    provide: TurnHandlerService,
                    useValue: turnHandlerService,
                },
            ],
        }).compile();

        gateway = module.get<PlayerTurnGateway>(PlayerTurnGateway);
        // Inject the server
        (gateway as any).server = server;

        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    it('should initialize correctly', () => {
        gateway.afterInit();
        expect(logger.log).toHaveBeenCalledWith('PlayerTurnGateway initialized');
    });

    describe('handleEndTurn', () => {
        it('should successfully end turn', () => {
            const response: PlayerEndTurnResponseDto = gateway.handleEndTurn(mockSocket, mockEndTurnRequest);

            expect(response).toEqual({ success: true });
            expect(turnHandlerService.handleForwardTurn).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('Successfully ended turn'));
        });

        it('should fail when turn handler service fails', () => {
            turnHandlerService.handleForwardTurn.mockReturnValueOnce(false);

            const response: PlayerEndTurnResponseDto = gateway.handleEndTurn(mockSocket, mockEndTurnRequest);

            expect(response).toEqual({ success: false });
            expect(turnHandlerService.handleForwardTurn).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Failed to end turn'));
        });

        it('should fail with invalid request - missing channelId', () => {
            const invalidRequest = { playerId: mockPlayerId };
            const response = gateway.handleEndTurn(mockSocket, invalidRequest as PlayerEndTurnRequestDto);

            expect(response).toEqual({ success: false });
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Invalid end turn request'));
            expect(turnHandlerService.handleForwardTurn).not.toHaveBeenCalled();
        });

        it('should fail with invalid request - missing playerId', () => {
            const invalidRequest = { channelId: mockChannelId };
            const response = gateway.handleEndTurn(mockSocket, invalidRequest as PlayerEndTurnRequestDto);

            expect(response).toEqual({ success: false });
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Invalid end turn request'));
            expect(turnHandlerService.handleForwardTurn).not.toHaveBeenCalled();
        });

        it('should handle exceptions from turn handler service', () => {
            turnHandlerService.handleForwardTurn.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            const response = gateway.handleEndTurn(mockSocket, mockEndTurnRequest);

            expect(response).toEqual({ success: false });
            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error in turn handler service'));
        });

        it('should handle general exceptions', () => {
            // Mock a general exception in the gateway
            jest.spyOn(gateway as any, 'validateEndTurnRequest').mockImplementationOnce(() => {
                throw new Error('Validation error');
            });

            const response = gateway.handleEndTurn(mockSocket, mockEndTurnRequest);

            expect(response).toEqual({ success: false });
            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error processing end turn request'));
        });
    });
});
