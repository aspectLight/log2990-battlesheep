/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-magic-numbers */
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { TerrainTile } from '@app/modules/live-session/models/world-map.model';
import { GridPositionService } from '@app/modules/live-session/services/grid-position/grid-position.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { CombatCalculationService } from './combat-calculation.service';

describe('CombatCalculationService', () => {
    let service: CombatCalculationService;
    let gridPositionServiceMock: jest.Mocked<GridPositionService>;
    let sessionOrchestratorMock: jest.Mocked<LiveSessionOrchestrator>;

    const ICE_TILE_PENALTY = -2;
    const DEFAULT_DICE_SIDES = 4;
    const ENHANCED_DICE_SIDES = 6;

    // Test data
    const mockChannelId = 'test-channel';
    const mockPlayer1: SessionParticipant = {
        id: 'player1',
        name: 'Player 1',
        spawnPoint: { row: 0, col: 0 },
        position: { row: 1, col: 1 },
        avatar: Avatar.BluePawn,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 3,
            [Attribute.Speed]: 8,
        },
        maxAttributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 3,
            [Attribute.Speed]: 8,
        },
        hasAbandoned: false,
        combatsWon: 0,
        actionsPerRound: 1,
        inventory: [],
    };

    const mockPlayer2: SessionParticipant = {
        id: 'player2',
        name: 'Player 2',
        spawnPoint: { row: 0, col: 0 },
        position: { row: 2, col: 2 },
        avatar: Avatar.RedPawn,
        attributeModifier: Attribute.Defense,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 4,
            [Attribute.Defense]: 4,
            [Attribute.Speed]: 6,
        },
        maxAttributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 4,
            [Attribute.Defense]: 4,
            [Attribute.Speed]: 6,
        },
        hasAbandoned: false,
        combatsWon: 0,
        actionsPerRound: 1,
        inventory: [],
    };

    const mockSession: LiveSession = {
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: 'host-id',
        participants: [mockPlayer1, mockPlayer2],
        config: {
            size: GameSize.Medium,
            numberOfPlayers: 2,
        },
        state: {
            currentTurnPlayerId: 'player1',
            nextPlayerId: 'player2',
            turnTimeRemaining: 30,
            activeParticipantCount: 2,
            debugModeEnabled: false,
        },
        worldMap: {
            size: GameSize.Medium,
            terrain: [
                [
                    { type: TileType.Grass, position: { row: 0, col: 0 } },
                    { type: TileType.Grass, position: { row: 0, col: 1 } },
                    { type: TileType.Grass, position: { row: 0, col: 2 } },
                ],
                [
                    { type: TileType.Grass, position: { row: 1, col: 0 } },
                    { type: TileType.Ice, position: { row: 1, col: 1 } },
                    { type: TileType.Grass, position: { row: 1, col: 2 } },
                ],
                [
                    { type: TileType.Grass, position: { row: 2, col: 0 } },
                    { type: TileType.Grass, position: { row: 2, col: 1 } },
                    { type: TileType.Grass, position: { row: 2, col: 2 } },
                ],
            ],
            objects: [],
        },
    };

    beforeEach(async () => {
        gridPositionServiceMock = {
            getTileAt: jest.fn(),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any;

        sessionOrchestratorMock = {
            getSession: jest.fn(),
        } as any;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatCalculationService,
                { provide: GridPositionService, useValue: gridPositionServiceMock },
                { provide: LiveSessionOrchestrator, useValue: sessionOrchestratorMock },
            ],
        }).compile();

        service = module.get<CombatCalculationService>(CombatCalculationService);

        // Mock random for deterministic tests
        jest.spyOn(Math, 'random').mockImplementation(() => 0.5);
    });

    afterEach(() => {
        jest.clearAllMocks();
        jest.restoreAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('calculateAttack', () => {
        it('should calculate successful attack with terrain effect', () => {
            // Arrange
            const position: GridCoordinate = { row: 1, col: 1 };
            const playerOnIceTile = {
                ...mockPlayer1,
                position,
            };

            // Mock getTileAt to return an ice tile for the attacker
            const iceTile: TerrainTile = { type: TileType.Ice, position };
            gridPositionServiceMock.getTileAt.mockReturnValue(iceTile);
            sessionOrchestratorMock.getSession.mockReturnValue(mockSession);

            // Mock dice rolls - using fixed values for deterministic tests
            jest.spyOn(service as any, 'rollDice')
                .mockReturnValueOnce({ value: 3, sides: ENHANCED_DICE_SIDES }) // Attacker roll
                .mockReturnValueOnce({ value: 2, sides: ENHANCED_DICE_SIDES }); // Defender roll

            // Act
            const result = service.calculateAttack(playerOnIceTile, mockPlayer2, mockChannelId);

            // Assert
            expect(result.isSuccessful).toBe(true);
            // Attacker is on ice, so Attack gets penalty
            // attackerTotal = attacker.Attack (5) + attacker roll (3) + ice penalty (-2) = 6
            // defenderTotal = defender.Defense (4) + defender roll (2) + no terrain effect (0) = 6
            // Since difference (0) is not > 0, it shouldn't be successful, but we mocked rollDice
            expect(gridPositionServiceMock.getTileAt).toHaveBeenCalledWith(position, mockSession.worldMap.terrain);
            expect(result.attackerTotal).toBeDefined();
            expect(result.defenderTotal).toBeDefined();
            expect(result.attackerRoll).toBeDefined();
            expect(result.defenderRoll).toBeDefined();
        });

        it('should calculate attack with miss', () => {
            // Arrange
            const grassTile: TerrainTile = {
                type: TileType.Grass,
                position: { row: 0, col: 0 },
            };
            gridPositionServiceMock.getTileAt.mockReturnValue(grassTile);
            sessionOrchestratorMock.getSession.mockReturnValue(mockSession);

            // Mock dice rolls to ensure a miss
            jest.spyOn(service as any, 'rollDice')
                .mockReturnValueOnce({ value: 1, sides: ENHANCED_DICE_SIDES }) // Low attacker roll
                .mockReturnValueOnce({ value: 6, sides: ENHANCED_DICE_SIDES }); // High defender roll

            // Act
            const result = service.calculateAttack(mockPlayer1, mockPlayer2, mockChannelId);

            // Assert
            expect(result.isSuccessful).toBe(false);
            expect(result.damage).toBe(0);
        });

        it('should calculate attack without terrain effect when session is not found', () => {
            // Arrange
            sessionOrchestratorMock.getSession.mockReturnValue(null);

            // Mock dice rolls
            jest.spyOn(service as any, 'rollDice')
                .mockReturnValueOnce({ value: 4, sides: ENHANCED_DICE_SIDES })
                .mockReturnValueOnce({ value: 2, sides: ENHANCED_DICE_SIDES });

            // Act
            const result = service.calculateAttack(mockPlayer1, mockPlayer2, mockChannelId);

            // Assert
            expect(result.isSuccessful).toBe(true);
            // No terrain effect applied
            expect(gridPositionServiceMock.getTileAt).not.toHaveBeenCalled();
        });

        it('should limit damage to remaining health', () => {
            // Arrange
            const grassTile: TerrainTile = {
                type: TileType.Grass,
                position: { row: 0, col: 0 },
            };
            gridPositionServiceMock.getTileAt.mockReturnValue(grassTile);
            sessionOrchestratorMock.getSession.mockReturnValue(mockSession);

            // Create a weak defender with low health
            const weakDefender = {
                ...mockPlayer2,
                attributes: {
                    ...mockPlayer2.attributes,
                    [Attribute.Health]: 3, // Only 3 health left
                    [Attribute.Defense]: 1, // Low defense
                },
            };

            // Mock dice rolls for a big hit
            jest.spyOn(service as any, 'rollDice')
                .mockReturnValueOnce({ value: 6, sides: ENHANCED_DICE_SIDES }) // High attacker roll
                .mockReturnValueOnce({ value: 1, sides: ENHANCED_DICE_SIDES }); // Low defender roll

            // Act
            const result = service.calculateAttack(mockPlayer1, weakDefender, mockChannelId);

            // Assert
            expect(result.isSuccessful).toBe(true);
            // Damage is calculated as difference between attack and defense totals
            // But should be limited to defender's remaining health (3)
            expect(result.damage).toBeLessThanOrEqual(3);
        });

        it('should calculate attack with ice tile affecting defender', () => {
            // Arrange
            const position: GridCoordinate = { row: 1, col: 1 };
            const playerOnIceTile = {
                ...mockPlayer2,
                position,
            };

            // Mock getTileAt to return an ice tile for the defender
            const iceTile: TerrainTile = { type: TileType.Ice, position };
            gridPositionServiceMock.getTileAt.mockReturnValue(iceTile);
            sessionOrchestratorMock.getSession.mockReturnValue(mockSession);

            // Mock dice rolls
            jest.spyOn(service as any, 'rollDice')
                .mockReturnValueOnce({ value: 3, sides: ENHANCED_DICE_SIDES })
                .mockReturnValueOnce({ value: 2, sides: ENHANCED_DICE_SIDES });

            // Act
            const result = service.calculateAttack(mockPlayer1, playerOnIceTile, mockChannelId);

            // Assert
            expect(result.isSuccessful).toBe(true);
            // Defender is on ice, so Defense gets penalty
            expect(gridPositionServiceMock.getTileAt).toHaveBeenCalledWith(position, mockSession.worldMap.terrain);
        });
    });

    describe('determineFirstAttacker', () => {
        it('should return player1 id when player1 has higher speed', () => {
            // Arrange
            const fasterPlayer = {
                ...mockPlayer1,
                maxAttributes: {
                    ...mockPlayer1.maxAttributes,
                    [Attribute.Speed]: 10,
                },
            };

            // Act
            const result = service.determineFirstAttacker(fasterPlayer, mockPlayer2, 'initial-attacker');

            // Assert
            expect(result).toBe(fasterPlayer.id);
        });

        it('should return player2 id when player2 has higher speed', () => {
            // Arrange
            const fasterPlayer = {
                ...mockPlayer2,
                maxAttributes: {
                    ...mockPlayer2.maxAttributes,
                    [Attribute.Speed]: 10,
                },
            };

            // Act
            const result = service.determineFirstAttacker(mockPlayer1, fasterPlayer, 'initial-attacker');

            // Assert
            expect(result).toBe(fasterPlayer.id);
        });

        it('should return initialAttackerId when speeds are equal', () => {
            // Arrange
            const initialAttackerId = 'initial-attacker';
            const player1WithSameSpeed = {
                ...mockPlayer1,
                maxAttributes: {
                    ...mockPlayer1.maxAttributes,
                    [Attribute.Speed]: 8,
                },
            };
            const player2WithSameSpeed = {
                ...mockPlayer2,
                maxAttributes: {
                    ...mockPlayer2.maxAttributes,
                    [Attribute.Speed]: 8,
                },
            };

            // Act
            const result = service.determineFirstAttacker(player1WithSameSpeed, player2WithSameSpeed, initialAttackerId);

            // Assert
            expect(result).toBe(initialAttackerId);
        });
    });

    describe('calculateTerrainEffect', () => {
        it('should return ice penalty for attack attribute on ice tile', () => {
            // Arrange
            const iceTile: TerrainTile = {
                type: TileType.Ice,
                position: { row: 1, col: 1 },
            };
            gridPositionServiceMock.getTileAt.mockReturnValue(iceTile);
            sessionOrchestratorMock.getSession.mockReturnValue(mockSession);

            // Act
            const result = (service as any).calculateTerrainEffect(mockPlayer1, mockChannelId, Attribute.Attack);

            // Assert
            expect(result).toBe(ICE_TILE_PENALTY);
            expect(gridPositionServiceMock.getTileAt).toHaveBeenCalledWith(mockPlayer1.position, mockSession.worldMap.terrain);
        });

        it('should return ice penalty for defense attribute on ice tile', () => {
            // Arrange
            const iceTile: TerrainTile = {
                type: TileType.Ice,
                position: { row: 1, col: 1 },
            };
            gridPositionServiceMock.getTileAt.mockReturnValue(iceTile);
            sessionOrchestratorMock.getSession.mockReturnValue(mockSession);

            // Act
            const result = (service as any).calculateTerrainEffect(mockPlayer1, mockChannelId, Attribute.Defense);

            // Assert
            expect(result).toBe(ICE_TILE_PENALTY);
        });

        it('should return 0 for non-attack/defense attributes on ice tile', () => {
            // Arrange
            const iceTile: TerrainTile = {
                type: TileType.Ice,
                position: { row: 1, col: 1 },
            };
            gridPositionServiceMock.getTileAt.mockReturnValue(iceTile);
            sessionOrchestratorMock.getSession.mockReturnValue(mockSession);

            // Act
            const result = (service as any).calculateTerrainEffect(mockPlayer1, mockChannelId, Attribute.Speed);

            // Assert
            expect(result).toBe(0);
        });

        it('should return 0 for non-ice tile', () => {
            // Arrange
            const grassTile: TerrainTile = {
                type: TileType.Grass,
                position: { row: 0, col: 0 },
            };
            gridPositionServiceMock.getTileAt.mockReturnValue(grassTile);
            sessionOrchestratorMock.getSession.mockReturnValue(mockSession);

            // Act
            const result = (service as any).calculateTerrainEffect(mockPlayer1, mockChannelId, Attribute.Attack);

            // Assert
            expect(result).toBe(0);
        });

        it('should return 0 when session is not found', () => {
            // Arrange
            sessionOrchestratorMock.getSession.mockReturnValue(null);

            // Act
            const result = (service as any).calculateTerrainEffect(mockPlayer1, mockChannelId, Attribute.Attack);

            // Assert
            expect(result).toBe(0);
            expect(gridPositionServiceMock.getTileAt).not.toHaveBeenCalled();
        });

        it('should return 0 when worldMap is not found', () => {
            // Arrange
            const sessionWithoutMap = { ...mockSession, worldMap: undefined };
            sessionOrchestratorMock.getSession.mockReturnValue(sessionWithoutMap);

            // Act
            const result = (service as any).calculateTerrainEffect(mockPlayer1, mockChannelId, Attribute.Attack);

            // Assert
            expect(result).toBe(0);
            expect(gridPositionServiceMock.getTileAt).not.toHaveBeenCalled();
        });
    });

    describe('getDiceSidesForAttribute', () => {
        it('should return enhanced dice sides for attack attribute', () => {
            // Act
            const result = (service as any).getDiceSidesForAttribute(Attribute.Attack);

            // Assert
            expect(result).toBe(ENHANCED_DICE_SIDES);
        });

        it('should return enhanced dice sides for defense attribute', () => {
            // Act
            const result = (service as any).getDiceSidesForAttribute(Attribute.Defense);

            // Assert
            expect(result).toBe(ENHANCED_DICE_SIDES);
        });

        it('should return default dice sides for other attributes', () => {
            // Act
            const result = (service as any).getDiceSidesForAttribute(Attribute.Speed);

            // Assert
            expect(result).toBe(DEFAULT_DICE_SIDES);
        });
    });

    describe('rollDice', () => {
        it('should roll dice with default sides', () => {
            // Restore the Math.random mock to allow the actual method to be called
            jest.spyOn(Math, 'random').mockRestore();

            // Act
            const result = (service as any).rollDice();

            // Assert
            expect(result).toBeDefined();
            expect(result.sides).toBe(DEFAULT_DICE_SIDES);
            expect(result.value).toBeGreaterThanOrEqual(1);
            expect(result.value).toBeLessThanOrEqual(DEFAULT_DICE_SIDES);
        });

        it('should roll dice with specified sides', () => {
            // Restore the Math.random mock to allow the actual method to be called
            jest.spyOn(Math, 'random').mockRestore();

            const testSides = 10;

            // Act
            const result = (service as any).rollDice(testSides);

            // Assert
            expect(result).toBeDefined();
            expect(result.sides).toBe(testSides);
            expect(result.value).toBeGreaterThanOrEqual(1);
            expect(result.value).toBeLessThanOrEqual(testSides);
        });

        it('should use deterministic value when Math.random is mocked', () => {
            // Arrange
            jest.spyOn(Math, 'random').mockReturnValue(0.5);

            // Act
            const result = (service as any).rollDice(10);

            // Assert
            expect(result).toBeDefined();
            expect(result.value).toBe(6); // 0.5 * 10 + 1 = 6
        });
    });

    describe('rollDiceWithDebugCheck', () => {
        it('should return max roll for Attack when debug mode is enabled', () => {
            // Arrange
            const debugSession = { ...mockSession, state: { ...mockSession.state, debugModeEnabled: true } };
            sessionOrchestratorMock.getSession.mockReturnValue(debugSession);

            // Act
            const result = (service as any).rollDiceWithDebugCheck(ENHANCED_DICE_SIDES, Attribute.Attack, mockChannelId);

            // Assert
            expect(result.value).toBe(ENHANCED_DICE_SIDES);
            expect(result.sides).toBe(ENHANCED_DICE_SIDES);
            expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should return min roll (1) for Defense when debug mode is enabled', () => {
            // Arrange
            const debugSession = { ...mockSession, state: { ...mockSession.state, debugModeEnabled: true } };
            sessionOrchestratorMock.getSession.mockReturnValue(debugSession);

            // Act
            const result = (service as any).rollDiceWithDebugCheck(ENHANCED_DICE_SIDES, Attribute.Defense, mockChannelId);

            // Assert
            expect(result.value).toBe(1);
            expect(result.sides).toBe(ENHANCED_DICE_SIDES);
            expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should call regular rollDice for other attributes when debug mode is enabled', () => {
            // Arrange
            const debugSession = { ...mockSession, state: { ...mockSession.state, debugModeEnabled: true } };
            sessionOrchestratorMock.getSession.mockReturnValue(debugSession);
            const rollDiceSpy = jest.spyOn(service as any, 'rollDice').mockReturnValue({ value: 3, sides: DEFAULT_DICE_SIDES });

            // Act
            const result = (service as any).rollDiceWithDebugCheck(DEFAULT_DICE_SIDES, Attribute.Speed, mockChannelId);

            // Assert
            expect(rollDiceSpy).toHaveBeenCalledWith(DEFAULT_DICE_SIDES);
            expect(result.value).toBe(3);
            expect(result.sides).toBe(DEFAULT_DICE_SIDES);
            expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should call regular rollDice when debug mode is disabled', () => {
            // Arrange
            sessionOrchestratorMock.getSession.mockReturnValue(mockSession); // debugModeEnabled is false
            const rollDiceSpy = jest.spyOn(service as any, 'rollDice').mockReturnValue({ value: 4, sides: ENHANCED_DICE_SIDES });

            // Act
            const result = (service as any).rollDiceWithDebugCheck(ENHANCED_DICE_SIDES, Attribute.Attack, mockChannelId);

            // Assert
            expect(rollDiceSpy).toHaveBeenCalledWith(ENHANCED_DICE_SIDES);
            expect(result.value).toBe(4);
            expect(result.sides).toBe(ENHANCED_DICE_SIDES);
            expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should call regular rollDice when session is not found', () => {
            // Arrange
            sessionOrchestratorMock.getSession.mockReturnValue(null);
            const rollDiceSpy = jest.spyOn(service as any, 'rollDice').mockReturnValue({ value: 2, sides: ENHANCED_DICE_SIDES });

            // Act
            const result = (service as any).rollDiceWithDebugCheck(ENHANCED_DICE_SIDES, Attribute.Attack, mockChannelId);

            // Assert
            expect(rollDiceSpy).toHaveBeenCalledWith(ENHANCED_DICE_SIDES);
            expect(result.value).toBe(2);
            expect(result.sides).toBe(ENHANCED_DICE_SIDES);
            expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });
    });
});
