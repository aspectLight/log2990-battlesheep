import { CharacterCreationParams } from '@app/modules/live-session/interfaces/character.interface';
import { LobbyCreationParams } from '@app/modules/live-session/models/lobby';
import { LobbyManagementService } from '@app/modules/live-session/services/lobby-management/lobby-management.service';
import { PlayerWaitingService } from '@app/modules/live-session/services/player-waiting/player-waiting.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { WaitingRoomService } from './waiting-room.service';

describe('WaitingRoomService', () => {
    let service: WaitingRoomService;
    let lobbyManagementService: LobbyManagementService;
    let playerWaitingService: PlayerWaitingService;

    // Mock data
    const mockChannelId = 'test-channel-id';
    const mockRoomId = 'test-room-id';
    const mockHostId = 'host-1';
    const mockGameTemplateId = 'template-1';
    
    // Simple mock participant with just what's needed for testing
    const mockBasicParticipant = {
        id: mockHostId,
    };

    // Create mock objects that satisfy the required interfaces
    const mockLobbyCreationParams: LobbyCreationParams = {
        gameTemplateId: mockGameTemplateId,
        participant: {
            id: mockHostId,
            name: 'Test Player',
            avatar: Avatar.BluePawn,
            attributeModifier: Attribute.Health,
            attributes: {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10
            }
        }
    };

    const mockCharacterCreationParams: CharacterCreationParams = {
        playerId: mockHostId,
        name: 'Test Player',
        avatar: Avatar.BluePawn,
        attributeModifier: Attribute.Health,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 10,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10
        }
    };

    // Simple mock lobby
    const mockGameLobby = {
        channelId: mockChannelId,
        hostId: mockHostId,
        gameTemplateId: mockGameTemplateId,
        maxPlayers: 4,
        players: [mockBasicParticipant],
        isLocked: false
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                WaitingRoomService,
                {
                    provide: LobbyManagementService,
                    useValue: {
                        createLobby: jest.fn().mockResolvedValue(mockGameLobby),
                        lockLobby: jest.fn().mockReturnValue(true),
                        unlockLobby: jest.fn().mockReturnValue(true),
                        isLobbyLocked: jest.fn().mockReturnValue(false),
                        getAvailableAvatars: jest.fn().mockReturnValue([Avatar.RedPawn, Avatar.BluePawn])
                    },
                },
                {
                    provide: PlayerWaitingService,
                    useValue: {
                        addPlayer: jest.fn().mockReturnValue(true),
                        removePlayer: jest.fn().mockReturnValue(true),
                        completeCharacterCreation: jest.fn().mockReturnValue(true),
                        getPlayerLobby: jest.fn().mockReturnValue(mockGameLobby)
                    },
                },
            ],
        }).compile();

        service = module.get<WaitingRoomService>(WaitingRoomService);
        lobbyManagementService = module.get<LobbyManagementService>(LobbyManagementService);
        playerWaitingService = module.get<PlayerWaitingService>(PlayerWaitingService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createLobby', () => {
        it('should call lobbyManagement.createLobby', async () => {
            await service.createLobby(mockLobbyCreationParams);
            expect(lobbyManagementService.createLobby).toHaveBeenCalledWith(mockLobbyCreationParams);
        });
    });
    
    describe('addPlayer', () => {
        it('should call playerWaiting.addPlayer', () => {
            service.addPlayer(mockChannelId, mockBasicParticipant);
            expect(playerWaitingService.addPlayer).toHaveBeenCalledWith(mockChannelId, mockBasicParticipant);
        });
    });
    
    describe('completeCharacterCreation', () => {
        it('should call playerWaiting.completeCharacterCreation', () => {
            service.completeCharacterCreation(mockCharacterCreationParams);
            expect(playerWaitingService.completeCharacterCreation).toHaveBeenCalledWith(mockCharacterCreationParams);
        });
    });
    
    describe('removePlayer', () => {
        it('should call playerWaiting.removePlayer', () => {
            service.removePlayer(mockBasicParticipant);
            expect(playerWaitingService.removePlayer).toHaveBeenCalledWith(mockBasicParticipant);
        });
    });
    
    describe('getPlayerLobby', () => {
        it('should call playerWaiting.getPlayerLobby', () => {
            service.getPlayerLobby(mockBasicParticipant);
            expect(playerWaitingService.getPlayerLobby).toHaveBeenCalledWith(mockBasicParticipant);
        });
    });
    
    describe('getAvailableAvatars', () => {
        it('should call lobbyManagement.getAvailableAvatars', () => {
            service.getAvailableAvatars(mockChannelId);
            expect(lobbyManagementService.getAvailableAvatars).toHaveBeenCalledWith(mockChannelId);
        });
    });
    
    describe('lockLobby', () => {
        it('should call lobbyManagement.lockLobby', () => {
            service.lockLobby(mockRoomId);
            expect(lobbyManagementService.lockLobby).toHaveBeenCalledWith(mockRoomId);
        });
    });
    
    describe('unlockLobby', () => {
        it('should call lobbyManagement.unlockLobby', () => {
            service.unlockLobby(mockRoomId);
            expect(lobbyManagementService.unlockLobby).toHaveBeenCalledWith(mockRoomId);
        });
    });
    
    describe('isLobbyLocked', () => {
        it('should call lobbyManagement.isLobbyLocked', () => {
            service.isLobbyLocked(mockRoomId);
            expect(lobbyManagementService.isLobbyLocked).toHaveBeenCalledWith(mockRoomId);
        });
    });
}); 