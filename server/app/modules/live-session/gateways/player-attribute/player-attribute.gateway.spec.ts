/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';

import { CurrentPlayerChangedEvent, PlayerAttributesUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { GameTurnEventType, PlayerEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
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
                {
                    provide: LiveSessionOrchestrator,
                    useValue: {
                        getSession: jest.fn(),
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

        it('should reset speed for all players when current player changes', () => {
            // Arrange
            const mockEvent: CurrentPlayerChangedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                type: GameTurnEventType.CurrentPlayerChanged,
            };

            // Mock current player with no attribute differences
            const mockCurrentPlayer = {
                id: mockPlayerId,
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                    [Attribute.Speed]: 5,
                },
                maxAttributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                    [Attribute.Speed]: 5,
                },
                hasAbandoned: false,
            };

            // Player 2 with speed difference
            const mockPlayer2 = {
                id: 'player2',
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                    [Attribute.Speed]: 3, // Speed is lower than max
                },
                maxAttributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                    [Attribute.Speed]: 5,
                },
                hasAbandoned: false,
            };

            // Player 3 who has abandoned
            const mockPlayer3 = {
                id: 'player3',
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                    [Attribute.Speed]: 3,
                },
                maxAttributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                    [Attribute.Speed]: 5,
                },
                hasAbandoned: true, // This player has abandoned
            };

            // Mock session with multiple players
            const mockSession = {
                participants: [mockCurrentPlayer, mockPlayer2, mockPlayer3],
            };

            // Mock the LiveSessionOrchestrator getSession
            const sessionOrchestratorSpy = jest.spyOn(gateway['sessionOrchestrator'], 'getSession')
                .mockReturnValue(mockSession as any);

            // Mock the PlayerManager getPlayer to return different players
            jest.spyOn(playerManager, 'getPlayer')
                .mockImplementation((channelId, playerId) => {
                    if (playerId === mockPlayerId) return mockCurrentPlayer as any;
                    if (playerId === 'player2') return mockPlayer2 as any;
                    if (playerId === 'player3') return mockPlayer3 as any;
                    return null;
                });

            // Mock updateAttributes to return true for successful updates
            jest.spyOn(playerManager, 'updateAttributes').mockReturnValue(true);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const currentPlayerChangedHandler = onSpy.mock.calls[1][1]; // Second call is for CurrentPlayerChanged

            // Act
            currentPlayerChangedHandler(mockEvent);

            // Assert
            // Should get the session
            expect(sessionOrchestratorSpy).toHaveBeenCalledWith(mockChannelId);
            
            // Should update player2's speed
            expect(playerManager.updateAttributes).toHaveBeenCalledWith(mockChannelId, 'player2', {
                [Attribute.Speed]: 2, // Difference between max (5) and current (3)
            });
            
            // Should broadcast the update for player2
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(PlayerSocketEvent.AttributeUpdated, {
                channelId: mockChannelId,
                playerId: 'player2',
                attributeType: Attribute.Speed,
                newValue: 5,
            });
            
            // Should NOT update player3 (abandoned player)
            expect(playerManager.updateAttributes).not.toHaveBeenCalledWith(mockChannelId, 'player3', expect.anything());
        });

        it('should handle when session is not found during reset all players speed', () => {
            // Arrange
            const mockEvent: CurrentPlayerChangedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                type: GameTurnEventType.CurrentPlayerChanged,
            };

            // Mock player with no attribute differences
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

            // Mock session not found
            jest.spyOn(gateway['sessionOrchestrator'], 'getSession').mockReturnValue(null);
            
            // First call to getPlayer (for resetCurrentPlayerAttributes)
            jest.spyOn(playerManager, 'getPlayer').mockReturnValueOnce(mockPlayer as any);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const currentPlayerChangedHandler = onSpy.mock.calls[1][1]; // Second call is for CurrentPlayerChanged

            // Act
            currentPlayerChangedHandler(mockEvent);

            // Assert
            expect(gateway['sessionOrchestrator'].getSession).toHaveBeenCalledWith(mockChannelId);
            // Should not attempt to update attributes
            expect(playerManager.updateAttributes).not.toHaveBeenCalled();
        });

        it('should handle when player update fails during reset all players speed', () => {
            // Arrange
            const mockEvent: CurrentPlayerChangedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                type: GameTurnEventType.CurrentPlayerChanged,
            };

            // Player with speed difference
            const mockPlayer = {
                id: 'player2',
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                    [Attribute.Speed]: 3, // Speed is lower than max
                },
                maxAttributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                    [Attribute.Speed]: 5,
                },
                hasAbandoned: false,
            };

            // Mock session with players
            const mockSession = {
                participants: [mockPlayer],
            };

            // Mock the services
            jest.spyOn(gateway['sessionOrchestrator'], 'getSession')
                .mockReturnValue(mockSession as any);
            
            jest.spyOn(playerManager, 'getPlayer')
                .mockReturnValue(mockPlayer as any);
            
            // Mock updateAttributes to return false (update failed)
            jest.spyOn(playerManager, 'updateAttributes').mockReturnValue(false);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const currentPlayerChangedHandler = onSpy.mock.calls[1][1]; // Second call is for CurrentPlayerChanged

            // Act
            currentPlayerChangedHandler(mockEvent);

            // Assert
            // Should try to update player's speed
            expect(playerManager.updateAttributes).toHaveBeenCalledWith(mockChannelId, 'player2', {
                [Attribute.Speed]: 2,
            });
            
            // Should not broadcast because update failed
            expect(server.to).not.toHaveBeenCalledWith(mockChannelId);
        });

        it('should not update speed for players where current speed equals max speed', () => {
            // Arrange
            const mockEvent: CurrentPlayerChangedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                type: GameTurnEventType.CurrentPlayerChanged,
            };

            // Player with no speed difference
            const mockPlayer = {
                id: 'player2',
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                    [Attribute.Speed]: 5, // Speed equals max
                },
                maxAttributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 10,
                    [Attribute.Speed]: 5,
                },
                hasAbandoned: false,
            };

            // Mock session with players
            const mockSession = {
                participants: [mockPlayer],
            };

            // Mock the services
            jest.spyOn(gateway['sessionOrchestrator'], 'getSession')
                .mockReturnValue(mockSession as any);
            
            jest.spyOn(playerManager, 'getPlayer')
                .mockReturnValue(mockPlayer as any);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const currentPlayerChangedHandler = onSpy.mock.calls[1][1]; // Second call is for CurrentPlayerChanged

            // Act
            currentPlayerChangedHandler(mockEvent);

            // Assert
            // Should not try to update player's speed
            expect(playerManager.updateAttributes).not.toHaveBeenCalled();
        });

        it('should handle when player is not found during reset all players speed', () => {
            // Arrange
            const mockEvent: CurrentPlayerChangedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                type: GameTurnEventType.CurrentPlayerChanged,
            };

            // Mock session with player
            const mockSession = {
                participants: [{ id: 'player2', hasAbandoned: false }],
            };

            // Mock the services
            jest.spyOn(gateway['sessionOrchestrator'], 'getSession')
                .mockReturnValue(mockSession as any);
            
            // Player is not found
            jest.spyOn(playerManager, 'getPlayer')
                .mockReturnValue(null);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const currentPlayerChangedHandler = onSpy.mock.calls[1][1]; // Second call is for CurrentPlayerChanged

            // Act
            currentPlayerChangedHandler(mockEvent);

            // Assert
            // Should not try to update player's attributes
            expect(playerManager.updateAttributes).not.toHaveBeenCalled();
        });
    });
});
