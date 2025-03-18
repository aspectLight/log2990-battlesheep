/* eslint-disable max-lines */
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants';
import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { CompleteCharacterCreationRequestDto, RoomFailureReason, WaitingRoomEvent, WaitingRoomPlayerDto } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { CharacterCreationGateway } from './character-creation.gateway';

describe('CharacterCreationGateway', () => {
    let gateway: CharacterCreationGateway;
    let mockServer: Partial<Server>;
    let mockSocket: Partial<Socket>;
    let mockSessionRegistry: Partial<SessionRegistryService>;
    let mockWaitingRoomService: Partial<WaitingRoomService>;
    let mockGatewayServices: Partial<GatewayServicesConfig>;
    let mockLobby: GameLobby;
    let mockPlayer: LobbyParticipant;
    let mockPlayerDtos: WaitingRoomPlayerDto[];
    let loggerSpy: jest.SpyInstance;

    // Test constants
    const roomId = 'test-room-id';
    const playerId = 'test-player-id';
    const hostId = 'test-host-id';
    const playerName = 'TestPlayer';
    const playerAvatar = Avatar.BluePawn;
    const attributeModifier = Attribute.Attack;
    const MAX_PLAYERS = 4;
    const COMPLETED_PLAYERS_COUNT = 3;
    const attributeValues: Record<Attribute, number> = {
        [Attribute.Attack]: 5,
        [Attribute.Defense]: 3,
        [Attribute.Health]: 7,
        [Attribute.Speed]: 4,
    };

    // Create a valid request DTO
    const createValidRequestDto = (): CompleteCharacterCreationRequestDto => ({
        roomId,
        playerName,
        playerAvatar,
        attributeModifier,
        attributes: attributeValues,
    });

    beforeEach(async () => {
        jest.clearAllMocks();

        // Mock logger
        loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
        jest.spyOn(Logger.prototype, 'warn').mockImplementation();
        jest.spyOn(Logger.prototype, 'debug').mockImplementation();
        jest.spyOn(Logger.prototype, 'error').mockImplementation();

        // Create mock socket
        mockSocket = {
            id: playerId,
            emit: jest.fn(),
        };

        // Create basic player
        mockPlayer = {
            id: playerId,
        };

        // Create mock player DTOs
        mockPlayerDtos = [
            {
                id: playerId,
                name: playerName,
                avatar: playerAvatar,
                attributeModifier,
                attributes: attributeValues,
            },
        ];

        // Create a mock game lobby
        mockLobby = {
            channelId: roomId,
            gameTemplateId: 'test-template-id',
            hostId,
            players: [mockPlayer],
            maxPlayers: MAX_PLAYERS,
            isLocked: false,
            isInLiveMode: false,
        };

        // Create mock server
        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        };

        // Mock session registry service
        mockSessionRegistry = {
            getSession: jest.fn().mockImplementation((id) => (id === roomId ? mockLobby : null)),
            registerSession: jest.fn(),
            deleteSession: jest.fn(),
            sessionExists: jest.fn().mockReturnValue(true),
            getAllSessions: jest.fn().mockReturnValue([mockLobby]),
        };

        // Mock waiting room service
        mockWaitingRoomService = {
            completeCharacterCreation: jest.fn().mockReturnValue(true),
            lockLobby: jest.fn().mockReturnValue(true),
        };

        // Mock gateway services
        mockGatewayServices = {
            lobbyBroadcast: {
                broadcastAvailableCharacters: jest.fn(),
                broadcastLobbyUpdate: jest.fn(),
                logger: new Logger('MockLobbyBroadcast'),
                sessionRegistry: {} as SessionRegistryService,
                avatarManager: {} as any,
                playerDtoMapper: {} as any,
            } as any,
            playerDtoMapper: {
                mapPlayersToDto: jest.fn().mockReturnValue(mockPlayerDtos),
                mapPlayerDtosToParticipants: jest.fn().mockReturnValue(mockPlayerDtos),
            },
            clientRoomMapping: {} as any,
            playerCleanup: {} as any,
        };

        // Create testing module
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CharacterCreationGateway,
                { provide: SessionRegistryService, useValue: mockSessionRegistry },
                { provide: WaitingRoomService, useValue: mockWaitingRoomService },
                { provide: GatewayServicesConfig, useValue: mockGatewayServices },
            ],
        }).compile();

        gateway = module.get<CharacterCreationGateway>(CharacterCreationGateway);

        // Set the server property manually since it's decorated with @WebSocketServer()
        (gateway as any).server = mockServer;
    });

    describe('afterInit', () => {
        it('should initialize the gateway successfully', () => {
            // Act
            gateway.afterInit();

            // Assert
            expect(loggerSpy).toHaveBeenCalledWith('Character Creation Gateway initialized');
        });
    });

    describe('handleCompleteCharacterCreation', () => {
        it('should successfully complete character creation when all validations pass', () => {
            // Arrange
            const validRequest = createValidRequestDto();

            // Act
            const result = gateway.handleCompleteCharacterCreation(mockSocket as Socket, validRequest);

            // Assert
            expect(result).toEqual({
                isJoined: true,
                hostId,
                players: mockPlayerDtos,
            });
            expect(mockWaitingRoomService.completeCharacterCreation).toHaveBeenCalledWith({
                playerId,
                name: playerName,
                avatar: playerAvatar,
                attributeModifier,
                attributes: attributeValues,
            });
            expect(mockGatewayServices.lobbyBroadcast.broadcastAvailableCharacters).toHaveBeenCalledWith(mockServer, roomId);
            expect(mockServer.to).toHaveBeenCalledWith(roomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.PlayersChanged, expect.any(Object));
        });

        it('should return failure when room does not exist', () => {
            // Arrange
            const validRequest = createValidRequestDto();
            mockSessionRegistry.getSession = jest.fn().mockReturnValue(null);

            // Act
            const result = gateway.handleCompleteCharacterCreation(mockSocket as Socket, validRequest);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            });
            expect(mockWaitingRoomService.completeCharacterCreation).not.toHaveBeenCalled();
        });

        it('should return failure when player is not in the room', () => {
            // Arrange
            const validRequest = createValidRequestDto();
            mockLobby.players = [{ id: 'different-player-id' }];

            // Act
            const result = gateway.handleCompleteCharacterCreation(mockSocket as Socket, validRequest);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.PlayerAlreadyInRoom,
            });
            expect(mockWaitingRoomService.completeCharacterCreation).not.toHaveBeenCalled();
        });

        it('should return failure when room is at max capacity', () => {
            // Arrange
            const validRequest = createValidRequestDto();
            const completePlayers: CompleteLobbyParticipant[] = Array(MAX_PLAYERS)
                .fill(null)
                .map((_, i) => ({
                    id: `existing-player-${i}`,
                    name: `Player${i}`,
                    avatar: playerAvatar,
                    attributeModifier,
                    attributes: attributeValues,
                }));
            mockLobby.players = [...completePlayers, mockPlayer];

            // Act
            const result = gateway.handleCompleteCharacterCreation(mockSocket as Socket, validRequest);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomFull,
            });
            expect(mockWaitingRoomService.completeCharacterCreation).not.toHaveBeenCalled();
        });

        it('should return failure when room is locked', () => {
            // Arrange
            const validRequest = createValidRequestDto();
            mockLobby.isLocked = true;

            // Act
            const result = gateway.handleCompleteCharacterCreation(mockSocket as Socket, validRequest);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomLocked,
            });
            expect(mockWaitingRoomService.completeCharacterCreation).not.toHaveBeenCalled();
        });

        it('should return failure when character creation fails in the waiting room service', () => {
            // Arrange
            const validRequest = createValidRequestDto();
            mockWaitingRoomService.completeCharacterCreation = jest.fn().mockReturnValue(false);

            // Act
            const result = gateway.handleCompleteCharacterCreation(mockSocket as Socket, validRequest);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            });
            expect(mockWaitingRoomService.completeCharacterCreation).toHaveBeenCalled();
        });

        it('should handle exceptions gracefully', () => {
            // Arrange
            const validRequest = createValidRequestDto();
            mockSessionRegistry.getSession = jest.fn().mockImplementation(() => {
                throw new Error('Test error');
            });

            // Act
            const result = gateway.handleCompleteCharacterCreation(mockSocket as Socket, validRequest);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            });
            expect(jest.spyOn(Logger.prototype, 'error')).toHaveBeenCalled();
        });
    });

    describe('Room auto-lock functionality', () => {
        it('should auto-lock room when max players have completed', () => {
            // Arrange
            const validRequest = createValidRequestDto();
            const completePlayers: CompleteLobbyParticipant[] = Array(COMPLETED_PLAYERS_COUNT)
                .fill(null)
                .map((_, i) => ({
                    id: `existing-player-${i}`,
                    name: `Player${i}`,
                    avatar: playerAvatar,
                    attributeModifier,
                    attributes: attributeValues,
                }));
            mockLobby.players = [...completePlayers, mockPlayer];

            // Mock to make all players appear as completed after character creation
            mockGatewayServices.playerDtoMapper.mapPlayersToDto = jest.fn().mockReturnValue([
                ...mockPlayerDtos,
                ...Array(COMPLETED_PLAYERS_COUNT)
                    .fill(null)
                    .map((_, i) => ({
                        id: `existing-player-${i}`,
                        name: `Player${i}`,
                        avatar: playerAvatar,
                        attributeModifier,
                        attributes: attributeValues,
                    })),
            ]);

            // Mock countCompletedParticipants directly instead of using jest.mock
            jest.spyOn(gateway as any, 'shouldLockRoom').mockReturnValue(true);

            // Act
            gateway.handleCompleteCharacterCreation(mockSocket as Socket, validRequest);

            // Assert
            expect(mockWaitingRoomService.lockLobby).toHaveBeenCalledWith(roomId);
            expect(mockServer.to).toHaveBeenCalledWith(roomId);
            expect(mockServer.emit).toHaveBeenCalledWith(
                WaitingRoomEvent.RoomLockStatusChanged,
                expect.objectContaining({
                    roomId,
                    isLocked: true,
                }),
            );
        });

        it('should not auto-lock room when maximum players have not completed', () => {
            // Arrange
            const validRequest = createValidRequestDto();
            const completePlayers: CompleteLobbyParticipant[] = Array(2)
                .fill(null)
                .map((_, i) => ({
                    id: `existing-player-${i}`,
                    name: `Player${i}`,
                    avatar: playerAvatar,
                    attributeModifier,
                    attributes: attributeValues,
                }));
            mockLobby.players = [...completePlayers, mockPlayer];

            // Mock shouldLockRoom to return false
            jest.spyOn(gateway as any, 'shouldLockRoom').mockReturnValue(false);

            // Act
            gateway.handleCompleteCharacterCreation(mockSocket as Socket, validRequest);

            // Assert
            expect(mockWaitingRoomService.lockLobby).not.toHaveBeenCalled();
        });

        it('should not attempt to auto-lock an already locked room', () => {
            // Arrange
            const validRequest = createValidRequestDto();
            mockLobby.isLocked = true;
            mockSessionRegistry.getSession = jest
                .fn()
                .mockImplementationOnce(() => ({
                    ...mockLobby,
                    isLocked: false, // First call for validation
                }))
                .mockImplementationOnce(() => ({
                    ...mockLobby,
                    isLocked: true, // Second call for auto-lock check
                }));

            // Act
            gateway.handleCompleteCharacterCreation(mockSocket as Socket, validRequest);

            // Assert
            expect(mockWaitingRoomService.lockLobby).not.toHaveBeenCalled();
        });

        it('should handle auto-lock exceptions gracefully', () => {
            // Arrange
            const testRoomId = 'test-room-id';
            const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
            const debugSpy = jest.spyOn(Logger.prototype, 'debug').mockImplementation();
            const mockError = new Error('Test error during auto-lock');
            mockError.stack = 'Test stack trace';

            // Create a mock for getLobbyForAutoLock that throws an error
            const originalGetLobbyMethod = gateway['getLobbyForAutoLock'];
            gateway['getLobbyForAutoLock'] = jest.fn().mockImplementation(() => {
                throw mockError;
            });

            try {
                // Act
                gateway['checkRoomAutoLock'](testRoomId);
            } finally {
                // Restore the original method
                gateway['getLobbyForAutoLock'] = originalGetLobbyMethod;
            }

            // Assert
            expect(errorSpy).toHaveBeenCalledWith('Error in auto-lock check: Test error during auto-lock');
            expect(debugSpy).toHaveBeenCalledWith('Test stack trace');
        });

        it('should handle auto-lock failure gracefully', () => {
            // Arrange
            const validRequest = createValidRequestDto();
            const warnSpy = jest.spyOn(Logger.prototype, 'warn');

            // Make shouldLockRoom return true to trigger the lock attempt
            jest.spyOn(gateway as any, 'shouldLockRoom').mockReturnValue(true);

            // Make the lock operation fail
            mockWaitingRoomService.lockLobby = jest.fn().mockReturnValue(false);

            // Act
            gateway.handleCompleteCharacterCreation(mockSocket as Socket, validRequest);

            // Assert
            expect(mockWaitingRoomService.lockLobby).toHaveBeenCalledWith(roomId);
            expect(warnSpy).toHaveBeenCalled();
        });

        it('should handle room not found during auto-lock check', () => {
            // Arrange
            const warnSpy = jest.spyOn(Logger.prototype, 'warn');

            // Directly test the method
            const result = (gateway as any).getLobbyForAutoLock('non-existent-room');

            // Assert
            expect(result).toBeNull();
            expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Cannot check auto-lock: Room non-existent-room not found'));
        });

        it('should skip auto-lock check when room is already locked', () => {
            // Arrange
            const debugSpy = jest.spyOn(Logger.prototype, 'debug');
            mockLobby.isLocked = true;
            mockSessionRegistry.getSession = jest.fn().mockReturnValue(mockLobby);

            // Directly test the method
            const result = (gateway as any).getLobbyForAutoLock(roomId);

            // Assert
            expect(result).toBeNull();
            expect(debugSpy).toHaveBeenCalledWith(expect.stringContaining('is already locked, skipping auto-lock check'));
        });
    });

    describe('Private method tests', () => {
        it('should build character parameters correctly', () => {
            // Arrange
            const validRequest: CompleteCharacterCreationRequestDto = {
                roomId,
                playerName,
                playerAvatar,
                attributeModifier,
                attributes: attributeValues,
            };

            // Act
            const result = (gateway as any).buildCharacterParams(playerId, validRequest);

            // Assert
            expect(result).toEqual({
                playerId,
                name: playerName,
                avatar: playerAvatar,
                attributeModifier,
                attributes: attributeValues,
            });
        });

        it('should create a failure response correctly', () => {
            // Act
            const result = (gateway as any).createFailureResponse(RoomFailureReason.RoomNotFound);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            });
        });

        it('should log room state correctly', () => {
            // Arrange
            const debugSpy = jest.spyOn(Logger.prototype, 'debug');

            // Act
            (gateway as any).logRoomState(mockLobby);

            // Assert
            expect(debugSpy).toHaveBeenCalled();
        });

        it('should handle gateway errors correctly', () => {
            // Arrange
            const errorSpy = jest.spyOn(Logger.prototype, 'error');
            const error = new Error('Test error');

            // Act
            (gateway as any).handleGatewayError('Test message', error);

            // Assert
            expect(errorSpy).toHaveBeenCalledWith('Test message: Test error');
        });

        it('should handle gateway errors without stack trace', () => {
            // Arrange
            const errorSpy = jest.spyOn(Logger.prototype, 'error');
            const debugSpy = jest.spyOn(Logger.prototype, 'debug');

            // Act
            (gateway as any).handleGatewayError('Test message', 'string error');

            // Assert
            expect(errorSpy).toHaveBeenCalledWith('Test message: Unknown error');
            expect(debugSpy).not.toHaveBeenCalled();
        });

        it('should return false for unsuccessful state update', () => {
            // Act
            const result = (gateway as any).isStateUpdateSuccessful({ success: false });

            // Assert
            expect(result).toBe(false);
        });

        it('should get updated state info', () => {
            // Arrange
            jest.spyOn(gateway as any, 'broadcastUpdatedState').mockReturnValue({ success: true, lobby: mockLobby, playerDtos: mockPlayerDtos });

            // Act
            const result = (gateway as any).getUpdatedStateInfo(roomId);

            // Assert
            expect(result).toEqual({ success: true, lobby: mockLobby, playerDtos: mockPlayerDtos });
        });

        it('should generate success response correctly', () => {
            // Arrange
            const broadcastResult = { success: true, lobby: mockLobby, playerDtos: mockPlayerDtos };

            // Act
            const result = (gateway as any).generateSuccessResponse(roomId, broadcastResult);

            // Assert
            expect(result).toEqual({
                isJoined: true,
                hostId,
                players: mockPlayerDtos,
            });
        });

        it('should handle state update', () => {
            // Arrange
            jest.spyOn(gateway as any, 'getUpdatedStateInfo').mockReturnValue({ success: true, lobby: mockLobby, playerDtos: mockPlayerDtos });
            jest.spyOn(gateway as any, 'generateSuccessResponse').mockReturnValue({
                isJoined: true,
                hostId,
                players: mockPlayerDtos,
            });

            // Act
            const result = (gateway as any).handleStateUpdate(roomId);

            // Assert
            expect(result).toEqual({
                isJoined: true,
                hostId,
                players: mockPlayerDtos,
            });
        });

        it('should handle state update failure', () => {
            // Arrange
            jest.spyOn(gateway as any, 'getUpdatedStateInfo').mockReturnValue({ success: false });

            // Act
            const result = (gateway as any).handleStateUpdate(roomId);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            });
        });

        it('should handle gateway errors with stack trace', () => {
            // Arrange
            const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
            const debugSpy = jest.spyOn(Logger.prototype, 'debug').mockImplementation();
            const mockError = new Error('Test error message');
            mockError.stack = 'Test stack trace';

            // Act
            (gateway as any).handleGatewayError('Test prefix', mockError);

            // Assert
            expect(errorSpy).toHaveBeenCalledWith('Test prefix: Test error message');
            expect(debugSpy).toHaveBeenCalledWith('Test stack trace');
        });

        it('should handle validateSessionAndPlayer with no valid lobby', () => {
            // Arrange
            const validations: any[] = [
                { isValid: true, lobby: undefined },
                { isValid: true, lobby: undefined },
            ];

            // Mock the runValidationSequence method to return our test validations
            jest.spyOn(gateway as any, 'runValidationSequence').mockReturnValue(validations);

            // Act
            const result = (gateway as any).validateSessionAndPlayer({ roomId: 'test-room', playerId: 'test-player' });

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.lobby).toBeUndefined();
        });
    });
});
