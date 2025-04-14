import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';

import { CombatEndedEvent, CombatWinsUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEndReasonType, CombatEventType } from '@app/modules/live-session/events/event-types';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { CombatSocketEvent } from '@common/dtos/combat-event.dto';
import { CombatEndGateway } from './combat-end.gateway';

describe('CombatEndGateway', () => {
    let gateway: CombatEndGateway;
    let eventBus: EventBusService;
    let combatOrchestrator: CombatOrchestratorService;
    let server: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockAttackerId = 'attacker123';
    const mockDefenderId = 'defender123';
    const mockWinnerId = 'winner123';
    const mockLoserId = 'loser123';
    const mockCombatRoomId = 'combat-channel123-attacker123-defender123';
    const mockSubscription = { unsubscribe: jest.fn() };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatEndGateway,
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
                    },
                },
            ],
        }).compile();

        gateway = module.get<CombatEndGateway>(CombatEndGateway);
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
        it('should subscribe to events on init', () => {
            // Act
            gateway.onModuleInit();

            // Assert
            expect(eventBus.on).toHaveBeenCalledTimes(2);
            expect(eventBus.on).toHaveBeenCalledWith(CombatEventType.CombatEnded, expect.any(Function), 'combat-end-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(CombatEventType.CombatWinsUpdated, expect.any(Function), 'combat-end-gateway');
        });

        it('should clean up event listeners on destroy', () => {
            // Arrange - Setup event subscriptions
            const mockEventSub1 = { unsubscribe: jest.fn() };
            const mockEventSub2 = { unsubscribe: jest.fn() };

            jest.spyOn(eventBus, 'on').mockReturnValueOnce(mockEventSub1).mockReturnValueOnce(mockEventSub2);

            // Subscribe to events
            gateway.onModuleInit();

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(mockEventSub1.unsubscribe).toHaveBeenCalled();
            expect(mockEventSub2.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('combat-end-gateway');
        });
    });

    describe('event handlers', () => {
        describe('handleCombatEnded', () => {
            it('should emit combat completed event', () => {
                // Arrange
                const mockEvent: CombatEndedEvent = {
                    channelId: mockChannelId,
                    attackerId: mockAttackerId,
                    defenderId: mockDefenderId,
                    endReason: CombatEndReasonType.PlayerVictory,
                    winnerId: mockWinnerId,
                    loserId: mockLoserId,
                    type: CombatEventType.CombatEnded,
                };

                jest.spyOn(combatOrchestrator, 'generateCombatKey').mockReturnValue(mockCombatRoomId);

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the combat ended handler (first call to eventBus.on)
                const combatEndedHandler = onSpy.mock.calls[0][1];

                // Act
                combatEndedHandler(mockEvent);

                // Assert
                expect(combatOrchestrator.generateCombatKey).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId);
                expect(server.to).toHaveBeenCalledWith(mockCombatRoomId);
                expect(server.to(mockCombatRoomId).emit).toHaveBeenCalledWith(CombatSocketEvent.Completed, {
                    channelId: mockChannelId,
                    winnerId: mockWinnerId,
                    loserId: mockLoserId,
                    endReason: CombatEndReasonType.PlayerVictory,
                });
            });
        });

        describe('handleCombatWinsUpdated', () => {
            it('should emit combat wins updated event', () => {
                // Arrange
                const mockEvent: CombatWinsUpdatedEvent = {
                    channelId: mockChannelId,
                    playerId: mockAttackerId,
                    newValue: 5,
                    type: CombatEventType.CombatWinsUpdated,
                };

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the combat wins updated handler (second call to eventBus.on)
                const combatWinsUpdatedHandler = onSpy.mock.calls[1][1];

                // Act
                combatWinsUpdatedHandler(mockEvent);

                // Assert
                expect(server.to).toHaveBeenCalledWith(mockChannelId);
                expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(CombatSocketEvent.CombatWinsUpdated, {
                    channelId: mockChannelId,
                    playerId: mockAttackerId,
                    newValue: 5,
                });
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
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('combat-end-gateway');
        });
    });
});
