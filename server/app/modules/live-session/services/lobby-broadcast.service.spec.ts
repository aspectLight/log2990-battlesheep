import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { AvatarManagerService } from './avatar-manager.service';
import { EventBusService } from './event-bus.service';
import { LobbyBroadcastService } from './lobby-broadcast.service';
import { PlayerDtoMapperService } from './player-dto-mapper.service';

// Define mock interfaces for cleaner test typing
interface MockSessionRegistry {
    getSession: jest.Mock;
    registerSession: jest.Mock;
    deleteSession: jest.Mock;
    sessionExists: jest.Mock;
    getAllSessions: jest.Mock;
}

interface MockEventBus {
    emit: jest.Mock;
    setMaxListeners: jest.Mock;
    on: jest.Mock;
    unsubscribeAll: jest.Mock;
    onModuleDestroy: jest.Mock;
}

interface MockAvatarManager {
    getAvailableAvatars: jest.Mock;
    isAvatarAvailable: jest.Mock;
    claimAvatar: jest.Mock;
    releaseAvatar: jest.Mock;
    cleanupRoom: jest.Mock;
}

interface MockPlayerDtoMapper {
    mapPlayersToDto: jest.Mock;
    mapPlayerDtosToParticipants: jest.Mock;
}

interface MockGameLobby {
    channelId: string;
    gameTemplateId: string;
    hostId: string;
    players: unknown[];
    maxPlayers: number;
}

describe('LobbyBroadcastService', () => {
    let service: LobbyBroadcastService;
    let eventBusMock: MockEventBus;
    let sessionRegistryMock: MockSessionRegistry;
    let avatarManagerMock: MockAvatarManager;
    let playerDtoMapperMock: MockPlayerDtoMapper;
    let serverMock: Partial<Server>;

    beforeEach(async () => {
        const eventBusMockImpl = {
            emit: jest.fn(),
            setMaxListeners: jest.fn(),
            on: jest.fn(),
            unsubscribeAll: jest.fn(),
            onModuleDestroy: jest.fn(),
        };

        const sessionRegistryMockImpl = {
            getSession: jest.fn(),
            registerSession: jest.fn(),
            deleteSession: jest.fn(),
            sessionExists: jest.fn(),
            getAllSessions: jest.fn(),
        };

        const avatarManagerMockImpl = {
            getAvailableAvatars: jest.fn(),
            isAvatarAvailable: jest.fn(),
            claimAvatar: jest.fn(),
            releaseAvatar: jest.fn(),
            cleanupRoom: jest.fn(),
        };

        const playerDtoMapperMockImpl = {
            mapPlayersToDto: jest.fn(),
            mapPlayerDtosToParticipants: jest.fn(),
        };

        serverMock = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        };

        eventBusMock = eventBusMockImpl as MockEventBus;
        sessionRegistryMock = sessionRegistryMockImpl as MockSessionRegistry;
        avatarManagerMock = avatarManagerMockImpl as MockAvatarManager;
        playerDtoMapperMock = playerDtoMapperMockImpl as MockPlayerDtoMapper;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                LobbyBroadcastService,
                {
                    provide: EventBusService,
                    useValue: eventBusMock,
                },
                {
                    provide: SessionRegistryService,
                    useValue: sessionRegistryMock,
                },
                {
                    provide: AvatarManagerService,
                    useValue: avatarManagerMock,
                },
                {
                    provide: PlayerDtoMapperService,
                    useValue: playerDtoMapperMock,
                },
            ],
        }).compile();

        service = module.get<LobbyBroadcastService>(LobbyBroadcastService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('broadcastLobbyUpdate', () => {
        it('should broadcast player changes to the room', () => {
            const roomId = 'room-123';
            const mockLobby: MockGameLobby = {
                channelId: roomId,
                gameTemplateId: 'game-1',
                hostId: 'host-1',
                players: [
                    { id: 'player1', name: 'Player 1' },
                    { id: 'player2', name: 'Player 2' },
                ],
                maxPlayers: 4,
            };
            const mockPlayerDtos = [
                { id: 'player1', name: 'Player 1 DTO' },
                { id: 'player2', name: 'Player 2 DTO' },
            ];
            const mockParticipants = [
                { id: 'player1', name: 'Player 1 Participant' },
                { id: 'player2', name: 'Player 2 Participant' },
            ];

            sessionRegistryMock.getSession.mockReturnValue(mockLobby);
            playerDtoMapperMock.mapPlayersToDto.mockReturnValue(mockPlayerDtos);
            playerDtoMapperMock.mapPlayerDtosToParticipants.mockReturnValue(mockParticipants);

            service.broadcastLobbyUpdate(serverMock as Server, roomId);

            expect(sessionRegistryMock.getSession).toHaveBeenCalledWith(roomId);
            expect(playerDtoMapperMock.mapPlayersToDto).toHaveBeenCalledWith(mockLobby.players);
            expect(playerDtoMapperMock.mapPlayerDtosToParticipants).toHaveBeenCalledWith(mockPlayerDtos);
            expect(serverMock.to).toHaveBeenCalledWith(roomId);
            expect(serverMock.emit).toHaveBeenCalledWith(WaitingRoomEvent.PlayersChanged, {
                roomId,
                participants: mockParticipants,
            });
        });

        it('should handle non-existent lobby without error', () => {
            const roomId = 'nonexistent-room';

            sessionRegistryMock.getSession.mockReturnValue(null);

            service.broadcastLobbyUpdate(serverMock as Server, roomId);

            expect(sessionRegistryMock.getSession).toHaveBeenCalledWith(roomId);
            expect(serverMock.emit).not.toHaveBeenCalled();
        });

        it('should handle empty player list', () => {
            const roomId = 'room-123';
            const mockLobby: MockGameLobby = {
                channelId: roomId,
                gameTemplateId: 'game-1',
                hostId: 'host-1',
                players: [],
                maxPlayers: 4,
            };
            const mockPlayerDtos = [];
            const mockParticipants = [];

            sessionRegistryMock.getSession.mockReturnValue(mockLobby);
            playerDtoMapperMock.mapPlayersToDto.mockReturnValue(mockPlayerDtos);
            playerDtoMapperMock.mapPlayerDtosToParticipants.mockReturnValue(mockParticipants);

            service.broadcastLobbyUpdate(serverMock as Server, roomId);

            expect(sessionRegistryMock.getSession).toHaveBeenCalledWith(roomId);
            expect(playerDtoMapperMock.mapPlayersToDto).toHaveBeenCalledWith([]);
            expect(playerDtoMapperMock.mapPlayerDtosToParticipants).toHaveBeenCalledWith([]);
            expect(serverMock.to).toHaveBeenCalledWith(roomId);
            expect(serverMock.emit).toHaveBeenCalledWith(WaitingRoomEvent.PlayersChanged, {
                roomId,
                participants: mockParticipants,
            });
        });
    });

    describe('broadcastAvailableCharacters', () => {
        it('should broadcast available characters to the room', () => {
            const roomId = 'room-123';
            // Use existing Avatar enum values instead of undefined ones
            const availableAvatars = [Avatar.BlueWarrior, Avatar.RedPawn];
            const mockLobby: MockGameLobby = {
                channelId: roomId,
                gameTemplateId: 'game-1',
                hostId: 'host-1',
                players: [],
                maxPlayers: 4,
            };

            sessionRegistryMock.getSession.mockReturnValue(mockLobby);
            avatarManagerMock.getAvailableAvatars.mockReturnValue(availableAvatars);

            service.broadcastAvailableCharacters(serverMock as Server, roomId);

            expect(sessionRegistryMock.getSession).toHaveBeenCalledWith(roomId);
            expect(avatarManagerMock.getAvailableAvatars).toHaveBeenCalledWith(roomId);
            expect(serverMock.to).toHaveBeenCalledWith(roomId);
            expect(serverMock.emit).toHaveBeenCalledWith(WaitingRoomEvent.AvailableCharactersChanged, {
                roomId,
                avatars: availableAvatars,
            });
        });

        it('should handle non-existent lobby without error', () => {
            const roomId = 'nonexistent-room';

            sessionRegistryMock.getSession.mockReturnValue(null);

            service.broadcastAvailableCharacters(serverMock as Server, roomId);

            expect(sessionRegistryMock.getSession).toHaveBeenCalledWith(roomId);
            expect(avatarManagerMock.getAvailableAvatars).not.toHaveBeenCalled();
            expect(serverMock.emit).not.toHaveBeenCalled();
        });

        it('should handle empty available avatars list', () => {
            const roomId = 'room-123';
            const availableAvatars: Avatar[] = [];
            const mockLobby: MockGameLobby = {
                channelId: roomId,
                gameTemplateId: 'game-1',
                hostId: 'host-1',
                players: [],
                maxPlayers: 4,
            };

            sessionRegistryMock.getSession.mockReturnValue(mockLobby);
            avatarManagerMock.getAvailableAvatars.mockReturnValue(availableAvatars);

            service.broadcastAvailableCharacters(serverMock as Server, roomId);

            expect(sessionRegistryMock.getSession).toHaveBeenCalledWith(roomId);
            expect(avatarManagerMock.getAvailableAvatars).toHaveBeenCalledWith(roomId);
            expect(serverMock.to).toHaveBeenCalledWith(roomId);
            expect(serverMock.emit).toHaveBeenCalledWith(WaitingRoomEvent.AvailableCharactersChanged, {
                roomId,
                avatars: availableAvatars,
            });
        });
    });
});
