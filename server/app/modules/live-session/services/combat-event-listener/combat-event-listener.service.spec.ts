/* eslint-disable @typescript-eslint/no-explicit-any */
import { DiceRoll } from '@app/modules/live-session/events/event-models';
import {
    CombatAttackMissEvent,
    CombatAttackSuccessEvent,
    CombatEvasionFailureEvent,
    CombatEvasionSuccessEvent,
} from '@app/modules/live-session/events/event-payloads';
import { CombatEventType } from '@app/modules/live-session/events/event-types';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { CombatLifecycleService } from '@app/modules/live-session/services/combat-lifecycle/combat-lifecycle.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { CombatActionType } from '@common/dtos/combat-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { CombatEventListenerService } from './combat-event-listener.service';

describe('CombatEventListenerService', () => {
    let service: CombatEventListenerService;
    let eventBusMock: jest.Mocked<EventBusService>;
    let combatLifecycleServiceMock: jest.Mocked<CombatLifecycleService>;
    let playerManagerMock: jest.Mocked<PlayerManager>;

    // Test constants
    const CHANNEL_ID = 'test-channel';
    const ATTACKER_ID = 'attacker-id';
    const DEFENDER_ID = 'defender-id';
    const SUBSCRIBER_ID = 'combat-event-listener';

    // Mock dice rolls
    const mockDiceRoll6: DiceRoll = { value: 6, sides: 6 };
    const mockDiceRoll5: DiceRoll = { value: 5, sides: 6 };
    const mockDiceRoll3: DiceRoll = { value: 3, sides: 6 };
    const mockDiceRoll2: DiceRoll = { value: 2, sides: 6 };

    // Mock event payloads
    const mockAttackSuccessEvent: CombatAttackSuccessEvent = {
        type: CombatEventType.AttackSuccess,
        channelId: CHANNEL_ID,
        attackerId: ATTACKER_ID,
        defenderId: DEFENDER_ID,
        actionType: CombatActionType.Manual,
        attackerRoll: mockDiceRoll6,
        defenderRoll: mockDiceRoll3,
        attackerTotal: 11,
        defenderTotal: 7,
    };

    const mockAttackMissEvent: CombatAttackMissEvent = {
        type: CombatEventType.AttackMiss,
        channelId: CHANNEL_ID,
        attackerId: ATTACKER_ID,
        defenderId: DEFENDER_ID,
        actionType: CombatActionType.Manual,
        attackerRoll: mockDiceRoll2,
        defenderRoll: mockDiceRoll5,
        attackerTotal: 7,
        defenderTotal: 9,
    };

    const mockEvasionSuccessEvent: CombatEvasionSuccessEvent = {
        type: CombatEventType.EvasionSuccess,
        channelId: CHANNEL_ID,
        attackerId: ATTACKER_ID,
        defenderId: DEFENDER_ID,
        playerId: DEFENDER_ID,
        actionType: CombatActionType.Manual,
    };

    const mockEvasionFailureEvent: CombatEvasionFailureEvent = {
        type: CombatEventType.EvasionFailure,
        channelId: CHANNEL_ID,
        attackerId: ATTACKER_ID,
        defenderId: DEFENDER_ID,
        playerId: DEFENDER_ID,
        actionType: CombatActionType.Manual,
    };

    // Mock participants
    const mockDefender: SessionParticipant = {
        id: DEFENDER_ID,
        name: 'Defender',
        spawnPoint: { row: 0, col: 0 },
        position: { row: 2, col: 2 },
        avatar: Avatar.BlueWarrior,
        attributeModifier: Attribute.Defense,
        attributes: {
            [Attribute.Health]: 5, // Low health for testing victory condition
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
    };

    const mockDefenderDefeated: SessionParticipant = {
        ...mockDefender,
        attributes: {
            ...mockDefender.attributes,
            [Attribute.Health]: 0,
        },
    };

    beforeEach(async () => {
        // Create mock event subscription
        const mockSubscription = {
            unsubscribe: jest.fn(),
        };

        // Create mocks for all dependencies
        eventBusMock = {
            on: jest.fn().mockReturnValue(mockSubscription),
            emit: jest.fn(),
            unsubscribeAll: jest.fn(),
        } as any;

        combatLifecycleServiceMock = {
            handlePlayerVictory: jest.fn(),
            handleEvasionSuccess: jest.fn(),
        } as any;

        playerManagerMock = {
            getPlayer: jest.fn().mockReturnValue(mockDefender),
        } as any;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatEventListenerService,
                { provide: EventBusService, useValue: eventBusMock },
                { provide: CombatLifecycleService, useValue: combatLifecycleServiceMock },
                { provide: PlayerManager, useValue: playerManagerMock },
            ],
        }).compile();

        service = module.get<CombatEventListenerService>(CombatEventListenerService);

        // Spy on logger to prevent console spam during tests
        // eslint-disable-next-line @typescript-eslint/no-empty-function
        jest.spyOn(service['logger'], 'log').mockImplementation(() => {});
        // eslint-disable-next-line @typescript-eslint/no-empty-function
        jest.spyOn(service['logger'], 'debug').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('onModuleInit', () => {
        it('should subscribe to combat events', () => {
            // Act
            service.onModuleInit();

            // Assert
            expect(eventBusMock.on).toHaveBeenCalledWith(CombatEventType.AttackSuccess, expect.any(Function), SUBSCRIBER_ID);
            expect(eventBusMock.on).toHaveBeenCalledWith(CombatEventType.AttackMiss, expect.any(Function), SUBSCRIBER_ID);
            expect(eventBusMock.on).toHaveBeenCalledWith(CombatEventType.EvasionSuccess, expect.any(Function), SUBSCRIBER_ID);
            expect(eventBusMock.on).toHaveBeenCalledWith(CombatEventType.EvasionFailure, expect.any(Function), SUBSCRIBER_ID);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(eventBusMock.on).toHaveBeenCalledTimes(4);
        });
    });

    describe('onModuleDestroy', () => {
        it('should clean up all event listeners', () => {
            // Arrange
            const mockSubscription = { unsubscribe: jest.fn() };
            service['eventSubscriptions'].add(mockSubscription as any);
            service['eventSubscriptions'].add({ unsubscribe: jest.fn() } as any);

            // Act
            service.onModuleDestroy();

            // Assert
            expect(mockSubscription.unsubscribe).toHaveBeenCalled();
            expect(eventBusMock.unsubscribeAll).toHaveBeenCalledWith(SUBSCRIBER_ID);
            expect(service['eventSubscriptions'].size).toBe(0);
        });
    });

    describe('handleAttackSuccess', () => {
        it('should not trigger player victory when defender has health remaining', () => {
            // Arrange
            playerManagerMock.getPlayer.mockReturnValueOnce(mockDefender);

            // Act
            service['handleAttackSuccess'](mockAttackSuccessEvent);

            // Assert
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID);
            expect(combatLifecycleServiceMock.handlePlayerVictory).not.toHaveBeenCalled();
        });

        it('should trigger player victory when defender is defeated', () => {
            // Arrange
            playerManagerMock.getPlayer.mockReturnValueOnce(mockDefenderDefeated);

            // Act
            service['handleAttackSuccess'](mockAttackSuccessEvent);

            // Assert
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID);
            expect(combatLifecycleServiceMock.handlePlayerVictory).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, ATTACKER_ID);
        });

        it('should do nothing if defender does not exist', () => {
            // Arrange
            playerManagerMock.getPlayer.mockReturnValueOnce(null);

            // Act
            service['handleAttackSuccess'](mockAttackSuccessEvent);

            // Assert
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(CHANNEL_ID, DEFENDER_ID);
            expect(combatLifecycleServiceMock.handlePlayerVictory).not.toHaveBeenCalled();
        });
    });

    describe('handleAttackMiss', () => {
        it('should log debug information and do nothing else', () => {
            // Arrange
            const debugSpy = jest.spyOn(service['logger'], 'debug');

            // Act
            service['handleAttackMiss'](mockAttackMissEvent);

            // Assert
            expect(debugSpy).toHaveBeenCalled();
            expect(playerManagerMock.getPlayer).not.toHaveBeenCalled();
            expect(combatLifecycleServiceMock.handlePlayerVictory).not.toHaveBeenCalled();
        });
    });

    describe('handleEvasionSuccess', () => {
        it('should delegate to combat lifecycle service', () => {
            // Act
            service['handleEvasionSuccess'](mockEvasionSuccessEvent);

            // Assert
            expect(combatLifecycleServiceMock.handleEvasionSuccess).toHaveBeenCalledWith(CHANNEL_ID, ATTACKER_ID, DEFENDER_ID, DEFENDER_ID);
        });
    });

    describe('handleEvasionFailure', () => {
        it('should log debug information and do nothing else', () => {
            // Arrange
            const debugSpy = jest.spyOn(service['logger'], 'debug');

            // Act
            service['handleEvasionFailure'](mockEvasionFailureEvent);

            // Assert
            expect(debugSpy).toHaveBeenCalled();
            expect(combatLifecycleServiceMock.handleEvasionSuccess).not.toHaveBeenCalled();
        });
    });

    describe('event subscription', () => {
        it('should correctly forward events to handlers', () => {
            // Arrange - Create spy methods
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            const handleAttackSuccessSpy = jest.spyOn(service as any, 'handleAttackSuccess').mockImplementation(() => {});
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            const handleAttackMissSpy = jest.spyOn(service as any, 'handleAttackMiss').mockImplementation(() => {});
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            const handleEvasionSuccessSpy = jest.spyOn(service as any, 'handleEvasionSuccess').mockImplementation(() => {});
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            const handleEvasionFailureSpy = jest.spyOn(service as any, 'handleEvasionFailure').mockImplementation(() => {});

            // Setup event handlers to be returned by eventBus.on
            let attackSuccessHandler: (event: CombatAttackSuccessEvent) => void;
            let attackMissHandler: (event: CombatAttackMissEvent) => void;
            let evasionSuccessHandler: (event: CombatEvasionSuccessEvent) => void;
            let evasionFailureHandler: (event: CombatEvasionFailureEvent) => void;

            // Mock the event bus to capture handlers
            eventBusMock.on.mockImplementation((eventType, handler) => {
                if (eventType === CombatEventType.AttackSuccess) {
                    attackSuccessHandler = handler;
                } else if (eventType === CombatEventType.AttackMiss) {
                    attackMissHandler = handler;
                } else if (eventType === CombatEventType.EvasionSuccess) {
                    evasionSuccessHandler = handler;
                } else if (eventType === CombatEventType.EvasionFailure) {
                    evasionFailureHandler = handler;
                }
                return { unsubscribe: jest.fn() };
            });

            // Act - init the service to register event handlers
            service.onModuleInit();

            // Call the handlers with mock events
            attackSuccessHandler(mockAttackSuccessEvent);
            attackMissHandler(mockAttackMissEvent);
            evasionSuccessHandler(mockEvasionSuccessEvent);
            evasionFailureHandler(mockEvasionFailureEvent);

            // Assert - check that the spied handler methods were called with the right arguments
            expect(handleAttackSuccessSpy).toHaveBeenCalledWith(mockAttackSuccessEvent);
            expect(handleAttackMissSpy).toHaveBeenCalledWith(mockAttackMissEvent);
            expect(handleEvasionSuccessSpy).toHaveBeenCalledWith(mockEvasionSuccessEvent);
            expect(handleEvasionFailureSpy).toHaveBeenCalledWith(mockEvasionFailureEvent);
        });
    });
});
