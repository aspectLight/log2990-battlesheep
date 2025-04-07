/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';

import { CurrentPlayerChangedEvent, PlayerAttributesUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { GameTurnEventType, PlayerEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { PlayerAttributeGateway } from './player-attribute.gateway';

describe('PlayerAttributeGateway', () => {
    let gateway: PlayerAttributeGateway;
    let eventBus: EventBusService;
    let playerManager: PlayerManager;
    let server: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockPlayerId = 'player123';
    const mockSubscription = { unsubscribe: jest.fn() };

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerAttributeGateway,
                {
                    provide: EventBusService,
                    useValue: {
                        on: jest.fn().mockReturnValue(mockSubscription),
                        emit: jest.fn(),
                        unsubscribeAll: jest.fn(),
                    },
                },
                {
                    provide: PlayerManager,
                    useValue: {
                        getPlayer: jest.fn(),
                        updateAttributes: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<PlayerAttributeGateway>(PlayerAttributeGateway);
        eventBus = module.get<EventBusService>(EventBusService);
        playerManager = module.get<PlayerManager>(PlayerManager);

        // Mock socket.io server
        server = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
        } as unknown as Server;

        // Set the private server property
        Object.defineProperty(gateway, 'server', { value: server });
    });

    describe('initialization and cleanup', () => {
        it('should subscribe to events on init', () => {
            // Act
            gateway.onModuleInit();

            // Assert
            expect(eventBus.on).toHaveBeenCalledWith(PlayerEventType.AttributeUpdated, expect.any(Function), 'player-attribute-gateway');

            expect(eventBus.on).toHaveBeenCalledWith(GameTurnEventType.CurrentPlayerChanged, expect.any(Function), 'player-attribute-gateway');
        });

        it('should clean up event listeners on destroy', () => {
            // Arrange
            const mockEventSub1 = { unsubscribe: jest.fn() };
            const mockEventSub2 = { unsubscribe: jest.fn() };

            // Set the private eventSubscriptions property
            Object.defineProperty(gateway, 'eventSubscriptions', { value: new Set([mockEventSub1, mockEventSub2]) });

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(mockEventSub1.unsubscribe).toHaveBeenCalled();
            expect(mockEventSub2.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('player-attribute-gateway');
        });
    });

    describe('event handlers', () => {
        it('should handle AttributeUpdated events and broadcast updates', () => {
            // Arrange
            const mockEvent: PlayerAttributesUpdatedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                attributeType: Attribute.Health,
                newValue: 10,
                type: PlayerEventType.AttributeUpdated,
            };

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const attributeUpdatedHandler = onSpy.mock.calls[0][1]; // First call is for AttributeUpdated

            // Act
            attributeUpdatedHandler(mockEvent);

            // Assert
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(PlayerSocketEvent.AttributeUpdated, {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                attributeType: Attribute.Health,
                newValue: 10,
            });
        });

        it('should handle CurrentPlayerChanged events and update attributes for players with differences', () => {
            // Arrange
            const mockEvent: CurrentPlayerChangedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                type: GameTurnEventType.CurrentPlayerChanged,
            };

            const mockPlayer = {
                attributes: {
                    [Attribute.Health]: 8,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                },
                maxAttributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5, // No difference
                    [Attribute.Defense]: 10, // No difference
                },
            };

            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(mockPlayer as any);
            jest.spyOn(playerManager, 'updateAttributes').mockReturnValue(true);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const currentPlayerChangedHandler = onSpy.mock.calls[1][1]; // Second call is for CurrentPlayerChanged

            // Act
            currentPlayerChangedHandler(mockEvent);

            // Assert
            expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(playerManager.updateAttributes).toHaveBeenCalledWith(mockChannelId, mockPlayerId, {
                [Attribute.Health]: 2, // Difference between max (10) and current (8)
            });

            // Should broadcast for the updated attribute
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(PlayerSocketEvent.AttributeUpdated, {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                attributeType: Attribute.Health,
                newValue: 10,
            });
        });

        it('should not update attributes when there are no differences between current and max', () => {
            // Arrange
            const mockEvent: CurrentPlayerChangedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                type: GameTurnEventType.CurrentPlayerChanged,
            };

            const mockPlayer = {
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                },
                maxAttributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                },
            };

            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(mockPlayer as any);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const currentPlayerChangedHandler = onSpy.mock.calls[1][1]; // Second call is for CurrentPlayerChanged

            // Act
            currentPlayerChangedHandler(mockEvent);

            // Assert
            expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(playerManager.updateAttributes).not.toHaveBeenCalled();
            expect(server.to).not.toHaveBeenCalled();
        });

        it('should not update attributes if player not found', () => {
            // Arrange
            const mockEvent: CurrentPlayerChangedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                type: GameTurnEventType.CurrentPlayerChanged,
            };

            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(null);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const currentPlayerChangedHandler = onSpy.mock.calls[1][1]; // Second call is for CurrentPlayerChanged

            // Act
            currentPlayerChangedHandler(mockEvent);

            // Assert
            expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(playerManager.updateAttributes).not.toHaveBeenCalled();
            expect(server.to).not.toHaveBeenCalled();
        });

        it('should not broadcast if updateAttributes returns false', () => {
            // Arrange
            const mockEvent: CurrentPlayerChangedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                type: GameTurnEventType.CurrentPlayerChanged,
            };

            const mockPlayer = {
                attributes: {
                    [Attribute.Health]: 8,
                    [Attribute.Attack]: 5,
                },
                maxAttributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                },
            };

            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(mockPlayer as any);
            jest.spyOn(playerManager, 'updateAttributes').mockReturnValue(false);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const currentPlayerChangedHandler = onSpy.mock.calls[1][1]; // Second call is for CurrentPlayerChanged

            // Act
            currentPlayerChangedHandler(mockEvent);

            // Assert
            expect(playerManager.updateAttributes).toHaveBeenCalled();
            expect(server.to).not.toHaveBeenCalled();
        });

        it('should not broadcast if player not found after update', () => {
            // Arrange
            const mockEvent: CurrentPlayerChangedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                type: GameTurnEventType.CurrentPlayerChanged,
            };

            const mockPlayer = {
                attributes: {
                    [Attribute.Health]: 8,
                    [Attribute.Attack]: 5,
                },
                maxAttributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                },
            };

            jest.spyOn(playerManager, 'getPlayer')
                .mockReturnValueOnce(mockPlayer as any) // First call, for calculateAttributeUpdates
                .mockReturnValueOnce(null); // Second call, for broadcastUpdates

            jest.spyOn(playerManager, 'updateAttributes').mockReturnValue(true);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const currentPlayerChangedHandler = onSpy.mock.calls[1][1]; // Second call is for CurrentPlayerChanged

            // Act
            currentPlayerChangedHandler(mockEvent);

            // Assert
            expect(playerManager.updateAttributes).toHaveBeenCalled();
            expect(server.to).not.toHaveBeenCalled();
        });
    });
});
