import { GameService } from '@app/modules/game/services/game.service';
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { SessionTransitionService } from '@app/modules/live-session/services/session-transition.service';
import { StartLiveSessionRequestDto } from '@common/dto/room-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { SessionTransitionGateway } from './session-transition.gateway';

describe('SessionTransitionGateway', () => {
    let gateway: SessionTransitionGateway;
    let mockServer: Partial<Server>;
    let mockSessionDependencies: Partial<SessionDependencies>;
    let mockSessionTransitionService: Partial<SessionTransitionService>;
    let mockGameService: Partial<GameService>;
    let mockLogger: Partial<Logger>;
    let mockSessionRegistry: Partial<SessionRegistryService>;

    const mockRoomId = 'test-room-id';
    const mockClientId = 'test-client-id';
    const mockGameId = 'test-game-id';

    beforeEach(async () => {
        mockLogger = {
            log: jest.fn(),
            error: jest.fn(),
            warn: jest.fn(),
        };

        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        };

        mockSessionRegistry = {
            getSession: jest.fn(),
            deleteSession: jest.fn(),
            registerSession: jest.fn(),
            sessionExists: jest.fn(),
            getAllSessions: jest.fn(),
        };

        mockSessionDependencies = {
            sessionRegistry: mockSessionRegistry as SessionRegistryService,
        };

        mockSessionTransitionService = {
            transitionToLiveSession: jest.fn(),
        };

        mockGameService = {
            getGame: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                SessionTransitionGateway,
                {
                    provide: SessionDependencies,
                    useValue: mockSessionDependencies,
                },
                {
                    provide: SessionTransitionService,
                    useValue: mockSessionTransitionService,
                },
                {
                    provide: GameService,
                    useValue: mockGameService,
                },
            ],
        }).compile();

        gateway = module.get<SessionTransitionGateway>(SessionTransitionGateway);
        // Replace the logger with a mock
        (gateway as any).logger = mockLogger;
        // Replace the server with a mock
        (gateway as any).server = mockServer;
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('afterInit', () => {
        it('should log initialization message', () => {
            gateway.afterInit();
            expect(mockLogger.log).toHaveBeenCalledWith('Session Transition Gateway initialized');
        });
    });

    describe('handleStartGame', () => {
        let mockSocket: Partial<Socket>;
        let mockLobby: Partial<GameLobby>;
        let startSessionRequest: StartLiveSessionRequestDto;

        beforeEach(() => {
            mockSocket = {
                id: mockClientId,
            };

            mockLobby = {
                channelId: mockRoomId,
                hostId: mockClientId,
                gameTemplateId: mockGameId,
                players: [{ id: mockClientId }],
                maxPlayers: 4,
            };

            startSessionRequest = {
                roomId: mockRoomId,
            };

            // Mock successful validation
            jest.spyOn(gateway as any, 'validateSessionConstraints').mockResolvedValue(null);
            jest.spyOn(gateway as any, 'initiateGameTransition').mockResolvedValue({ success: true });

            mockSessionRegistry.getSession = jest.fn().mockReturnValue(mockLobby);
        });

        it('should process valid game start request', async () => {
            // Mocking session parameters
            jest.spyOn(gateway as any, 'createSessionParams').mockReturnValue({
                roomId: mockRoomId,
                clientId: mockClientId,
            });

            const result = await gateway.handleStartGame(mockSocket as Socket, startSessionRequest);

            expect(result).toEqual({ success: true });
            expect(gateway['createSessionParams']).toHaveBeenCalledWith(mockClientId, mockRoomId);
            expect(gateway['validateSessionConstraints']).toHaveBeenCalled();
            expect(gateway['initiateGameTransition']).toHaveBeenCalledWith(mockRoomId);
        });

        it('should handle errors during game start', async () => {
            const error = new Error('Test error');
            jest.spyOn(gateway as any, 'processGameStart').mockRejectedValue(error);

            const result = await gateway.handleStartGame(mockSocket as Socket, startSessionRequest);

            expect(result).toEqual({ success: false, reason: 'SERVER_ERROR' });
            expect(mockLogger.error).toHaveBeenCalled();
        });
    });

    describe('validateSessionConstraints', () => {
        const sessionParams = { clientId: mockClientId, roomId: mockRoomId };

        it('should return null for valid constraints', async () => {
            // Mock the validation to return valid result
            jest.spyOn(gateway as any, 'validateLobby').mockReturnValue({ isValid: true });
            jest.spyOn(gateway as any, 'validateGameAvailability').mockResolvedValue(null);

            const result = await gateway['validateSessionConstraints'](sessionParams);

            expect(result).toBeNull();
        });

        it('should return error response for invalid lobby', async () => {
            jest.spyOn(gateway as any, 'validateLobby').mockReturnValue({
                isValid: false,
                response: { success: false, reason: 'LOBBY_NOT_FOUND' },
            });

            const result = await gateway['validateSessionConstraints'](sessionParams);

            expect(result).toEqual({ success: false, reason: 'LOBBY_NOT_FOUND' });
        });
    });
});
