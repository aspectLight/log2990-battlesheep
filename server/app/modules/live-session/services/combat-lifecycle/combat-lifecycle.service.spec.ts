/* eslint-disable @typescript-eslint/no-explicit-any */
import { CombatEndReasonType, CombatEventType, PlayerEventType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { CombatState } from '@app/modules/live-session/models/combat.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { CombatFactory } from '@app/modules/live-session/services/combat-factory/combat-factory.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { CombatTimerService } from '@app/modules/live-session/services/combat-timer/combat-timer.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { PlayerRespawnService } from '@app/modules/live-session/services/player-respawn/player-respawn.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { CombatLifecycleService } from './combat-lifecycle.service';

describe('CombatLifecycleService', () => {
    let service: CombatLifecycleService;
    let playerManagerMock: jest.Mocked<PlayerManager>;
    let sessionOrchestratorMock: jest.Mocked<LiveSessionOrchestrator>;
    let combatTimerServiceMock: jest.Mocked<CombatTimerService>;
    let eventBusMock: jest.Mocked<EventBusService>;
    let playerRespawnServiceMock: jest.Mocked<PlayerRespawnService>;
    let combatOrchestratorMock: jest.Mocked<CombatOrchestratorService>;
    let combatFactoryMock: jest.Mocked<CombatFactory>;

    // Test constants
    const CHANNEL_ID = 'test-channel';
    const ATTACKER_ID = 'attacker-id';
    const DEFENDER_ID = 'defender-id';
    const TURN_TIME_REMAINING = 30;

    const mockAttacker: SessionParticipant = {
        id: ATTACKER_ID,
        name: 'Attacker',
        spawnPoint: { row: 0, col: 0 },
        position: { row: 1, col: 1 },
        avatar: Avatar.RedWarrior,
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

    const mockDefender: SessionParticipant = {
        id: DEFENDER_ID,
        name: 'Defender',
        spawnPoint: { row: 0, col: 0 },
        position: { row: 2, col: 2 },
        avatar: Avatar.BlueWarrior,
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

    const mockCombatState: CombatState = {
        attackerId: ATTACKER_ID,
        defenderId: DEFENDER_ID,
        channelId: CHANNEL_ID,
        combatTurn: {
            currentAttackerId: ATTACKER_ID,
            turnDuration: 5,
            turnTimeRemaining: 4,
        },
        evasionAttemptsLeft: {
            [ATTACKER_ID]: 2,
            [DEFENDER_ID]: 2,
        },
    };

    const mockSession = {
        state: {
            turnTimeRemaining: TURN_TIME_REMAINING,
        },
    };

    beforeEach(async () => {
        // Create mocks for all dependencies
        playerManagerMock = {
            getPlayer: jest.fn(),
            incrementCombatsWon: jest.fn(),
            updateAttributes: jest.fn(),
        } as any;

        sessionOrchestratorMock = {
            getSession: jest.fn().mockReturnValue(mockSession),
        } as any;

        combatTimerServiceMock = {
            startTimer: jest.fn(),
            cleanupCombatTimers: jest.fn(),
        } as any;

        eventBusMock = {
            emit: jest.fn(),
        } as any;

        playerRespawnServiceMock = {
            respawnPlayer: jest.fn(),
        } as any;

        combatOrchestratorMock = {
            addCombat: jest.fn(),
            removeCombat: jest.fn(),
        } as any;

        combatFactoryMock = {
            createCombat: jest.fn().mockReturnValue(mockCombatState),
        } as any;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatLifecycleService,
                { provide: PlayerManager, useValue: playerManagerMock },
                { provide: LiveSessionOrchestrator, useValue: sessionOrchestratorMock },
                { provide: CombatTimerService, useValue: combatTimerServiceMock },
                { provide: EventBusService, useValue: eventBusMock },
                { provide: PlayerRespawnService, useValue: playerRespawnServiceMock },
                { provide: CombatOrchestratorService, useValue: combatOrchestratorMock },
                { provide: CombatFactory, useValue: combatFactoryMock },
            ],
        }).compile();

        service = module.get<CombatLifecycleService>(CombatLifecycleService);
    });

    afterEach(() => {
        jest.clearAllMocks();
        jest.restoreAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('initializeCombat', () => {
        it('should initialize a combat and return the combat state', () => {
            // Act
            const result = service.initializeCombat(ATTACKER_ID, DEFENDER_ID, CHANNEL_ID);

            // Assert
            expect(result).toEqual(mockCombatState);

            // Verify event bus call to pause timer
            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.TimerPaused, {
                channelId: CHANNEL_ID,
                timeRemaining: TURN_TIME_REMAINING,
            });

            // Verify factory call to create combat
            expect(combatFactoryMock.createCombat).toHaveBeenCalledWith(ATTACKER_ID, DEFENDER_ID, CHANNEL_ID);

            // Verify combat orchestrator adds the combat state
            expect(combatOrchestratorMock.addCombat).toHaveBeenCalledWith(mockCombatState);

            // Verify timer service starts the timer
            expect(combatTimerServiceMock.startTimer).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
        });

        it('should return null if combat factory returns null', () => {
            // Arrange
            combatFactoryMock.createCombat.mockReturnValueOnce(null);

            // Act
            const result = service.initializeCombat(ATTACKER_ID, DEFENDER_ID, CHANNEL_ID);

            // Assert
            expect(result).toBeNull();

            // Should still call the timer pause
            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.TimerPaused, {
                channelId: CHANNEL_ID,
                timeRemaining: TURN_TIME_REMAINING,
            });

            // Should not proceed with other actions
            expect(combatOrchestratorMock.addCombat).not.toHaveBeenCalled();
            expect(combatTimerServiceMock.startTimer).not.toHaveBeenCalled();
        });
    });

    describe('handlePlayerVictory', () => {
        it('should handle victory when attacker wins', () => {
            // Arrange
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === ATTACKER_ID) return { ...mockAttacker, combatsWon: 1 };
                if (playerId === DEFENDER_ID) return mockDefender;
                return null;
            });

            // Act
            service.handlePlayerVictory(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, ATTACKER_ID);

            // Assert
            expect(playerManagerMock.incrementCombatsWon).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);

            // Verify loser (defender) is handled properly
            expect(playerManagerMock.updateAttributes).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID, {
                [Attribute.Health]: mockDefender.maxAttributes[Attribute.Health],
            });

            expect(eventBusMock.emit).toHaveBeenCalledWith(PlayerEventType.AttributeUpdated, {
                channelId: CHANNEL_ID,
                playerId: DEFENDER_ID,
                attributeType: Attribute.Health,
                newValue: mockDefender.maxAttributes[Attribute.Health],
            });

            expect(playerRespawnServiceMock.respawnPlayer).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID);

            // Verify combat end event is emitted
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                CombatEventType.CombatEnded,
                expect.objectContaining({
                    channelId: CHANNEL_ID,
                    attackerId: ATTACKER_ID,
                    defenderId: DEFENDER_ID,
                    endReason: CombatEndReasonType.PlayerVictory,
                    winnerId: ATTACKER_ID,
                    loserId: DEFENDER_ID,
                }),
            );

            // Verify combat is cleaned up
            expect(combatTimerServiceMock.cleanupCombatTimers).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatOrchestratorMock.removeCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.TimerResumed, {
                channelId: CHANNEL_ID,
                timeRemaining: TURN_TIME_REMAINING,
            });
        });

        it('should handle victory when defender wins', () => {
            // Arrange
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === ATTACKER_ID) return mockAttacker;
                if (playerId === DEFENDER_ID) return { ...mockDefender, combatsWon: 1 };
                return null;
            });

            // Act
            service.handlePlayerVictory(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, DEFENDER_ID);

            // Assert
            expect(playerManagerMock.incrementCombatsWon).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID);

            // Verify loser (attacker) is handled properly
            expect(playerManagerMock.updateAttributes).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, {
                [Attribute.Health]: mockAttacker.maxAttributes[Attribute.Health],
            });

            expect(eventBusMock.emit).toHaveBeenCalledWith(PlayerEventType.AttributeUpdated, {
                channelId: CHANNEL_ID,
                playerId: ATTACKER_ID,
                attributeType: Attribute.Health,
                newValue: mockAttacker.maxAttributes[Attribute.Health],
            });

            expect(playerRespawnServiceMock.respawnPlayer).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);

            // Verify combat end event is emitted
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                CombatEventType.CombatEnded,
                expect.objectContaining({
                    channelId: CHANNEL_ID,
                    attackerId: ATTACKER_ID,
                    defenderId: DEFENDER_ID,
                    endReason: CombatEndReasonType.PlayerVictory,
                    winnerId: DEFENDER_ID,
                    loserId: ATTACKER_ID,
                }),
            );
        });
    });

    describe('handleEvasionSuccess', () => {
        it('should handle evasion success when attacker evades', () => {
            // Act
            service.handleEvasionSuccess(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, ATTACKER_ID);

            // Assert
            // Verify combat end event is emitted
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                CombatEventType.CombatEnded,
                expect.objectContaining({
                    channelId: CHANNEL_ID,
                    attackerId: ATTACKER_ID,
                    defenderId: DEFENDER_ID,
                    endReason: CombatEndReasonType.PlayerEvasion,
                    winnerId: DEFENDER_ID,
                    loserId: ATTACKER_ID,
                }),
            );

            // Verify combat is cleaned up
            expect(combatTimerServiceMock.cleanupCombatTimers).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatOrchestratorMock.removeCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.TimerResumed, {
                channelId: CHANNEL_ID,
                timeRemaining: TURN_TIME_REMAINING,
            });
        });

        it('should handle evasion success when defender evades', () => {
            // Act
            service.handleEvasionSuccess(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, DEFENDER_ID);

            // Assert
            // Verify combat end event is emitted
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                CombatEventType.CombatEnded,
                expect.objectContaining({
                    channelId: CHANNEL_ID,
                    attackerId: ATTACKER_ID,
                    defenderId: DEFENDER_ID,
                    endReason: CombatEndReasonType.PlayerEvasion,
                    winnerId: ATTACKER_ID,
                    loserId: DEFENDER_ID,
                }),
            );
        });
    });

    describe('handlePlayerAbandonment', () => {
        it('should handle abandonment when attacker abandons', () => {
            // Arrange
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === DEFENDER_ID) return { ...mockDefender, combatsWon: 1 };
                return null;
            });

            // Act
            service.handlePlayerAbandonment(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, ATTACKER_ID);

            // Assert
            expect(playerManagerMock.incrementCombatsWon).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID);

            // Verify combat end event is emitted
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                CombatEventType.CombatEnded,
                expect.objectContaining({
                    channelId: CHANNEL_ID,
                    attackerId: ATTACKER_ID,
                    defenderId: DEFENDER_ID,
                    endReason: CombatEndReasonType.PlayerAbandonment,
                    winnerId: DEFENDER_ID,
                    loserId: ATTACKER_ID,
                }),
            );

            // Verify combat is cleaned up
            expect(combatTimerServiceMock.cleanupCombatTimers).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatOrchestratorMock.removeCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.TimerResumed, {
                channelId: CHANNEL_ID,
                timeRemaining: TURN_TIME_REMAINING,
            });
        });

        it('should handle abandonment when defender abandons', () => {
            // Arrange
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === ATTACKER_ID) return { ...mockAttacker, combatsWon: 1 };
                return null;
            });

            // Act
            service.handlePlayerAbandonment(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, DEFENDER_ID);

            // Assert
            expect(playerManagerMock.incrementCombatsWon).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID);

            // Verify combat end event is emitted
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                CombatEventType.CombatEnded,
                expect.objectContaining({
                    channelId: CHANNEL_ID,
                    attackerId: ATTACKER_ID,
                    defenderId: DEFENDER_ID,
                    endReason: CombatEndReasonType.PlayerAbandonment,
                    winnerId: ATTACKER_ID,
                    loserId: DEFENDER_ID,
                }),
            );
        });
    });

    describe('emitCombatWinsUpdated', () => {
        it('should emit combat wins updated event', () => {
            // Arrange
            playerManagerMock.getPlayer.mockImplementation((channelId, playerId) => {
                if (playerId === ATTACKER_ID) return { ...mockAttacker, combatsWon: 1 };
                if (playerId === DEFENDER_ID) return mockDefender;
                return null;
            });

            // Act
            service.handlePlayerVictory(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, ATTACKER_ID);

            // Assert
            expect(eventBusMock.emit).toHaveBeenCalledWith(CombatEventType.CombatWinsUpdated, {
                channelId: CHANNEL_ID,
                playerId: ATTACKER_ID,
                newValue: 1,
            });
        });
    });
});
