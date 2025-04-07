/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import {
    CombatAttackMissEvent,
    CombatAttackSuccessEvent,
    CombatEvasionFailureEvent,
    CombatEvasionSuccessEvent,
} from '@app/modules/live-session/events/event-payloads';
import { CombatEventType } from '@app/modules/live-session/events/event-types';
import { CombatActionService } from '@app/modules/live-session/services/combat-action/combat-action.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import {
    CombatAction,
    CombatActionCompletedEventDto,
    CombatActionRequestDto,
    CombatActionType,
    CombatSocketEvent,
} from '@common/dtos/combat-event.dto';
import { CombatGateway } from './combat.gateway';

describe('CombatGateway', () => {
    let gateway: CombatGateway;
    let eventBus: EventBusService;
    let combatActionService: CombatActionService;
    let combatOrchestrator: CombatOrchestratorService;
    let server: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockAttackerId = 'attacker123';
    const mockDefenderId = 'defender123';
    const mockCombatRoomId = 'combat-channel123-attacker123-defender123';

    const mockSubscription = { unsubscribe: jest.fn() };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatGateway,
                {
                    provide: EventBusService,
                    useValue: {
                        on: jest.fn().mockReturnValue(mockSubscription),
                        unsubscribeAll: jest.fn(),
                    },
                },
                {
                    provide: CombatActionService,
                    useValue: {
                        attack: jest.fn(),
                        evade: jest.fn(),
                    },
                },
                {
                    provide: CombatOrchestratorService,
                    useValue: {
                        generateCombatKey: jest
                            .fn()
                            .mockImplementation((channelId, attackerId, defenderId) => `combat-${channelId}-${attackerId}-${defenderId}`),
                        getCombat: jest.fn(),
                        getPlayerCombat: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<CombatGateway>(CombatGateway);
        eventBus = module.get<EventBusService>(EventBusService);
        combatActionService = module.get<CombatActionService>(CombatActionService);
        combatOrchestrator = module.get<CombatOrchestratorService>(CombatOrchestratorService);

        // Mock server
        server = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
        } as unknown as Server;

        // Set the private server property using reflection
        Object.defineProperty(gateway, 'server', { value: server });
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('initialization', () => {
        it('should subscribe to events on init', () => {
            // Act
            gateway.onModuleInit();

            // Assert
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(eventBus.on).toHaveBeenCalledTimes(4);
            expect(eventBus.on).toHaveBeenCalledWith(CombatEventType.AttackSuccess, expect.any(Function), 'combat-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(CombatEventType.AttackMiss, expect.any(Function), 'combat-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(CombatEventType.EvasionSuccess, expect.any(Function), 'combat-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(CombatEventType.EvasionFailure, expect.any(Function), 'combat-gateway');
        });

        it('should unsubscribe from all events on destroy', () => {
            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('combat-gateway');
        });
    });

    describe('handleCombatAction', () => {
        it('should handle attack action', () => {
            // Arrange
            const mockSocket = { id: 'socket123' } as Socket;
            const mockActionData: CombatActionRequestDto = {
                action: CombatAction.Attack,
                channelId: mockChannelId,
                playerId: mockAttackerId,
            };

            // Act
            gateway.handleCombatAction(mockSocket, mockActionData);

            // Assert
            expect(combatActionService.attack).toHaveBeenCalledWith(mockChannelId, mockAttackerId);
        });

        it('should handle evade action and update evasion attempts', () => {
            // Arrange
            const mockSocket = { id: 'socket123' } as Socket;
            const mockActionData: CombatActionRequestDto = {
                action: CombatAction.Evade,
                channelId: mockChannelId,
                playerId: mockAttackerId,
            };

            const mockCombat = {
                channelId: mockChannelId,
                attackerId: mockAttackerId,
                defenderId: mockDefenderId,
                evasionAttemptsLeft: { [mockAttackerId]: 2 },
                combatTurn: {
                    turnTimeRemaining: 20000,
                    turnDuration: 30000,
                    currentAttackerId: mockAttackerId,
                },
            };

            jest.spyOn(combatOrchestrator, 'getPlayerCombat').mockReturnValue(mockCombat);

            // Act
            gateway.handleCombatAction(mockSocket, mockActionData);

            // Assert
            expect(combatActionService.evade).toHaveBeenCalledWith(mockChannelId, mockAttackerId);
            expect(combatOrchestrator.getPlayerCombat).toHaveBeenCalledWith(mockChannelId, mockAttackerId);
            expect(combatOrchestrator.generateCombatKey).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
            expect(server.to).toHaveBeenCalledWith(mockCombatRoomId);
            expect(server.to(mockCombatRoomId).emit).toHaveBeenCalledWith(
                CombatSocketEvent.EvasionAttemptsUpdated,
                expect.objectContaining({
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    evasionAttemptsLeft: { [mockAttackerId]: 2 },
                    playerId: mockAttackerId,
                }),
            );
        });

        it('should not update evasion attempts if combat is not found', () => {
            // Arrange
            const mockSocket = { id: 'socket123' } as Socket;
            const mockActionData: CombatActionRequestDto = {
                action: CombatAction.Evade,
                channelId: mockChannelId,
                playerId: mockAttackerId,
            };

            jest.spyOn(combatOrchestrator, 'getPlayerCombat').mockReturnValue(null);

            // Act
            gateway.handleCombatAction(mockSocket, mockActionData);

            // Assert
            expect(combatActionService.evade).toHaveBeenCalledWith(mockChannelId, mockAttackerId);
            expect(combatOrchestrator.getPlayerCombat).toHaveBeenCalledWith(mockChannelId, mockAttackerId);
            expect(server.to).not.toHaveBeenCalled();
        });
    });

    describe('event handlers', () => {
        describe('handleAttackSuccess', () => {
            it('should emit action completed event for successful attack', () => {
                // Arrange
                const mockEvent: CombatAttackSuccessEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    actionType: CombatActionType.Manual,
                    attackerRoll: { value: 15, sides: 20 },
                    defenderRoll: { value: 10, sides: 20 },
                    attackerTotal: 20,
                    defenderTotal: 15,
                    type: CombatEventType.AttackSuccess,
                };

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the attack success handler (first call to eventBus.on)
                const attackSuccessHandler = onSpy.mock.calls[0][1];

                // Act
                attackSuccessHandler(mockEvent);

                // Assert
                expect(combatOrchestrator.generateCombatKey).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(server.to).toHaveBeenCalledWith(mockCombatRoomId);
                expect(server.to(mockCombatRoomId).emit).toHaveBeenCalledWith(
                    CombatSocketEvent.ActionCompleted,
                    expect.objectContaining({
                        channelId: mockChannelId,
                        attackerId: mockAttackerId,
                        defenderId: mockDefenderId,
                        actionTaken: CombatAction.Attack,
                        isSuccessful: true,
                        actionType: CombatActionType.Manual,
                        attackerRoll: { value: 15, sides: 20 },
                        defenderRoll: { value: 10, sides: 20 },
                        attackerTotal: 20,
                        defenderTotal: 15,
                    } as CombatActionCompletedEventDto),
                );
            });

            it('should use default actionType when not provided', () => {
                // Arrange
                const mockEvent: CombatAttackSuccessEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    actionType: undefined, // Explicitly set to undefined
                    attackerRoll: { value: 15, sides: 20 },
                    defenderRoll: { value: 10, sides: 20 },
                    attackerTotal: 20,
                    defenderTotal: 15,
                    type: CombatEventType.AttackSuccess,
                };

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the attack success handler (first call to eventBus.on)
                const attackSuccessHandler = onSpy.mock.calls[0][1];

                // Act
                attackSuccessHandler(mockEvent);

                // Assert
                expect(server.to(mockCombatRoomId).emit).toHaveBeenCalledWith(
                    CombatSocketEvent.ActionCompleted,
                    expect.objectContaining({
                        actionType: CombatActionType.Manual, // Should use default
                    }),
                );
            });
        });

        describe('handleAttackMiss', () => {
            it('should emit action completed event for missed attack when combat exists', () => {
                // Arrange
                const mockEvent: CombatAttackMissEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    actionType: CombatActionType.Manual,
                    attackerRoll: { value: 5, sides: 20 },
                    defenderRoll: { value: 15, sides: 20 },
                    attackerTotal: 10,
                    defenderTotal: 20,
                    type: CombatEventType.AttackMiss,
                };

                const mockCombat = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    evasionAttemptsLeft: { [mockAttackerId]: 2 },
                    combatTurn: {
                        turnTimeRemaining: 20000,
                        turnDuration: 30000,
                        currentAttackerId: mockAttackerId,
                    },
                };

                jest.spyOn(combatOrchestrator, 'getCombat').mockReturnValue(mockCombat);

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the attack miss handler (second call to eventBus.on)
                const attackMissHandler = onSpy.mock.calls[1][1];

                // Act
                attackMissHandler(mockEvent);

                // Assert
                expect(combatOrchestrator.generateCombatKey).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(combatOrchestrator.getCombat).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(server.to).toHaveBeenCalledWith(mockCombatRoomId);
                expect(server.to(mockCombatRoomId).emit).toHaveBeenCalledWith(
                    CombatSocketEvent.ActionCompleted,
                    expect.objectContaining({
                        channelId: mockChannelId,
                        attackerId: mockAttackerId,
                        defenderId: mockDefenderId,
                        actionTaken: CombatAction.Attack,
                        isSuccessful: false,
                        actionType: CombatActionType.Manual,
                        attackerRoll: { value: 5, sides: 20 },
                        defenderRoll: { value: 15, sides: 20 },
                        attackerTotal: 10,
                        defenderTotal: 20,
                    } as CombatActionCompletedEventDto),
                );
            });

            it('should use default actionType when not provided', () => {
                // Arrange
                const mockEvent: CombatAttackMissEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    actionType: undefined, // Explicitly set to undefined
                    attackerRoll: { value: 5, sides: 20 },
                    defenderRoll: { value: 15, sides: 20 },
                    attackerTotal: 10,
                    defenderTotal: 20,
                    type: CombatEventType.AttackMiss,
                };

                const mockCombat = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    evasionAttemptsLeft: { [mockAttackerId]: 2 },
                    combatTurn: {
                        turnTimeRemaining: 20000,
                        turnDuration: 30000,
                        currentAttackerId: mockAttackerId,
                    },
                };

                jest.spyOn(combatOrchestrator, 'getCombat').mockReturnValue(mockCombat);

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the attack miss handler (second call to eventBus.on)
                const attackMissHandler = onSpy.mock.calls[1][1];

                // Act
                attackMissHandler(mockEvent);

                // Assert
                expect(server.to(mockCombatRoomId).emit).toHaveBeenCalledWith(
                    CombatSocketEvent.ActionCompleted,
                    expect.objectContaining({
                        actionType: CombatActionType.Manual, // Should use default
                    }),
                );
            });

            it('should not emit when combat does not exist', () => {
                // Arrange
                const mockEvent: CombatAttackMissEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    actionType: CombatActionType.Manual,
                    attackerRoll: { value: 5, sides: 20 },
                    defenderRoll: { value: 15, sides: 20 },
                    attackerTotal: 10,
                    defenderTotal: 20,
                    type: CombatEventType.AttackMiss,
                };

                jest.spyOn(combatOrchestrator, 'getCombat').mockReturnValue(null);

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the attack miss handler (second call to eventBus.on)
                const attackMissHandler = onSpy.mock.calls[1][1];

                // Act
                attackMissHandler(mockEvent);

                // Assert
                expect(combatOrchestrator.generateCombatKey).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(combatOrchestrator.getCombat).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(server.to).not.toHaveBeenCalled();
            });
        });

        describe('handleEvasionSuccess', () => {
            it('should emit action completed event for successful evasion', () => {
                // Arrange
                const mockEvent: CombatEvasionSuccessEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    actionType: CombatActionType.Manual,
                    playerId: mockDefenderId,
                    type: CombatEventType.EvasionSuccess,
                };

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the evasion success handler (third call to eventBus.on)
                const evasionSuccessHandler = onSpy.mock.calls[2][1];

                // Act
                evasionSuccessHandler(mockEvent);

                // Assert
                expect(combatOrchestrator.generateCombatKey).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(server.to).toHaveBeenCalledWith(mockCombatRoomId);
                expect(server.to(mockCombatRoomId).emit).toHaveBeenCalledWith(
                    CombatSocketEvent.ActionCompleted,
                    expect.objectContaining({
                        channelId: mockChannelId,
                        attackerId: mockAttackerId,
                        defenderId: mockDefenderId,
                        actionTaken: CombatAction.Evade,
                        isSuccessful: true,
                        actionType: CombatActionType.Manual,
                    } as CombatActionCompletedEventDto),
                );
            });

            it('should use default actionType when not provided', () => {
                // Arrange
                const mockEvent: CombatEvasionSuccessEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    actionType: undefined, // Explicitly set to undefined
                    playerId: mockDefenderId,
                    type: CombatEventType.EvasionSuccess,
                };

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the evasion success handler (third call to eventBus.on)
                const evasionSuccessHandler = onSpy.mock.calls[2][1];

                // Act
                evasionSuccessHandler(mockEvent);

                // Assert
                expect(server.to(mockCombatRoomId).emit).toHaveBeenCalledWith(
                    CombatSocketEvent.ActionCompleted,
                    expect.objectContaining({
                        actionType: CombatActionType.Manual, // Should use default
                    }),
                );
            });
        });

        describe('handleEvasionFailure', () => {
            it('should emit action completed event for failed evasion when combat exists', () => {
                // Arrange
                const mockEvent: CombatEvasionFailureEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    actionType: CombatActionType.Manual,
                    playerId: mockDefenderId,
                    type: CombatEventType.EvasionFailure,
                };

                const mockCombat = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    evasionAttemptsLeft: { [mockAttackerId]: 1 },
                    combatTurn: {
                        turnTimeRemaining: 20000,
                        turnDuration: 30000,
                        currentAttackerId: mockAttackerId,
                    },
                };
                jest.spyOn(combatOrchestrator, 'getCombat').mockReturnValue(mockCombat);

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the evasion failure handler (fourth call to eventBus.on)
                const evasionFailureHandler = onSpy.mock.calls[3][1];

                // Act
                evasionFailureHandler(mockEvent);

                // Assert
                expect(combatOrchestrator.generateCombatKey).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(combatOrchestrator.getCombat).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(server.to).toHaveBeenCalledWith(mockCombatRoomId);
                expect(server.to(mockCombatRoomId).emit).toHaveBeenCalledWith(
                    CombatSocketEvent.ActionCompleted,
                    expect.objectContaining({
                        channelId: mockChannelId,
                        attackerId: mockAttackerId,
                        defenderId: mockDefenderId,
                        actionTaken: CombatAction.Evade,
                        isSuccessful: false,
                        actionType: CombatActionType.Manual,
                    } as CombatActionCompletedEventDto),
                );
            });

            it('should use default actionType when not provided', () => {
                // Arrange
                const mockEvent: CombatEvasionFailureEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    actionType: undefined, // Explicitly set to undefined
                    playerId: mockDefenderId,
                    type: CombatEventType.EvasionFailure,
                };

                const mockCombat = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    evasionAttemptsLeft: { [mockAttackerId]: 1 },
                    combatTurn: {
                        turnTimeRemaining: 20000,
                        turnDuration: 30000,
                        currentAttackerId: mockAttackerId,
                    },
                };
                jest.spyOn(combatOrchestrator, 'getCombat').mockReturnValue(mockCombat);

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the evasion failure handler (fourth call to eventBus.on)
                const evasionFailureHandler = onSpy.mock.calls[3][1];

                // Act
                evasionFailureHandler(mockEvent);

                // Assert
                expect(server.to(mockCombatRoomId).emit).toHaveBeenCalledWith(
                    CombatSocketEvent.ActionCompleted,
                    expect.objectContaining({
                        actionType: CombatActionType.Manual, // Should use default
                    }),
                );
            });

            it('should not emit when combat does not exist', () => {
                // Arrange
                const mockEvent: CombatEvasionFailureEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    actionType: CombatActionType.Manual,
                    playerId: mockDefenderId,
                    type: CombatEventType.EvasionFailure,
                };

                jest.spyOn(combatOrchestrator, 'getCombat').mockReturnValue(null);

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the evasion failure handler (fourth call to eventBus.on)
                const evasionFailureHandler = onSpy.mock.calls[3][1];

                // Act
                evasionFailureHandler(mockEvent);

                // Assert
                expect(combatOrchestrator.generateCombatKey).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(combatOrchestrator.getCombat).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(server.to).not.toHaveBeenCalled();
            });
        });
    });

    describe('updateAndEmitEvasionAttempts', () => {
        it('should emit updated evasion attempts when combat exists', () => {
            // Arrange
            const mockCombat = {
                channelId: mockChannelId,
                attackerId: mockAttackerId,
                defenderId: mockDefenderId,
                evasionAttemptsLeft: { [mockAttackerId]: 1 },
                combatTurn: {
                    turnTimeRemaining: 20000,
                    turnDuration: 30000,
                    currentAttackerId: mockAttackerId,
                },
            };

            jest.spyOn(combatOrchestrator, 'getPlayerCombat').mockReturnValue(mockCombat);

            // Act
            (gateway as any).updateAndEmitEvasionAttempts(mockChannelId, mockAttackerId);

            // Assert
            expect(combatOrchestrator.getPlayerCombat).toHaveBeenCalledWith(mockChannelId, mockAttackerId);
            expect(combatOrchestrator.generateCombatKey).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
            expect(server.to).toHaveBeenCalledWith(mockCombatRoomId);
            expect(server.to(mockCombatRoomId).emit).toHaveBeenCalledWith(
                CombatSocketEvent.EvasionAttemptsUpdated,
                expect.objectContaining({
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    evasionAttemptsLeft: { [mockAttackerId]: 1 },
                    playerId: mockAttackerId,
                }),
            );
        });

        it('should not emit when combat does not exist', () => {
            // Arrange
            jest.spyOn(combatOrchestrator, 'getPlayerCombat').mockReturnValue(null);

            // Act
            (gateway as any).updateAndEmitEvasionAttempts(mockChannelId, mockAttackerId);

            // Assert
            expect(combatOrchestrator.getPlayerCombat).toHaveBeenCalledWith(mockChannelId, mockAttackerId);
            expect(server.to).not.toHaveBeenCalled();
        });
    });
});
