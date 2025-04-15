/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as participantCompletionGuard from '@app/modules/live-session/guards/participant-completion.guard';
import { CharacterCreationParams } from '@app/modules/live-session/interfaces/player.interfaces';
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { CompleteLobbyParticipant } from '@app/modules/live-session/models/participants.model';
import { AvatarManagerService } from '@app/modules/live-session/services/avatar-manager/avatar-manager.service';
import { PlayerDtoMapperService } from '@app/modules/live-session/services/player-dto-mapper/player-dto-mapper.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room/waiting-room.service';
import { safeAsync } from '@app/modules/live-session/utils/async-utils';
import { RoomValidator } from '@app/modules/live-session/validators/room/room.validator';
import { CompleteCharacterCreationRequestDto, RoomFailureReason, WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { CharacterCreationGateway } from './character-creation.gateway';

// Mock the safeAsync function
jest.mock('@app/modules/live-session/utils/async-utils', () => ({
    safeAsync: jest.fn().mockImplementation((callback) => callback().then((data) => ({ data, error: null }))),
}));

describe('CharacterCreationGateway', () => {
    let gateway: CharacterCreationGateway;
    let sessionRegistry: SessionRegistryService;
    let waitingRoomService: WaitingRoomService;
    let playerDtoMapper: PlayerDtoMapperService;
    let avatarManager: AvatarManagerService;
    let server: Server;

    // Mock data
    const mockRoomId = 'room123';
    const mockPlayerId = 'player123';
    const mockHostId = 'host123';
    const mockAvatar = Avatar.BluePawn;
    const mockSocket = {
        id: mockPlayerId,
    } as Socket;

    const mockPlayer: CompleteLobbyParticipant = {
        id: mockPlayerId,
        name: 'Test Player',
        avatar: mockAvatar,
        attributeModifier: Attribute.Health,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 8,
            [Attribute.Attack]: 6,
            [Attribute.Defense]: 7,
        },
    };

    const mockLobby: Partial<GameLobby> = {
        channelId: mockRoomId,
        hostId: mockHostId,
        players: [{ id: mockPlayerId }, { id: 'player456' }],
        isLocked: false,
        maxPlayers: 4,
    };

    const mockCompleteLobby: Partial<GameLobby> = {
        ...mockLobby,
        players: [
            mockPlayer,
            { id: 'player456', name: 'Player 2', avatar: Avatar.RedPawn, attributeModifier: Attribute.Attack, attributes: {} as any },
        ],
    };

    const mockCharacterCreationRequest: CompleteCharacterCreationRequestDto = {
        roomId: mockRoomId,
        playerName: 'Test Player',
        playerAvatar: mockAvatar,
        attributeModifier: Attribute.Health,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 8,
            [Attribute.Attack]: 6,
            [Attribute.Defense]: 7,
        },
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CharacterCreationGateway,
                {
                    provide: SessionRegistryService,
                    useValue: {
                        getSession: jest.fn(),
                    },
                },
                {
                    provide: WaitingRoomService,
                    useValue: {
                        completeCharacterCreation: jest.fn(),
                        lockLobby: jest.fn(),
                    },
                },
                {
                    provide: PlayerDtoMapperService,
                    useValue: {
                        mapPlayersToDto: jest.fn(),
                        mapPlayerDtosToParticipants: jest.fn(),
                    },
                },
                {
                    provide: AvatarManagerService,
                    useValue: {
                        getAvailableAvatars: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<CharacterCreationGateway>(CharacterCreationGateway);
        sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
        waitingRoomService = module.get<WaitingRoomService>(WaitingRoomService);
        playerDtoMapper = module.get<PlayerDtoMapperService>(PlayerDtoMapperService);
        avatarManager = module.get<AvatarManagerService>(AvatarManagerService);

        // Mock server
        server = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
        } as unknown as Server;

        // Use reflection to set private properties
        Object.defineProperty(gateway, 'server', { value: server });
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('handleCompleteCharacterCreation', () => {
        it('should successfully complete character creation', async () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as any);
            jest.spyOn(waitingRoomService, 'completeCharacterCreation').mockReturnValue(true);

            const mockPlayerDtos = [{ id: mockPlayerId, name: 'Test Player' }];
            jest.spyOn(playerDtoMapper, 'mapPlayersToDto').mockReturnValue(mockPlayerDtos);
            jest.spyOn(playerDtoMapper, 'mapPlayerDtosToParticipants').mockReturnValue([{ id: mockPlayerId }] as any);

            jest.spyOn(avatarManager, 'getAvailableAvatars').mockReturnValue([Avatar.RedPawn]);

            // Act
            const result = await gateway.handleCompleteCharacterCreation(mockSocket, mockCharacterCreationRequest);

            // Assert
            expect(result).toEqual({
                isJoined: true,
                hostId: mockHostId,
                players: mockPlayerDtos,
            });

            // Verify character creation was processed
            expect(waitingRoomService.completeCharacterCreation).toHaveBeenCalledWith({
                playerId: mockPlayerId,
                name: mockCharacterCreationRequest.playerName,
                avatar: mockCharacterCreationRequest.playerAvatar,
                attributeModifier: mockCharacterCreationRequest.attributeModifier,
                attributes: mockCharacterCreationRequest.attributes,
            });

            // Verify broadcasts were sent
            expect(playerDtoMapper.mapPlayersToDto).toHaveBeenCalled();
            expect(server.to).toHaveBeenCalledWith(mockRoomId);
            expect(server.to(mockRoomId).emit).toHaveBeenCalledWith(WaitingRoomEvent.PlayersChanged, expect.any(Object));
            expect(server.to(mockRoomId).emit).toHaveBeenCalledWith(WaitingRoomEvent.AvailableCharactersChanged, expect.any(Object));
        });

        it('should return failure if the room is not found', async () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

            // Act
            const result = await gateway.handleCompleteCharacterCreation(mockSocket, mockCharacterCreationRequest);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            });
            expect(waitingRoomService.completeCharacterCreation).not.toHaveBeenCalled();
        });

        it('should return failure if the room is locked', async () => {
            // Arrange
            const lockedLobby = { ...mockLobby, isLocked: true };
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(lockedLobby as any);

            // Act
            const result = await gateway.handleCompleteCharacterCreation(mockSocket, mockCharacterCreationRequest);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomLocked,
            });
            expect(waitingRoomService.completeCharacterCreation).not.toHaveBeenCalled();
        });

        it('should return failure if the room is full', async () => {
            // Arrange
            const mockFullLobby = {
                ...mockLobby,
                maxPlayers: 2,
                players: [
                    mockPlayer,
                    {
                        id: 'player456',
                        name: 'Player 2',
                        avatar: Avatar.RedPawn,
                        attributeModifier: Attribute.Attack,
                        attributes: {} as any,
                    },
                ],
            };
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockFullLobby as any);

            // Act
            const result = await gateway.handleCompleteCharacterCreation(mockSocket, mockCharacterCreationRequest);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomFull,
            });
            expect(waitingRoomService.completeCharacterCreation).not.toHaveBeenCalled();
        });

        it('should return failure if the player is not in the room', async () => {
            // Arrange
            const differentPlayerId = 'different-player';
            const mockSocketWithDifferentId = { id: differentPlayerId } as Socket;

            // Mock the RoomValidator to return the correct validation result
            jest.spyOn(RoomValidator, 'validate').mockReturnValue({
                isValid: false,
                reason: RoomFailureReason.PlayerAlreadyInRoom,
            });

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as any);

            // Act
            const result = await gateway.handleCompleteCharacterCreation(mockSocketWithDifferentId, mockCharacterCreationRequest);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.PlayerAlreadyInRoom,
            });
            expect(waitingRoomService.completeCharacterCreation).not.toHaveBeenCalled();
        });

        it('should return failure if character creation fails', async () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as any);

            // Mock validator to return valid response
            jest.spyOn(RoomValidator, 'validate').mockReturnValue({
                isValid: true,
            });

            // Mock character creation to fail
            jest.spyOn(waitingRoomService, 'completeCharacterCreation').mockReturnValue(false);

            // Act
            const result = await gateway.handleCompleteCharacterCreation(mockSocket, mockCharacterCreationRequest);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.ServerError,
            });
        });

        it('should return failure if an error occurs during processing', async () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as any);

            // Mock safeAsync to return an error
            (safeAsync as jest.Mock).mockResolvedValueOnce({ error: new Error('Test error'), data: null });

            // Act
            const result = await gateway.handleCompleteCharacterCreation(mockSocket, mockCharacterCreationRequest);

            // Assert
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.ServerError,
            });
        });

        it('should auto-lock room when max players is reached', async () => {
            // Arrange
            const mockAlmostFullLobby = {
                ...mockLobby,
                maxPlayers: 3,
                players: [
                    mockPlayer,
                    {
                        id: 'player456',
                        name: 'Player 2',
                        avatar: Avatar.RedPawn,
                        attributeModifier: Attribute.Attack,
                        attributes: {} as any,
                    },
                ],
            };

            const mockFullLobby = {
                ...mockAlmostFullLobby,
                players: [
                    ...mockAlmostFullLobby.players,
                    {
                        id: mockPlayerId,
                        name: 'Player 3',
                        avatar: Avatar.YellowPawn,
                        attributeModifier: Attribute.Defense,
                        attributes: {} as any,
                    },
                ],
            };

            // First mock the validator to return valid
            jest.spyOn(RoomValidator, 'validate').mockReturnValue({
                isValid: true,
            });

            // Second mock the completion of character creation
            jest.spyOn(waitingRoomService, 'completeCharacterCreation').mockReturnValue(true);

            // Third mock the lockLobby call
            jest.spyOn(waitingRoomService, 'lockLobby').mockReturnValue(true);

            // Fourth mock the sessionRegistry.getSession calls
            jest.spyOn(sessionRegistry, 'getSession')
                .mockReturnValueOnce(mockAlmostFullLobby as any) // First call during processCharacterCreation
                .mockReturnValueOnce(mockFullLobby as any) // Second call during checkRoomAutoLock
                .mockReturnValue(mockFullLobby as any); // Third call during getBroadcastResponse

            // Fifth mock the mapPlayersToDto call
            const mockPlayerDtos = [{ id: mockPlayerId, name: 'Test Player' }];
            jest.spyOn(playerDtoMapper, 'mapPlayersToDto').mockReturnValue(mockPlayerDtos);

            // Sixth mock the mapPlayerDtosToParticipants call
            jest.spyOn(playerDtoMapper, 'mapPlayerDtosToParticipants').mockReturnValue([{ id: mockPlayerId }] as any);

            // Seventh mock the getAvailableAvatars call
            jest.spyOn(avatarManager, 'getAvailableAvatars').mockReturnValue([Avatar.RedPawn]);

            // Eighth mock the safeAsync call
            (safeAsync as jest.Mock).mockImplementation((callback) => callback().then((data) => ({ data, error: null })));

            // Ninth create a spy for countCompletedParticipants
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            jest.spyOn(participantCompletionGuard, 'countCompletedParticipants').mockReturnValue(3); // Mock it to return 3 to trigger auto-lock

            // Act
            const result = await gateway.handleCompleteCharacterCreation(mockSocket, mockCharacterCreationRequest);

            // Assert
            expect(result).toEqual({
                isJoined: true,
                hostId: mockHostId,
                players: mockPlayerDtos,
            });

            // Verify the lock was called
            expect(waitingRoomService.lockLobby).toHaveBeenCalledWith(mockRoomId);

            // Verify room full notification was sent
            expect(server.to).toHaveBeenCalledWith(mockRoomId);
            expect(server.to(mockRoomId).emit).toHaveBeenCalledWith(
                WaitingRoomEvent.RoomFull,
                expect.objectContaining({
                    roomId: mockRoomId,
                    maxPlayers: 3,
                    currentPlayers: 3,
                }),
            );
        });
    });

    describe('broadcastLobbyUpdate', () => {
        it('should broadcast updated players when lobby exists', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockCompleteLobby as any);
            const mockPlayerDtos = [{ id: mockPlayerId, name: 'Test Player' }];
            jest.spyOn(playerDtoMapper, 'mapPlayersToDto').mockReturnValue(mockPlayerDtos);
            jest.spyOn(playerDtoMapper, 'mapPlayerDtosToParticipants').mockReturnValue([{ id: mockPlayerId }] as any);

            // Act
            gateway.broadcastLobbyUpdate(mockRoomId);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(playerDtoMapper.mapPlayersToDto).toHaveBeenCalledWith(mockCompleteLobby.players);
            expect(server.to).toHaveBeenCalledWith(mockRoomId);
            expect(server.to(mockRoomId).emit).toHaveBeenCalledWith(
                WaitingRoomEvent.PlayersChanged,
                expect.objectContaining({
                    roomId: mockRoomId,
                    participants: expect.any(Array),
                }),
            );
        });

        it('should do nothing if lobby does not exist', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

            // Act
            gateway.broadcastLobbyUpdate(mockRoomId);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(playerDtoMapper.mapPlayersToDto).not.toHaveBeenCalled();
            expect(server.to).not.toHaveBeenCalled();
        });
    });

    describe('private methods', () => {
        describe('processCharacterCreation', () => {
            it('should build character params correctly', async () => {
                // Arrange
                // Set up mocks needed for the test to run
                jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as any);
                jest.spyOn(RoomValidator, 'validate').mockReturnValue({ isValid: true });

                // Create a spy for waitingRoomService.completeCharacterCreation to capture the params
                const completeCharacterCreationSpy = jest.spyOn(waitingRoomService, 'completeCharacterCreation').mockReturnValue(true);

                // Mock the playerDtoMapper to return the expected values
                const mockPlayerDtos = [{ id: mockPlayerId, name: 'Test Player' }];
                jest.spyOn(playerDtoMapper, 'mapPlayersToDto').mockReturnValue(mockPlayerDtos);

                // Mock safeAsync for this test
                (safeAsync as jest.Mock).mockImplementation((callback) => callback().then((data) => ({ data, error: null })));

                // Act - call the public method
                await gateway.handleCompleteCharacterCreation(mockSocket, mockCharacterCreationRequest);

                // Assert - verify the params passed to completeCharacterCreation
                const expectedParams: CharacterCreationParams = {
                    playerId: mockPlayerId,
                    name: mockCharacterCreationRequest.playerName,
                    avatar: mockCharacterCreationRequest.playerAvatar,
                    attributeModifier: mockCharacterCreationRequest.attributeModifier,
                    attributes: mockCharacterCreationRequest.attributes,
                };

                expect(completeCharacterCreationSpy).toHaveBeenCalledWith(expectedParams);
            });

            it('should use ServerError as fallback when validation fails without a reason', async () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-shadow
                const mockLobby = {
                    id: 'room123',
                    channelId: 'channel123',
                    gameTemplateId: 'template123',
                    hostId: 'host123',
                    players: [],
                    maxPlayers: 4,
                    isLocked: false,
                } as GameLobby;

                // eslint-disable-next-line @typescript-eslint/no-shadow
                const mockPlayerId = 'player123';
                const mockData = {
                    roomId: 'room123',
                    playerName: 'Test Player',
                    playerAvatar: Avatar.BlueArcher,
                    attributeModifier: Attribute.Attack,
                    attributes: {
                        [Attribute.Health]: 10,
                        [Attribute.Speed]: 10,
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 10,
                    },
                } as CompleteCharacterCreationRequestDto;

                jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
                jest.spyOn(RoomValidator, 'validate').mockReturnValue({ isValid: false });

                const completeCharacterCreationSpy = jest.spyOn(waitingRoomService, 'completeCharacterCreation');

                // Act
                const result = await (gateway as any).processCharacterCreation(mockPlayerId, mockData);

                // Assert
                expect(result).toEqual({
                    isJoined: false,
                    reason: RoomFailureReason.ServerError,
                });
                expect(completeCharacterCreationSpy).not.toHaveBeenCalled();
            });
        });

        describe('lockRoom', () => {
            it('should lock the room and broadcast lock status', () => {
                // Arrange
                jest.spyOn(waitingRoomService, 'lockLobby').mockReturnValue(true);

                // Act
                (gateway as any).lockRoom(mockRoomId);

                // Assert
                expect(waitingRoomService.lockLobby).toHaveBeenCalledWith(mockRoomId);
                expect(server.to).toHaveBeenCalledWith(mockRoomId);
                expect(server.to(mockRoomId).emit).toHaveBeenCalledWith(
                    WaitingRoomEvent.RoomLockStatusChanged,
                    expect.objectContaining({
                        roomId: mockRoomId,
                        isLocked: true,
                    }),
                );
            });

            it('should do nothing if locking fails', () => {
                // Arrange
                jest.spyOn(waitingRoomService, 'lockLobby').mockReturnValue(false);

                // Act
                (gateway as any).lockRoom(mockRoomId);

                // Assert
                expect(waitingRoomService.lockLobby).toHaveBeenCalledWith(mockRoomId);
                expect(server.to).not.toHaveBeenCalled();
            });
        });

        describe('broadcastPlayersChanged', () => {
            it('should broadcast player changes to all clients in the room', () => {
                // Arrange
                const mockPlayerDtos = [{ id: mockPlayerId, name: 'Test Player' }];
                jest.spyOn(playerDtoMapper, 'mapPlayerDtosToParticipants').mockReturnValue([{ id: mockPlayerId }] as any);

                // Act
                (gateway as any).broadcastPlayersChanged(mockRoomId, mockPlayerDtos);

                // Assert
                expect(playerDtoMapper.mapPlayerDtosToParticipants).toHaveBeenCalledWith(mockPlayerDtos);
                expect(server.to).toHaveBeenCalledWith(mockRoomId);
                expect(server.to(mockRoomId).emit).toHaveBeenCalledWith(
                    WaitingRoomEvent.PlayersChanged,
                    expect.objectContaining({
                        roomId: mockRoomId,
                        participants: expect.any(Array),
                    }),
                );
            });
        });

        describe('broadcastAvailableCharacters', () => {
            it('should broadcast available avatars to all clients in the room', () => {
                // Arrange
                jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as any);
                const availableAvatars = [Avatar.RedPawn, Avatar.BluePawn];
                jest.spyOn(avatarManager, 'getAvailableAvatars').mockReturnValue(availableAvatars);

                // Act
                (gateway as any).broadcastAvailableCharacters(mockRoomId);

                // Assert
                expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
                expect(avatarManager.getAvailableAvatars).toHaveBeenCalledWith(mockRoomId);
                expect(server.to).toHaveBeenCalledWith(mockRoomId);
                expect(server.to(mockRoomId).emit).toHaveBeenCalledWith(
                    WaitingRoomEvent.AvailableCharactersChanged,
                    expect.objectContaining({
                        roomId: mockRoomId,
                        avatars: availableAvatars,
                    }),
                );
            });

            it('should do nothing if lobby does not exist', () => {
                // Arrange
                jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

                // Act
                (gateway as any).broadcastAvailableCharacters(mockRoomId);

                // Assert
                expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
                expect(avatarManager.getAvailableAvatars).not.toHaveBeenCalled();
                expect(server.to).not.toHaveBeenCalled();
            });
        });

        describe('getBroadcastResponse', () => {
            it('should return RoomNotFound response when lobby does not exist', () => {
                // Arrange
                jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(undefined);

                // Act
                const result = (gateway as any).getBroadcastResponse('nonexistent-room');

                // Assert
                expect(result).toEqual({
                    isJoined: false,
                    reason: RoomFailureReason.RoomNotFound,
                });
            });

            it('should return joined response and broadcast updates when lobby exists', () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-shadow
                const mockLobby = {
                    channelId: 'channel123',
                    gameTemplateId: 'template123',
                    hostId: 'host123',
                    players: [],
                    maxPlayers: 4,
                } as GameLobby;

                const mockPlayerDtos = [{ id: 'player1', name: 'Player 1' }];

                jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
                jest.spyOn(playerDtoMapper, 'mapPlayersToDto').mockReturnValue(mockPlayerDtos);
                const broadcastPlayersSpy = jest.spyOn(gateway as any, 'broadcastPlayersChanged').mockImplementation();
                const broadcastAvatarsSpy = jest.spyOn(gateway as any, 'broadcastAvailableCharacters').mockImplementation();

                // Act
                const result = (gateway as any).getBroadcastResponse('room123');

                // Assert
                expect(result).toEqual({
                    isJoined: true,
                    hostId: 'host123',
                    players: mockPlayerDtos,
                });
                expect(broadcastPlayersSpy).toHaveBeenCalledWith('room123', mockPlayerDtos);
                expect(broadcastAvatarsSpy).toHaveBeenCalledWith('room123');
            });
        });

        describe('checkRoomAutoLock', () => {
            it('should not lock the room when players count is less than max', () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-shadow
                const mockLobby = {
                    channelId: 'channel123',
                    gameTemplateId: 'template123',
                    hostId: 'host123',
                    players: [{ id: 'player1', name: 'Player 1' }],
                    maxPlayers: 4,
                    isLocked: false,
                } as GameLobby;

                jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);

                // Mock countCompletedParticipants to return 1
                jest.spyOn(participantCompletionGuard, 'countCompletedParticipants').mockReturnValue(1);

                const lockRoomSpy = jest.spyOn(gateway as any, 'lockRoom').mockImplementation();
                const serverToEmitSpy = jest.spyOn(server.to('room123'), 'emit').mockImplementation();

                // Act
                (gateway as any).checkRoomAutoLock('room123');

                // Assert
                expect(lockRoomSpy).not.toHaveBeenCalled();
                expect(serverToEmitSpy).not.toHaveBeenCalled();
            });

            it('should do nothing if lobby is already locked', () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-shadow
                const mockLobby = {
                    channelId: 'channel123',
                    gameTemplateId: 'template123',
                    hostId: 'host123',
                    players: [],
                    maxPlayers: 4,
                    isLocked: true,
                } as GameLobby;

                jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
                const lockRoomSpy = jest.spyOn(gateway as any, 'lockRoom').mockImplementation();

                // Act
                (gateway as any).checkRoomAutoLock('room123');

                // Assert
                expect(lockRoomSpy).not.toHaveBeenCalled();
            });

            it('should do nothing if lobby does not exist', () => {
                // Arrange
                jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(undefined);
                const lockRoomSpy = jest.spyOn(gateway as any, 'lockRoom').mockImplementation();

                // Act
                (gateway as any).checkRoomAutoLock('room123');

                // Assert
                expect(lockRoomSpy).not.toHaveBeenCalled();
            });
        });
    });
});
