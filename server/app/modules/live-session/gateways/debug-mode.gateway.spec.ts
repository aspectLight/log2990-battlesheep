import { LiveSession } from '@app/modules/live-session/models/session.model';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { DebugModeChangedEventDto, DebugModeEventType, DebugModeToggleRequestDto } from '@common/dto/debug-event.dto';
import { GameSize } from '@common/enums/game-size.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { DebugModeGateway } from './debug-mode.gateway';

describe('DebugModeGateway', () => {
    let gateway: DebugModeGateway;
    let sessionOrchestrator: jest.Mocked<LiveSessionOrchestrator>;
    let server: jest.Mocked<Server>;
    let mockSocket: Socket;
    let logger: { log: jest.Mock; warn: jest.Mock; error: jest.Mock };

    // Mock data
    const mockChannelId = 'test-channel';
    const mockHostId = 'host-id';
    const mockPlayerId = 'player-id';
    const mockNonHostId = 'not-host-id';

    const mockDebugModeRequest: DebugModeToggleRequestDto = {
        channelId: mockChannelId,
        enabled: true,
    };

    const mockSession: LiveSession = {
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: mockHostId,
        config: {
            size: GameSize.Medium,
            numberOfPlayers: 2,
        },
        state: {
            currentTurnPlayerId: mockPlayerId,
            nextPlayerId: null,
            turnTimeRemaining: 30,
            activeParticipantCount: 1,
            debugModeEnabled: false,
        },
        participants: [],
        worldMap: {
            size: GameSize.Medium,
            terrain: [],
            objects: [],
        },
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

        mockSocket = {
            id: mockHostId, // Default to host ID
            join: jest.fn(),
            emit: jest.fn(),
            to: jest.fn().mockReturnThis(),
            handshake: {},
            rooms: new Set(),
            data: {},
            disconnect: jest.fn(),
        } as unknown as Socket;

        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        sessionOrchestrator = {
            getSession: jest.fn().mockReturnValue({ ...mockSession }),
            updateSession: jest.fn(),
        } as unknown as jest.Mocked<LiveSessionOrchestrator>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                DebugModeGateway,
                {
                    provide: LiveSessionOrchestrator,
                    useValue: sessionOrchestrator,
                },
            ],
        }).compile();

        gateway = module.get<DebugModeGateway>(DebugModeGateway);
        // Inject the server
        (gateway as any).server = server;

        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('handleToggleDebugMode', () => {
        it('should successfully enable debug mode for host', () => {
            // Using mockSocket with default host ID
            const response = gateway.handleToggleDebugMode(mockSocket, mockDebugModeRequest);

            expect(response).toEqual({
                success: true,
                debugModeEnabled: true,
            });

            // Verify session was updated
            expect(sessionOrchestrator.getSession(mockChannelId).state.debugModeEnabled).toBe(true);

            // Verify broadcast was sent
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.emit).toHaveBeenCalledWith(
                DebugModeEventType.DebugModeChanged,
                expect.objectContaining<DebugModeChangedEventDto>({
                    channelId: mockChannelId,
                    debugModeEnabled: true,
                }),
            );
        });

        it('should successfully disable debug mode for host', () => {
            // Start with debug mode enabled
            const session = sessionOrchestrator.getSession(mockChannelId);
            session.state.debugModeEnabled = true;

            const request: DebugModeToggleRequestDto = {
                channelId: mockChannelId,
                enabled: false,
            };

            const response = gateway.handleToggleDebugMode(mockSocket, request);

            expect(response).toEqual({
                success: true,
                debugModeEnabled: false,
            });

            // Verify session was updated
            expect(sessionOrchestrator.getSession(mockChannelId).state.debugModeEnabled).toBe(false);
        });

        it('should fail when session does not exist', () => {
            // Mock session not found
            sessionOrchestrator.getSession.mockReturnValue(null);

            const response = gateway.handleToggleDebugMode(mockSocket, mockDebugModeRequest);

            expect(response).toEqual({
                success: false,
            });

            expect(server.emit).not.toHaveBeenCalled();
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('not found'));
        });

        it('should fail when player is not the host', () => {
            // Create a non-host socket
            const nonHostSocket = {
                id: mockNonHostId,
                join: jest.fn(),
                emit: jest.fn(),
                to: jest.fn().mockReturnThis(),
                handshake: {},
                rooms: new Set(),
                data: {},
                disconnect: jest.fn(),
            } as unknown as Socket;

            const response = gateway.handleToggleDebugMode(nonHostSocket, mockDebugModeRequest);

            expect(response).toEqual({
                success: false,
            });

            expect(server.emit).not.toHaveBeenCalled();
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Only the session admin'));
        });

        it('should handle errors gracefully', () => {
            // Force an error
            sessionOrchestrator.getSession.mockImplementation(() => {
                throw new Error('Test error');
            });

            const response = gateway.handleToggleDebugMode(mockSocket, mockDebugModeRequest);

            expect(response).toEqual({
                success: false,
            });

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error toggling debug mode'));
        });
    });
});
