import { CombatResult } from '@app/modules/live-session/interfaces/combat.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CombatService } from './combat.service';
import { PlayerManager } from './player-manager.service';
import { PlayerMovementFacadeService } from './player-movement-facade.service';

describe('CombatService', () => {
    let service: CombatService;
    let playerManager: jest.Mocked<PlayerManager>;
    let playerMovementService: jest.Mocked<PlayerMovementFacadeService>;
    let logger: { log: jest.Mock; warn: jest.Mock; debug: jest.Mock; error: jest.Mock };

    const mockChannelId = 'test-channel';
    const mockRespawnPosition: GridCoordinate = { row: 5, col: 5 };

    const mockAttacker: SessionParticipant = {
        id: 'attacker',
        name: 'Attacker',
        avatar: Avatar.RedWarrior,
        attributes: {
            [Attribute.Health]: 100,
            [Attribute.Speed]: 3,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 5,
        },
        maxAttributes: {
            [Attribute.Health]: 100,
            [Attribute.Speed]: 3,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 5,
        },
        attributeModifier: Attribute.Attack,
        position: { row: 0, col: 0 },
        spawnPoint: { row: 0, col: 0 },
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 3,
    };

    const mockDefender: SessionParticipant = {
        id: 'defender',
        name: 'Defender',
        avatar: Avatar.BlueWarrior,
        attributes: {
            [Attribute.Health]: 100,
            [Attribute.Speed]: 3,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 10,
        },
        maxAttributes: {
            [Attribute.Health]: 100,
            [Attribute.Speed]: 3,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 10,
        },
        attributeModifier: Attribute.Defense,
        position: { row: 1, col: 1 },
        spawnPoint: { row: 1, col: 1 },
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 3,
    };

    beforeEach(async () => {
        logger = {
            log: jest.fn(),
            warn: jest.fn(),
            debug: jest.fn(),
            error: jest.fn(),
        };

        jest.spyOn(Logger.prototype, 'log').mockImplementation(logger.log);
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(logger.warn);
        jest.spyOn(Logger.prototype, 'debug').mockImplementation(logger.debug);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(logger.error);

        const playerManagerMock = {
            updateAttributes: jest.fn(),
            incrementCombatsWon: jest.fn(),
            decrementActionsPerRound: jest.fn(),
            updatePosition: jest.fn(),
            getPlayer: jest.fn().mockImplementation((channelId, playerId) => {
                if (playerId === mockAttacker.id) {
                    return { ...mockAttacker, combatsWon: mockAttacker.combatsWon + 1 };
                } else if (playerId === mockDefender.id) {
                    return {
                        ...mockDefender,
                        attributes: { ...mockDefender.attributes, [Attribute.Health]: 0 },
                        position: mockRespawnPosition,
                    };
                }
                return null;
            }),
        };

        const playerMovementServiceMock = {
            handleCombatRespawn: jest.fn().mockReturnValue({ success: true, newPosition: mockRespawnPosition }),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatService,
                {
                    provide: PlayerManager,
                    useValue: playerManagerMock,
                },
                {
                    provide: PlayerMovementFacadeService,
                    useValue: playerMovementServiceMock,
                },
            ],
        }).compile();

        service = module.get<CombatService>(CombatService);
        playerManager = module.get(PlayerManager);
        playerMovementService = module.get(PlayerMovementFacadeService);

        // Reset all mocks before each test
        jest.clearAllMocks();
    });

    it('should process combat successfully', () => {
        const allPlayers = [mockAttacker, mockDefender];
        const result: CombatResult = service.processCombat(mockAttacker, mockDefender, mockChannelId, allPlayers);

        expect(result.winnerId).toBe(mockAttacker.id);
        expect(result.attacker.combatsWon).toBe(1);
        expect(result.defender.attributes[Attribute.Health]).toBe(0);
        expect(result.newPosition).toEqual(mockRespawnPosition);

        expect(playerManager.updateAttributes).toHaveBeenCalledWith(mockChannelId, mockDefender.id, { [Attribute.Health]: 0 });
        expect(playerManager.incrementCombatsWon).toHaveBeenCalledWith(mockChannelId, mockAttacker.id);
        expect(playerManager.decrementActionsPerRound).toHaveBeenCalledWith(mockChannelId, mockDefender.id);
        expect(playerMovementService.handleCombatRespawn).toHaveBeenCalledWith(mockChannelId, mockDefender.id, allPlayers);
        expect(logger.log).toHaveBeenCalledWith(`Processing combat between ${mockAttacker.id} (attacker) and ${mockDefender.id} (defender)`);
    });

    it('should handle respawn failure gracefully', () => {
        playerMovementService.handleCombatRespawn.mockReturnValue({ success: false });
        const allPlayers = [mockAttacker, mockDefender];
        const result: CombatResult = service.processCombat(mockAttacker, mockDefender, mockChannelId, allPlayers);

        expect(result.newPosition).toEqual(mockDefender.spawnPoint);
        expect(playerManager.updatePosition).toHaveBeenCalledWith(mockChannelId, mockDefender.id, mockDefender.spawnPoint);
        expect(logger.warn).toHaveBeenCalledWith(`Respawn handling failed for player ${mockDefender.id}, using default spawn point`);
    });

    it('should use getPlayer to get updated player information', () => {
        const allPlayers = [mockAttacker, mockDefender];
        const result: CombatResult = service.processCombat(mockAttacker, mockDefender, mockChannelId, allPlayers);

        expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockAttacker.id);
        expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockDefender.id);
        expect(result.attacker.combatsWon).toBe(1);
        expect(result.defender.attributes[Attribute.Health]).toBe(0);
        expect(result.defender.position).toEqual(mockRespawnPosition);
    });

    it('should fallback to calculated values if getPlayer returns null', () => {
        playerManager.getPlayer.mockReturnValue(null);
        const allPlayers = [mockAttacker, mockDefender];
        const result: CombatResult = service.processCombat(mockAttacker, mockDefender, mockChannelId, allPlayers);

        expect(result.attacker).toEqual({
            ...mockAttacker,
            combatsWon: mockAttacker.combatsWon + 1,
        });

        expect(result.defender).toEqual({
            ...mockDefender,
            attributes: {
                ...mockDefender.attributes,
                [Attribute.Health]: 0,
            },
            position: mockRespawnPosition,
        });
    });
});
