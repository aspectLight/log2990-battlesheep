import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';

import { CombatTurnChangedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType } from '@app/modules/live-session/events/event-types';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { CombatSocketEvent } from '@common/dtos/combat-event.dto';
import { CombatTurnGateway } from './combat-turn.gateway';

describe('CombatTurnGateway', () => {
    let gateway: CombatTurnGateway;
    let eventBus: EventBusService;
    let combatOrchestrator: CombatOrchestratorService;
    let server: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockAttackerId = 'attacker123';
    const mockDefenderId = 'defender123';
    const mockCurrentAttackerId = 'current123';
    const mockCombatRoomId = 'combat-channel123-attacker123-defender123';

    const mockSubscription = { unsubscribe: jest.fn() };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatTurnGateway,
                {
                    provide: EventBusService,
                    useValue: {
                        on: jest.fn().mockReturnValue(mockSubscription),
                        unsubscribeAll: jest.fn(),
                    },
                },
                {
                    provide: CombatOrchestratorService,
                    useValue: {
                        generateCombatKey: jest
                            .fn()
                            .mockImplementation((channelId, attackerId, defenderId) => `combat-${channelId}-${attackerId}-${defenderId}`),
                        getCombat: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<CombatTurnGateway>(CombatTurnGateway);
        eventBus = module.get<EventBusService>(EventBusService);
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
        it('should subscribe to turn changed event on init', () => {
            // Act
            gateway.onModuleInit();

            // Assert
            expect(eventBus.on).toHaveBeenCalledTimes(1);
            expect(eventBus.on).toHaveBeenCalledWith(CombatEventType.TurnChanged, expect.any(Function), 'combat-turn-gateway');
        });

        it('should clean up event listeners on destroy', () => {
            // Arrange
            const mockEventSub = { unsubscribe: jest.fn() };
            jest.spyOn(eventBus, 'on').mockReturnValueOnce(mockEventSub);

            // Subscribe to events
            gateway.onModuleInit();

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(mockEventSub.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('combat-turn-gateway');
        });
    });

    describe('event handlers', () => {
        describe('handleCombatTurnChanged', () => {
            it('should emit turn event when combat exists', () => {
                // Arrange
                const mockEvent: CombatTurnChangedEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    currentAttackerId: mockCurrentAttackerId,
                    type: CombatEventType.TurnChanged,
                };

                const mockCombat = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    evasionAttemptsLeft: { [mockAttackerId]: 2, [mockDefenderId]: 2 },
                    combatTurn: {
                        turnTimeRemaining: 20000,
                        turnDuration: 30000,
                        currentAttackerId: mockCurrentAttackerId,
                    },
                };

                jest.spyOn(combatOrchestrator, 'getCombat').mockReturnValue(mockCombat);
                jest.spyOn(combatOrchestrator, 'generateCombatKey').mockReturnValue(mockCombatRoomId);

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the turn changed handler (first call to eventBus.on)
                const turnChangedHandler = onSpy.mock.calls[0][1];

                // Act
                turnChangedHandler(mockEvent);

                // Assert
                expect(combatOrchestrator.getCombat).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(combatOrchestrator.generateCombatKey).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(server.to).toHaveBeenCalledWith(mockCombatRoomId);
                expect(server.to(mockCombatRoomId).emit).toHaveBeenCalledWith(CombatSocketEvent.Turn, {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    currentAttackerId: mockCurrentAttackerId,
                    turnTimeRemaining: 20000,
                    turnDuration: 30000,
                    evasionAttemptsLeft: { [mockAttackerId]: 2, [mockDefenderId]: 2 },
                });
            });

            it('should not emit when combat does not exist', () => {
                // Arrange
                const mockEvent: CombatTurnChangedEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    currentAttackerId: mockCurrentAttackerId,
                    type: CombatEventType.TurnChanged,
                };

                jest.spyOn(combatOrchestrator, 'getCombat').mockReturnValue(null);

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the turn changed handler (first call to eventBus.on)
                const turnChangedHandler = onSpy.mock.calls[0][1];

                // Act
                turnChangedHandler(mockEvent);

                // Assert
                expect(combatOrchestrator.getCombat).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(server.to).not.toHaveBeenCalled();
            });
        });
    });

    describe('cleanupEventListeners', () => {
        it('should unsubscribe from all event subscriptions', () => {
            // Arrange
            const mockSub1 = { unsubscribe: jest.fn() };
            const mockSub2 = { unsubscribe: jest.fn() };

            // Use reflection to set private property
            Object.defineProperty(gateway, 'eventSubscriptions', {
                value: new Set([mockSub1, mockSub2]),
            });

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (gateway as any).cleanupEventListeners();

            // Assert
            expect(mockSub1.unsubscribe).toHaveBeenCalled();
            expect(mockSub2.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('combat-turn-gateway');
        });
    });
});
