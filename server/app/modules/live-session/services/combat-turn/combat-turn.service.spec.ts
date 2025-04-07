/* eslint-disable @typescript-eslint/no-explicit-any */
import { CombatTimerExpiredEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { CombatState } from '@app/modules/live-session/models/combat.model';
import { CombatActionService } from '@app/modules/live-session/services/combat-action/combat-action.service';
import { CombatManager } from '@app/modules/live-session/services/combat-manager/combat-manager.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { CombatActionType } from '@common/dtos/combat-event.dto';
import { Test, TestingModule } from '@nestjs/testing';
import { CombatTurnService } from './combat-turn.service';

describe('CombatTurnService', () => {
    let service: CombatTurnService;
    let eventBusMock: jest.Mocked<EventBusService>;
    let combatOrchestratorMock: jest.Mocked<CombatOrchestratorService>;
    let combatManagerMock: jest.Mocked<CombatManager>;
    let combatActionServiceMock: jest.Mocked<CombatActionService>;

    // Test constants
    const CHANNEL_ID = 'test-channel';
    const ATTACKER_ID = 'attacker-id';
    const DEFENDER_ID = 'defender-id';
    const SUBSCRIPTION_ID = 'combat-turn-service';

    // Mock combat state
    const mockCombatState: CombatState = {
        attackerId: ATTACKER_ID,
        defenderId: DEFENDER_ID,
        channelId: CHANNEL_ID,
        combatTurn: {
            currentAttackerId: ATTACKER_ID,
            turnDuration: 5,
            turnTimeRemaining: 4,
            hasPerformedAction: false,
        },
        evasionAttemptsLeft: {
            [ATTACKER_ID]: 2,
            [DEFENDER_ID]: 2,
        },
    };

    const mockCombatStateWithActionPerformed: CombatState = {
        ...mockCombatState,
        combatTurn: {
            ...mockCombatState.combatTurn,
            hasPerformedAction: true,
        },
    };

    // Mock timer expired event
    const mockTimerExpiredEvent: CombatTimerExpiredEvent = {
        type: TimerEventType.CombatTimerExpired,
        channelId: CHANNEL_ID,
        attackerId: ATTACKER_ID,
        defenderId: DEFENDER_ID,
    };

    beforeEach(async () => {
        // Create mocks for all dependencies
        eventBusMock = {
            on: jest.fn(),
            emit: jest.fn(),
            unsubscribeAll: jest.fn(),
        } as any;

        combatOrchestratorMock = {
            getCombat: jest.fn().mockReturnValue(mockCombatState),
        } as any;

        combatManagerMock = {
            updateCurrentAttacker: jest.fn(),
            updateHasPerformedAction: jest.fn(),
        } as any;

        combatActionServiceMock = {
            attack: jest.fn(),
        } as any;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatTurnService,
                { provide: EventBusService, useValue: eventBusMock },
                { provide: CombatOrchestratorService, useValue: combatOrchestratorMock },
                { provide: CombatManager, useValue: combatManagerMock },
                { provide: CombatActionService, useValue: combatActionServiceMock },
            ],
        }).compile();

        service = module.get<CombatTurnService>(CombatTurnService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('constructor', () => {
        it('should register event listeners', () => {
            // Assert
            expect(eventBusMock.on).toHaveBeenCalledWith(TimerEventType.CombatTimerExpired, expect.any(Function), SUBSCRIPTION_ID);
        });
    });

    describe('onModuleDestroy', () => {
        it('should unregister all event listeners', () => {
            // Act
            service.onModuleDestroy();

            // Assert
            expect(eventBusMock.unsubscribeAll).toHaveBeenCalledWith(SUBSCRIPTION_ID);
        });
    });

    describe('handleCombatTimerExpired', () => {
        it('should trigger automatic attack when no action was performed', () => {
            // Arrange
            const onHandler = eventBusMock.on.mock.calls[0][1];

            // Act
            onHandler(mockTimerExpiredEvent);

            // Assert
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatActionServiceMock.attack).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, CombatActionType.Automatic);
        });

        it('should not trigger automatic attack when action was already performed', () => {
            // Arrange
            combatOrchestratorMock.getCombat.mockReturnValueOnce(mockCombatStateWithActionPerformed);
            const onHandler = eventBusMock.on.mock.calls[0][1];

            // Act
            onHandler(mockTimerExpiredEvent);

            // Assert
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatActionServiceMock.attack).not.toHaveBeenCalled();
        });

        it('should change turn from attacker to defender', () => {
            // Arrange
            const onHandler = eventBusMock.on.mock.calls[0][1];

            // Act
            onHandler(mockTimerExpiredEvent);

            // Assert
            expect(combatManagerMock.updateCurrentAttacker).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, DEFENDER_ID);
            expect(combatManagerMock.updateHasPerformedAction).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, false);
            expect(eventBusMock.emit).toHaveBeenCalledWith(CombatEventType.TurnChanged, {
                channelId: CHANNEL_ID,
                attackerId: ATTACKER_ID,
                defenderId: DEFENDER_ID,
                currentAttackerId: DEFENDER_ID,
            });
        });

        it('should change turn from defender to attacker', () => {
            // Arrange
            const modifiedCombatState = {
                ...mockCombatState,
                combatTurn: {
                    ...mockCombatState.combatTurn,
                    currentAttackerId: DEFENDER_ID,
                },
            };
            combatOrchestratorMock.getCombat.mockReturnValueOnce(modifiedCombatState);
            const onHandler = eventBusMock.on.mock.calls[0][1];

            // Act
            onHandler(mockTimerExpiredEvent);

            // Assert
            expect(combatManagerMock.updateCurrentAttacker).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, ATTACKER_ID);
            expect(eventBusMock.emit).toHaveBeenCalledWith(CombatEventType.TurnChanged, {
                channelId: CHANNEL_ID,
                attackerId: ATTACKER_ID,
                defenderId: DEFENDER_ID,
                currentAttackerId: ATTACKER_ID,
            });
        });

        it('should do nothing if combat no longer exists', () => {
            // Arrange
            combatOrchestratorMock.getCombat.mockReturnValueOnce(null);
            const onHandler = eventBusMock.on.mock.calls[0][1];

            // Act
            onHandler(mockTimerExpiredEvent);

            // Assert
            expect(combatOrchestratorMock.getCombat).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID);
            expect(combatActionServiceMock.attack).not.toHaveBeenCalled();
            expect(combatManagerMock.updateCurrentAttacker).not.toHaveBeenCalled();
            expect(combatManagerMock.updateHasPerformedAction).not.toHaveBeenCalled();
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });
    });
});
