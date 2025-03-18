import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Socket } from 'socket.io';

import { PlayerTurnGateway } from '@app/modules/live-session/gateways/player-turn/player-turn.gateway';
import { TurnHandlerService } from '@app/modules/live-session/services/turn-handler.service';
import { PlayerEndTurnRequestDto } from '@common/dtos/player-event.dto';

describe('PlayerTurnGateway', () => {
    let gateway: PlayerTurnGateway;
    let turnHandlerService: jest.Mocked<TurnHandlerService>;
    let mockLogger: Partial<Logger>;
    let mockServer: any;
    let mockSocket: Partial<Socket>;

    beforeEach(async () => {
        // Setup mocks
        mockLogger = {
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            debug: jest.fn(),
            verbose: jest.fn(),
        };

        turnHandlerService = {
            handleForwardTurn: jest.fn(),
        } as unknown as jest.Mocked<TurnHandlerService>;

        mockSocket = {
            id: 'socket-id',
            emit: jest.fn(),
        };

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
        // Replace the logger with our mock
        (gateway as any).logger = mockLogger;
        // Replace the server with our mock
        (gateway as any).server = mockServer;

        // Initialize the gateway
        gateway.afterInit();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('lifecycle methods', () => {
        describe('onModuleInit', () => {
            it('should log initialization message', () => {
                gateway.onModuleInit();
                expect(mockLogger.log).toHaveBeenCalledWith('PlayerTurnGateway initializing...');
            });

            it('should handle errors during initialization', () => {
                jest.spyOn(mockLogger, 'log').mockImplementationOnce(() => {
                    throw new Error('Test error');
                });

                gateway.onModuleInit();

                expect(mockLogger.error).toHaveBeenCalledWith('Error during PlayerTurnGateway initialization: Test error');
            });
        });

        describe('onModuleDestroy', () => {
            it('should log cleanup message', () => {
                gateway.onModuleDestroy();
                expect(mockLogger.log).toHaveBeenCalledWith('PlayerTurnGateway resources cleaned up');
            });

            it('should handle errors during cleanup', () => {
                jest.spyOn(mockLogger, 'log').mockImplementationOnce(() => {
                    throw new Error('Test error');
                });

                gateway.onModuleDestroy();

                expect(mockLogger.error).toHaveBeenCalledWith('Error during PlayerTurnGateway cleanup: Test error');
            });
        });

        describe('afterInit', () => {
            it('should log initialization message', () => {
                expect(mockLogger.log).toHaveBeenCalledWith('PlayerTurnGateway initialized');
            });
        });
    });

    describe('handleEndTurn', () => {
        it('should handle a valid end turn request successfully', () => {
            // Arrange
            const endTurnRequest: PlayerEndTurnRequestDto = {
                playerId: 'player-123',
                channelId: 'channel-456',
            };
            turnHandlerService.handleForwardTurn.mockReturnValue(true);

            // Act
            const result = gateway.handleEndTurn(mockSocket as Socket, endTurnRequest);

            // Assert
            expect(result).toEqual({ success: true });
            expect(mockLogger.log).toHaveBeenCalledWith(
                `Received end turn request from player ${endTurnRequest.playerId} in channel ${endTurnRequest.channelId}`,
            );
            expect(mockLogger.log).toHaveBeenCalledWith(
                `Successfully ended turn for player ${endTurnRequest.playerId} in channel ${endTurnRequest.channelId}`,
            );
            expect(turnHandlerService.handleForwardTurn).toHaveBeenCalledWith(endTurnRequest.channelId, endTurnRequest.playerId);
        });

        it('should return failure when turn handler service fails', () => {
            // Arrange
            const endTurnRequest: PlayerEndTurnRequestDto = {
                playerId: 'player-123',
                channelId: 'channel-456',
            };
            turnHandlerService.handleForwardTurn.mockReturnValue(false);

            // Act
            const result = gateway.handleEndTurn(mockSocket as Socket, endTurnRequest);

            // Assert
            expect(result).toEqual({ success: false });
            expect(mockLogger.warn).toHaveBeenCalledWith(
                `Failed to end turn for player ${endTurnRequest.playerId} in channel ${endTurnRequest.channelId}`,
            );
        });

        it('should handle missing channelId', () => {
            // Arrange
            const endTurnRequest: PlayerEndTurnRequestDto = {
                playerId: 'player-123',
                channelId: '',
            };

            // Act
            const result = gateway.handleEndTurn(mockSocket as Socket, endTurnRequest);

            // Assert
            expect(result).toEqual({ success: false });
            expect(mockLogger.warn).toHaveBeenCalledWith('Invalid end turn request: Missing channelId');
            expect(turnHandlerService.handleForwardTurn).not.toHaveBeenCalled();
        });

        it('should handle missing playerId', () => {
            // Arrange
            const endTurnRequest: PlayerEndTurnRequestDto = {
                playerId: '',
                channelId: 'channel-456',
            };

            // Act
            const result = gateway.handleEndTurn(mockSocket as Socket, endTurnRequest);

            // Assert
            expect(result).toEqual({ success: false });
            expect(mockLogger.warn).toHaveBeenCalledWith('Invalid end turn request: Missing playerId');
            expect(turnHandlerService.handleForwardTurn).not.toHaveBeenCalled();
        });

        it('should handle error thrown during processing', () => {
            // Arrange
            const endTurnRequest: PlayerEndTurnRequestDto = {
                playerId: 'player-123',
                channelId: 'channel-456',
            };
            const errorMessage = 'Test error';
            turnHandlerService.handleForwardTurn.mockImplementation(() => {
                throw new Error(errorMessage);
            });

            // Act
            const result = gateway.handleEndTurn(mockSocket as Socket, endTurnRequest);

            // Assert
            expect(result).toEqual({ success: false });
            expect(mockLogger.error).toHaveBeenCalledWith(`Error in turn handler service for player ${endTurnRequest.playerId}: ${errorMessage}`);
        });

        it('should handle error without stack trace', () => {
            // Arrange
            const endTurnRequest: PlayerEndTurnRequestDto = {
                playerId: 'player-123',
                channelId: 'channel-456',
            };
            turnHandlerService.handleForwardTurn.mockImplementation(() => {
                const error = new Error('String error without stack trace');
                delete error.stack;
                throw error;
            });

            // Act
            const result = gateway.handleEndTurn(mockSocket as Socket, endTurnRequest);

            // Assert
            expect(result).toEqual({ success: false });
            expect(mockLogger.error).toHaveBeenCalledWith('Error in turn handler service for player player-123: String error without stack trace');
            expect(mockLogger.error).toHaveBeenCalledWith('No stack trace available');
        });

        it('should handle non-Error objects during error handling', () => {
            // Arrange
            const endTurnRequest: PlayerEndTurnRequestDto = {
                playerId: 'player-123',
                channelId: 'channel-456',
            };

            // Direct test of the error handler with a non-Error object
            (gateway as any).handleError(`Error in turn handler service for player ${endTurnRequest.playerId}`, 'Non-error object thrown');

            // Verify error handling
            expect(mockLogger.error).toHaveBeenCalledWith(`Error in turn handler service for player ${endTurnRequest.playerId}: Unknown error`);
            expect(mockLogger.error).toHaveBeenCalledWith('No stack trace available');

            // Create response to verify public method
            const result = (gateway as any).createEndTurnResponse(false);
            expect(result).toEqual({ success: false });
        });

        it('should handle top-level errors in the handleEndTurn method', () => {
            // Arrange
            const endTurnRequest: PlayerEndTurnRequestDto = {
                playerId: 'player-123',
                channelId: 'channel-456',
            };

            // Cause an error at the top level
            jest.spyOn(gateway as any, 'logEndTurnRequest').mockImplementationOnce(() => {
                throw new Error('Top level error');
            });

            // Act
            const result = gateway.handleEndTurn(mockSocket as Socket, endTurnRequest);

            // Assert
            expect(result).toEqual({ success: false });
            expect(mockLogger.error).toHaveBeenCalledWith('Error processing end turn request for player player-123: Top level error');
        });
    });

    // Testing private methods using type casting
    describe('private methods', () => {
        describe('logEndTurnRequest', () => {
            it('should log the end turn request', () => {
                // Arrange
                const request: PlayerEndTurnRequestDto = {
                    playerId: 'player-123',
                    channelId: 'channel-456',
                };

                // Act
                (gateway as any).logEndTurnRequest(request);

                // Assert
                expect(mockLogger.log).toHaveBeenCalledWith(
                    `Received end turn request from player ${request.playerId} in channel ${request.channelId}`,
                );
            });
        });

        describe('logValidationFailure', () => {
            it('should log validation failure with message', () => {
                // Act
                (gateway as any).logValidationFailure('Test failure');

                // Assert
                expect(mockLogger.warn).toHaveBeenCalledWith('Invalid end turn request: Test failure');
            });

            it('should log validation failure without message', () => {
                // Act
                (gateway as any).logValidationFailure();

                // Assert
                expect(mockLogger.warn).toHaveBeenCalledWith('Invalid end turn request: undefined');
            });
        });

        describe('validateEndTurnRequest', () => {
            it('should return valid for valid request', () => {
                // Arrange
                const request: PlayerEndTurnRequestDto = {
                    playerId: 'player-123',
                    channelId: 'channel-456',
                };

                // Act
                const result = (gateway as any).validateEndTurnRequest(request);

                // Assert
                expect(result).toEqual({ isValid: true });
            });

            it('should return invalid for missing channelId', () => {
                // Arrange
                const request: PlayerEndTurnRequestDto = {
                    playerId: 'player-123',
                    channelId: '',
                };

                // Act
                const result = (gateway as any).validateEndTurnRequest(request);

                // Assert
                expect(result).toEqual({ isValid: false, message: 'Missing channelId' });
            });

            it('should return invalid for missing playerId', () => {
                // Arrange
                const request: PlayerEndTurnRequestDto = {
                    playerId: '',
                    channelId: 'channel-456',
                };

                // Act
                const result = (gateway as any).validateEndTurnRequest(request);

                // Assert
                expect(result).toEqual({ isValid: false, message: 'Missing playerId' });
            });
        });

        describe('isChannelIdValid', () => {
            it('should return true for non-empty channelId', () => {
                // Act
                const result = (gateway as any).isChannelIdValid('channel-456');

                // Assert
                expect(result).toBe(true);
            });

            it('should return false for empty channelId', () => {
                // Act
                const result = (gateway as any).isChannelIdValid('');

                // Assert
                expect(result).toBe(false);
            });

            it('should return false for null channelId', () => {
                // Act
                const result = (gateway as any).isChannelIdValid(null);

                // Assert
                expect(result).toBe(false);
            });

            it('should return false for undefined channelId', () => {
                // Act
                const result = (gateway as any).isChannelIdValid(undefined);

                // Assert
                expect(result).toBe(false);
            });
        });

        describe('isPlayerIdValid', () => {
            it('should return true for non-empty playerId', () => {
                // Act
                const result = (gateway as any).isPlayerIdValid('player-123');

                // Assert
                expect(result).toBe(true);
            });

            it('should return false for empty playerId', () => {
                // Act
                const result = (gateway as any).isPlayerIdValid('');

                // Assert
                expect(result).toBe(false);
            });

            it('should return false for null playerId', () => {
                // Act
                const result = (gateway as any).isPlayerIdValid(null);

                // Assert
                expect(result).toBe(false);
            });

            it('should return false for undefined playerId', () => {
                // Act
                const result = (gateway as any).isPlayerIdValid(undefined);

                // Assert
                expect(result).toBe(false);
            });
        });

        describe('processEndTurnRequest', () => {
            it('should process end turn request successfully', () => {
                // Arrange
                const request: PlayerEndTurnRequestDto = {
                    playerId: 'player-123',
                    channelId: 'channel-456',
                };
                turnHandlerService.handleForwardTurn.mockReturnValue(true);

                // Act
                const result = (gateway as any).processEndTurnRequest(request);

                // Assert
                expect(result).toBe(true);
                expect(mockLogger.log).toHaveBeenCalledWith(`Successfully ended turn for player ${request.playerId} in channel ${request.channelId}`);
            });

            it('should handle end turn request failure', () => {
                // Arrange
                const request: PlayerEndTurnRequestDto = {
                    playerId: 'player-123',
                    channelId: 'channel-456',
                };
                turnHandlerService.handleForwardTurn.mockReturnValue(false);

                // Act
                const result = (gateway as any).processEndTurnRequest(request);

                // Assert
                expect(result).toBe(false);
                expect(mockLogger.warn).toHaveBeenCalledWith(`Failed to end turn for player ${request.playerId} in channel ${request.channelId}`);
            });

            it('should handle error in turn handler service', () => {
                // Arrange
                const request: PlayerEndTurnRequestDto = {
                    playerId: 'player-123',
                    channelId: 'channel-456',
                };
                const errorMessage = 'Test error';
                turnHandlerService.handleForwardTurn.mockImplementation(() => {
                    throw new Error(errorMessage);
                });

                // Act
                const result = (gateway as any).processEndTurnRequest(request);

                // Assert
                expect(result).toBe(false);
                expect(mockLogger.error).toHaveBeenCalledWith(`Error in turn handler service for player ${request.playerId}: ${errorMessage}`);
            });
        });

        describe('endPlayerTurn', () => {
            it('should call turn handler service', () => {
                // Arrange
                const channelId = 'channel-456';
                const playerId = 'player-123';
                turnHandlerService.handleForwardTurn.mockReturnValue(true);

                // Act
                const result = (gateway as any).endPlayerTurn(channelId, playerId);

                // Assert
                expect(result).toBe(true);
                expect(turnHandlerService.handleForwardTurn).toHaveBeenCalledWith(channelId, playerId);
            });
        });

        describe('logEndTurnSuccess', () => {
            it('should log end turn success', () => {
                // Arrange
                const playerId = 'player-123';
                const channelId = 'channel-456';

                // Act
                (gateway as any).logEndTurnSuccess(playerId, channelId);

                // Assert
                expect(mockLogger.log).toHaveBeenCalledWith(`Successfully ended turn for player ${playerId} in channel ${channelId}`);
            });
        });

        describe('logEndTurnFailure', () => {
            it('should log end turn failure', () => {
                // Arrange
                const playerId = 'player-123';
                const channelId = 'channel-456';

                // Act
                (gateway as any).logEndTurnFailure(playerId, channelId);

                // Assert
                expect(mockLogger.warn).toHaveBeenCalledWith(`Failed to end turn for player ${playerId} in channel ${channelId}`);
            });
        });

        describe('createEndTurnResponse', () => {
            it('should create success response', () => {
                // Act
                const result = (gateway as any).createEndTurnResponse(true);

                // Assert
                expect(result).toEqual({ success: true });
            });

            it('should create failure response', () => {
                // Act
                const result = (gateway as any).createEndTurnResponse(false);

                // Assert
                expect(result).toEqual({ success: false });
            });
        });

        describe('handleError', () => {
            it('should log error with stack trace', () => {
                // Arrange
                const message = 'Test error message';
                const error = new Error('Test error');

                // Act
                (gateway as any).handleError(message, error);

                // Assert
                expect(mockLogger.error).toHaveBeenCalledWith(`${message}: Test error`);
                expect(mockLogger.error).toHaveBeenCalledWith(error.stack);
            });

            it('should log error without stack trace', () => {
                // Arrange
                const message = 'Test error message';
                const error = new Error('Test no stack error');
                delete error.stack;

                // Act
                (gateway as any).handleError(message, error);

                // Assert
                expect(mockLogger.error).toHaveBeenCalledWith(`${message}: Test no stack error`);
                expect(mockLogger.error).toHaveBeenCalledWith('No stack trace available');
            });

            it('should handle non-Error objects', () => {
                // Arrange
                const message = 'Test error message';
                const error = 'String error';

                // Act
                (gateway as any).handleError(message, error);

                // Assert
                expect(mockLogger.error).toHaveBeenCalledWith(`${message}: Unknown error`);
                expect(mockLogger.error).toHaveBeenCalledWith('No stack trace available');
            });
        });
    });
});
