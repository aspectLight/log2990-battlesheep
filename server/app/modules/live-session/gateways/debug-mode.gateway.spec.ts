import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { DebugModeChangedEventDto, DebugModeEventType, DebugModeToggleRequestDto } from '@common/dtos/debug-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { DebugModeGateway } from './debug-mode.gateway';

// Mock types
type MockType<T> = {
    [P in keyof T]?: jest.Mock;
};

// Create mock session object
const createMockSession = (hostId: string = 'host-id') => ({
    channelId: 'test-channel',
    roomId: 'test-channel',
    hostId,
    state: {
        debugModeEnabled: false,
        currentTurnPlayerId: 'player-1',
        nextPlayerId: 'player-2',
        turnTimeRemaining: 60,
        activeParticipantCount: 2,
    },
    participants: [
        { id: hostId, name: 'Host', hasAbandoned: false },
        { id: 'player-2', name: 'Player 2', hasAbandoned: false },
    ],
    config: {
        size: 'MEDIUM',
        numberOfPlayers: 2,
    },
    worldMap: { size: 'MEDIUM', terrain: [], objects: [] },
});

describe('DebugModeGateway', () => {
    let gateway: DebugModeGateway;
    let orchestratorMock: MockType<LiveSessionOrchestrator>;
    let serverMock: MockType<Server>;
    let socketMock: Partial<Socket>;

    beforeEach(async () => {
        jest.clearAllMocks();

        // Mock logger
        jest.spyOn(Logger.prototype, 'warn').mockImplementation();
        jest.spyOn(Logger.prototype, 'error').mockImplementation();

        // Mock implementations
        orchestratorMock = {
            getSession: jest.fn(),
        };

        serverMock = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        };

        socketMock = {
            id: 'host-id',
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                DebugModeGateway,
                {
                    provide: LiveSessionOrchestrator,
                    useValue: orchestratorMock,
                },
            ],
        }).compile();

        gateway = module.get<DebugModeGateway>(DebugModeGateway);
        // Set the mock server manually since it's not injected through the constructor
        (gateway as any).server = serverMock;
    });

    describe('handleToggleDebugMode', () => {
        it('should enable debug mode successfully for host', () => {
            // Arrange
            const mockSession = createMockSession('host-id');
            orchestratorMock.getSession.mockReturnValue(mockSession);

            const payload: DebugModeToggleRequestDto = {
                channelId: 'test-channel',
                enabled: true,
            };

            // Act
            const result = gateway.handleToggleDebugMode(socketMock as unknown as Socket, payload);

            // Assert
            expect(result).toEqual({
                success: true,
                debugModeEnabled: true,
            });
            expect(orchestratorMock.getSession).toHaveBeenCalledWith('test-channel');
            expect(mockSession.state.debugModeEnabled).toBe(true);
            expect(serverMock.to).toHaveBeenCalledWith('test-channel');
            expect(serverMock.emit).toHaveBeenCalledWith(
                DebugModeEventType.DebugModeChanged,
                expect.objectContaining({
                    channelId: 'test-channel',
                    debugModeEnabled: true,
                } as DebugModeChangedEventDto),
            );
        });

        it('should disable debug mode successfully for host', () => {
            // Arrange
            const mockSession = createMockSession('host-id');
            mockSession.state.debugModeEnabled = true; // Already enabled
            orchestratorMock.getSession.mockReturnValue(mockSession);

            const payload: DebugModeToggleRequestDto = {
                channelId: 'test-channel',
                enabled: false,
            };

            // Act
            const result = gateway.handleToggleDebugMode(socketMock as unknown as Socket, payload);

            // Assert
            expect(result).toEqual({
                success: true,
                debugModeEnabled: false,
            });
            expect(mockSession.state.debugModeEnabled).toBe(false);
            expect(serverMock.emit).toHaveBeenCalledWith(
                DebugModeEventType.DebugModeChanged,
                expect.objectContaining({
                    channelId: 'test-channel',
                    debugModeEnabled: false,
                } as DebugModeChangedEventDto),
            );
        });

        it('should fail when session does not exist', () => {
            // Arrange
            orchestratorMock.getSession.mockReturnValue(null);

            const payload: DebugModeToggleRequestDto = {
                channelId: 'non-existent-channel',
                enabled: true,
            };

            // Act
            const result = gateway.handleToggleDebugMode(socketMock as unknown as Socket, payload);

            // Assert
            expect(result).toEqual({
                success: false,
            });
            expect(orchestratorMock.getSession).toHaveBeenCalledWith('non-existent-channel');
            expect(serverMock.to).not.toHaveBeenCalled();
            expect(serverMock.emit).not.toHaveBeenCalled();
        });

        it('should fail when user is not the host', () => {
            // Arrange
            const mockSession = createMockSession('different-host-id');
            orchestratorMock.getSession.mockReturnValue(mockSession);

            const payload: DebugModeToggleRequestDto = {
                channelId: 'test-channel',
                enabled: true,
            };

            // Act
            const result = gateway.handleToggleDebugMode(socketMock as unknown as Socket, payload);

            // Assert
            expect(result).toEqual({
                success: false,
            });
            expect(mockSession.state.debugModeEnabled).toBe(false); // Not changed
            expect(serverMock.to).not.toHaveBeenCalled();
            expect(serverMock.emit).not.toHaveBeenCalled();
        });

        it('should handle errors thrown during processing', () => {
            // Arrange
            orchestratorMock.getSession.mockImplementation(() => {
                throw new Error('Test error');
            });

            const payload: DebugModeToggleRequestDto = {
                channelId: 'test-channel',
                enabled: true,
            };

            // Act
            const result = gateway.handleToggleDebugMode(socketMock as unknown as Socket, payload);

            // Assert
            expect(result).toEqual({
                success: false,
            });
            expect(orchestratorMock.getSession).toHaveBeenCalledWith('test-channel');
            expect(serverMock.to).not.toHaveBeenCalled();
            expect(serverMock.emit).not.toHaveBeenCalled();
        });
    });

    describe('private methods', () => {
        it('should validate session and permissions correctly', () => {
            // Setup for direct testing of private method
            const mockSession = createMockSession('host-id');
            orchestratorMock.getSession.mockReturnValue(mockSession);

            // Access and test private method
            const result = (gateway as any).validateSessionAndPermissions('test-channel', 'host-id');
            expect(result).toEqual({ success: true });
        });

        it('should fail validation when session not found', () => {
            // Setup
            orchestratorMock.getSession.mockReturnValue(null);

            // Access and test private method
            const result = (gateway as any).validateSessionAndPermissions('test-channel', 'host-id');
            expect(result).toEqual({ success: false });
        });

        it('should fail validation when user is not host', () => {
            // Setup
            const mockSession = createMockSession('different-host-id');
            orchestratorMock.getSession.mockReturnValue(mockSession);

            // Access and test private method
            const result = (gateway as any).validateSessionAndPermissions('test-channel', 'host-id');
            expect(result).toEqual({ success: false });
        });

        it('should update session debug mode correctly', () => {
            // Setup
            const mockSession = createMockSession();
            orchestratorMock.getSession.mockReturnValue(mockSession);

            // Test enabling
            (gateway as any).updateSessionDebugMode('test-channel', true);
            expect(mockSession.state.debugModeEnabled).toBe(true);

            // Test disabling
            (gateway as any).updateSessionDebugMode('test-channel', false);
            expect(mockSession.state.debugModeEnabled).toBe(false);
        });

        it('should broadcast debug mode change correctly', () => {
            // Setup
            const channelId = 'test-channel';
            const enabled = true;

            // Test broadcast
            (gateway as any).broadcastDebugModeChange(channelId, enabled);
            expect(serverMock.to).toHaveBeenCalledWith(channelId);
            expect(serverMock.emit).toHaveBeenCalledWith(
                DebugModeEventType.DebugModeChanged,
                expect.objectContaining({
                    channelId,
                    debugModeEnabled: enabled,
                }),
            );
        });

        it('should handle errors correctly', () => {
            // Test with Error object
            const error = new Error('Test error');
            const result = (gateway as any).handleError(error);
            expect(result).toEqual({ success: false });

            // Test with non-Error object
            const nonErrorResult = (gateway as any).handleError('string error');
            expect(nonErrorResult).toEqual({ success: false });
        });

        it('should create error response correctly', () => {
            const message = 'Test error message';
            const result = (gateway as any).createErrorResponse(message);
            expect(result).toEqual({ success: false });
        });
    });
});
