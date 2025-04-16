/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-shadow */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { DestroyRef } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { AUTO_SELECTION_NOTIFICATION_TIMEOUT } from '@app/constants/inventory.constants';
import { InventoryItem } from '@app/interfaces/game/item.interface';
import { CombatSocketService } from '@app/services/combat-socket/combat-socket.service';
import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { PlayerSocketService } from '@app/services/player-socket/player-socket.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { CombatEndReasonType } from '@common/dtos/combat-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { of, Subscription } from 'rxjs';
import { PlayerInventoryService } from './player-inventory.service';

describe('PlayerInventoryService', () => {
    let service: PlayerInventoryService;
    let playerSocketServiceMock: jasmine.SpyObj<PlayerSocketService>;
    let gameStateServiceMock: jasmine.SpyObj<GameStateService>;
    let socketClientServiceMock: jasmine.SpyObj<SocketClientService>;
    let gameStateSocketServiceMock: jasmine.SpyObj<GameStateSocketService>;
    let combatSocketServiceMock: jasmine.SpyObj<CombatSocketService>;
    let destroyRefMock: jasmine.SpyObj<DestroyRef>;

    // For storing callback functions to manually trigger them
    let turnChangeCallback: (event: any) => void;
    let itemPickupCallback: (event: any) => void;
    let inventoryFullCallback: (event: any) => void;
    let combatCompletedCallback: (event: any) => void;

    const mockSocketId = 'socket-123';
    const mockPlayerId = 'player-123';
    const mockSessionId = 'session-123';
    const mockPosition: GridCoordinateDto = { row: 1, col: 1 };
    const mockPositionForInventory: GridCoordinateDto = { row: 2, col: 3 };

    beforeEach(() => {
        // Create our spies and mocks
        playerSocketServiceMock = jasmine.createSpyObj('PlayerSocketService', ['makeInventoryChoice', 'onItemPickup', 'onInventoryFull']);

        gameStateServiceMock = jasmine.createSpyObj('GameStateService', [], {
            sessionId: jasmine.createSpy().and.returnValue(mockSessionId),
            myPlayerId: jasmine.createSpy().and.returnValue(mockPlayerId),
        });

        socketClientServiceMock = jasmine.createSpyObj('SocketClientService', ['getSocketId$']);

        gameStateSocketServiceMock = jasmine.createSpyObj('GameStateSocketService', ['onCurrentPlayerChanged']);

        combatSocketServiceMock = jasmine.createSpyObj('CombatSocketService', ['onCombatCompleted']);

        destroyRefMock = jasmine.createSpyObj('DestroyRef', [], {
            onDestroy: jasmine.createSpy(),
        });

        // Set up the mocks to capture callbacks with proper pipe support
        playerSocketServiceMock.onItemPickup.and.callFake(() => {
            return {
                pipe: () => ({
                    subscribe: (fn: any) => {
                        itemPickupCallback = fn;
                        return new Subscription();
                    },
                }),
            } as any;
        });

        playerSocketServiceMock.onInventoryFull.and.callFake(() => {
            return {
                pipe: () => ({
                    subscribe: (fn: any) => {
                        inventoryFullCallback = fn;
                        return new Subscription();
                    },
                }),
            } as any;
        });

        gameStateSocketServiceMock.onCurrentPlayerChanged.and.callFake(() => {
            return {
                pipe: () => ({
                    subscribe: (fn: any) => {
                        turnChangeCallback = fn;
                        return new Subscription();
                    },
                }),
            } as any;
        });

        combatSocketServiceMock.onCombatCompleted.and.callFake(() => {
            return {
                pipe: () => ({
                    subscribe: (fn: any) => {
                        combatCompletedCallback = fn;
                        return new Subscription();
                    },
                }),
            } as any;
        });

        socketClientServiceMock.getSocketId$.and.callFake(() => {
            return {
                pipe: () => of(mockSocketId),
            } as any;
        });

        // Simulate makeInventoryChoice behavior for all tests
        playerSocketServiceMock.makeInventoryChoice.and.callFake(() => {
            return {
                pipe: () =>
                    of({
                        channelId: mockSessionId,
                        playerId: mockPlayerId,
                        success: true,
                        updatedItems: [ItemType.Boat, ItemType.Random],
                    }),
            } as any;
        });

        TestBed.configureTestingModule({
            providers: [
                PlayerInventoryService,
                { provide: PlayerSocketService, useValue: playerSocketServiceMock },
                { provide: GameStateService, useValue: gameStateServiceMock },
                { provide: SocketClientService, useValue: socketClientServiceMock },
                { provide: GameStateSocketService, useValue: gameStateSocketServiceMock },
                { provide: CombatSocketService, useValue: combatSocketServiceMock },
                { provide: DestroyRef, useValue: destroyRefMock },
            ],
        });

        service = TestBed.inject(PlayerInventoryService);

        // Mock destroyRef with a valid handler that doesn't produce an empty arrow function warning
        (service as any).destroyRef = {
            onDestroy: (callback: () => void) => callback,
        };
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('makeInventoryChoice', () => {
        it('should call playerSocketService.makeInventoryChoice and update items on success', () => {
            // Arrange
            const itemToDiscard = ItemType.Potion;
            const position = mockPosition;
            const updatedItems = [ItemType.Boat, ItemType.Random];

            playerSocketServiceMock.makeInventoryChoice.and.callFake(() => {
                return {
                    pipe: () =>
                        of({
                            channelId: mockSessionId,
                            playerId: mockPlayerId,
                            success: true,
                            updatedItems,
                        }),
                } as any;
            });

            spyOn(service.items, 'set');
            spyOn(service, 'closeChoiceModal');

            // Act
            service.makeInventoryChoice(itemToDiscard, position);

            // Assert
            expect(playerSocketServiceMock.makeInventoryChoice).toHaveBeenCalledWith(mockSessionId, mockSocketId, itemToDiscard, position);
            expect(service.items.set).toHaveBeenCalledWith(updatedItems.map((type) => ({ type })));
            expect(service.closeChoiceModal).toHaveBeenCalled();
        });

        it('should not make inventory choice if socketId is null', () => {
            // Arrange
            const itemToDiscard = ItemType.Potion;
            const position = mockPosition;

            // Mock the socketId as null by accessing the private property
            (service as any).socketId = null;

            // Reset any previous calls
            playerSocketServiceMock.makeInventoryChoice.calls.reset();

            // Act
            service.makeInventoryChoice(itemToDiscard, position);

            // Assert
            expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
        });

        it('should not make inventory choice if channelId is null', () => {
            // Arrange
            const itemToDiscard = ItemType.Potion;
            const position = mockPosition;

            // Mock the sessionId to return null
            (gameStateServiceMock.sessionId as jasmine.Spy).and.returnValue(null);

            // Reset any previous calls
            playerSocketServiceMock.makeInventoryChoice.calls.reset();

            // Act
            service.makeInventoryChoice(itemToDiscard, position);

            // Assert
            expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
        });
    });

    describe('rejectNewItem', () => {
        it('should call makeInventoryChoice with the new item and close modal on success', () => {
            // Arrange
            const itemToReject = ItemType.Potion;
            const position = mockPosition;

            // Set newItem value
            service.newItem.set(itemToReject);

            // Reset any previous calls
            playerSocketServiceMock.makeInventoryChoice.calls.reset();

            spyOn(service, 'closeChoiceModal');

            // Act
            service.rejectNewItem(position);

            // Assert
            expect(playerSocketServiceMock.makeInventoryChoice).toHaveBeenCalledWith(mockSessionId, mockSocketId, itemToReject, position);
            expect(service.closeChoiceModal).toHaveBeenCalled();
        });

        it('should not reject item if socketId is null', () => {
            // Arrange
            const position = mockPosition;
            service.newItem.set(ItemType.Potion);

            // Mock the socketId as null
            (service as any).socketId = null;

            // Reset any previous calls
            playerSocketServiceMock.makeInventoryChoice.calls.reset();

            // Act
            service.rejectNewItem(position);

            // Assert
            expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
        });

        it('should not reject item if newItem is null', () => {
            // Arrange
            const position = mockPosition;
            service.newItem.set(null);

            // Reset any previous calls
            playerSocketServiceMock.makeInventoryChoice.calls.reset();

            // Act
            service.rejectNewItem(position);

            // Assert
            expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
        });

        it('should not reject item if channelId is null', () => {
            // Arrange
            const position = mockPosition;
            service.newItem.set(ItemType.Potion);

            // Mock the sessionId to return null
            (gameStateServiceMock.sessionId as jasmine.Spy).and.returnValue(null);

            // Reset any previous calls
            playerSocketServiceMock.makeInventoryChoice.calls.reset();

            // Act
            service.rejectNewItem(position);

            // Assert
            expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
        });
    });

    describe('clear', () => {
        it('should clear items array', () => {
            // Arrange
            const initialItems: InventoryItem[] = [{ type: ItemType.Potion }, { type: ItemType.Boat }];
            service.items.set(initialItems);
            spyOn(service.items, 'set');

            // Act
            service.clear();

            // Assert
            expect(service.items.set).toHaveBeenCalledWith([]);
        });
    });

    describe('showChoiceModal', () => {
        it('should set new item, position and make modal visible', () => {
            // Arrange
            const itemType = ItemType.Potion;
            const position = mockPosition;
            spyOn(service.newItem, 'set');
            spyOn(service.itemPosition, 'set');
            spyOn(service.isChoiceModalVisible, 'set');
            spyOn(service.autoSelectionMade, 'set');

            // Act
            service.showChoiceModal(itemType, position);

            // Assert
            expect(service.newItem.set).toHaveBeenCalledWith(itemType);
            expect(service.itemPosition.set).toHaveBeenCalledWith(position);
            expect(service.isChoiceModalVisible.set).toHaveBeenCalledWith(true);
            expect(service.autoSelectionMade.set).toHaveBeenCalledWith(null);
        });
    });

    describe('closeChoiceModal', () => {
        it('should set showChoiceModal to false', () => {
            // Arrange
            spyOn(service.isChoiceModalVisible, 'set');
            spyOn(service.newItem, 'set');
            spyOn(service.itemPosition, 'set');
            spyOn(service.autoSelectionMade, 'set');

            // Act
            service.closeChoiceModal();

            // Assert
            expect(service.isChoiceModalVisible.set).toHaveBeenCalledWith(false);
            expect(service.newItem.set).toHaveBeenCalledWith(null);
            expect(service.itemPosition.set).toHaveBeenCalledWith(null);
            expect(service.autoSelectionMade.set).toHaveBeenCalledWith(null);
        });
    });

    describe('getInventoryItemTypes', () => {
        it('should return array of item types', () => {
            // Arrange
            const items: InventoryItem[] = [{ type: ItemType.Potion }, { type: ItemType.Boat }];
            service.items.set(items);

            // Act
            const result = service.getInventoryItemTypes();

            // Assert
            expect(result).toEqual([ItemType.Potion, ItemType.Boat]);
        });
    });

    describe('makeAutomaticChoice', () => {
        it('should automatically choose item when conditions are met', () => {
            // Arrange
            const itemType = ItemType.Potion;
            const position = mockPosition;

            service.newItem.set(itemType);
            service.itemPosition.set(position);

            // Reset any previous calls
            playerSocketServiceMock.makeInventoryChoice.calls.reset();

            spyOn(service.autoSelectionMade, 'set');
            spyOn(service.items, 'set');

            // Act
            (service as any).makeAutomaticChoice();

            // Assert
            expect(service.autoSelectionMade.set).toHaveBeenCalledWith(itemType);
            expect(playerSocketServiceMock.makeInventoryChoice).toHaveBeenCalledWith(mockSessionId, mockSocketId, itemType, position);
        });

        it('should not make automatic choice if new item is null', () => {
            // Arrange
            service.newItem.set(null);
            service.itemPosition.set(mockPosition);

            // Reset any previous calls
            playerSocketServiceMock.makeInventoryChoice.calls.reset();

            // Act
            (service as any).makeAutomaticChoice();

            // Assert
            expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
        });

        it('should not make automatic choice if position is null', () => {
            // Arrange
            service.newItem.set(ItemType.Potion);
            service.itemPosition.set(null);

            // Reset any previous calls
            playerSocketServiceMock.makeInventoryChoice.calls.reset();

            // Act
            (service as any).makeAutomaticChoice();

            // Assert
            expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
        });

        it('should not make automatic choice if socketId is null', () => {
            // Arrange
            service.newItem.set(ItemType.Potion);
            service.itemPosition.set(mockPosition);

            // Mock the socketId as null
            (service as any).socketId = null;

            // Reset any previous calls
            playerSocketServiceMock.makeInventoryChoice.calls.reset();

            // Act
            (service as any).makeAutomaticChoice();

            // Assert
            expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
        });
    });

    describe('handleSuccessfulAutomaticChoice', () => {
        it('should update items and close modal after timeout', fakeAsync(() => {
            // Arrange
            const updatedItems = [ItemType.Boat, ItemType.Random];
            spyOn(service.items, 'set');
            spyOn(service, 'closeChoiceModal');

            // Act
            (service as any).handleSuccessfulAutomaticChoice(updatedItems);

            // Assert - before timeout
            expect(service.items.set).toHaveBeenCalledWith(updatedItems.map((type) => ({ type })));
            expect(service.closeChoiceModal).not.toHaveBeenCalled();

            // Advance timer
            tick(AUTO_SELECTION_NOTIFICATION_TIMEOUT);

            // Assert - after timeout
            expect(service.closeChoiceModal).toHaveBeenCalled();
        }));
    });

    describe('addItems', () => {
        it('should add items to the inventory', () => {
            // Arrange
            const initialItems: InventoryItem[] = [{ type: ItemType.Potion }];
            const itemTypesToAdd = [ItemType.Boat];
            service.items.set(initialItems);
            spyOn(service.items, 'update');

            // Act
            (service as any).addItems(itemTypesToAdd);

            // Assert
            expect(service.items.update).toHaveBeenCalled();
        });
    });

    describe('setupSocketListeners', () => {
        it('should correctly setup all socket subscriptions', () => {
            // Arrange
            spyOn(service as any, 'setupPlayerIdSubscription');
            spyOn(service as any, 'setupItemPickupSubscription');
            spyOn(service as any, 'setupInventoryFullSubscription');

            // Act
            (service as any).setupSocketListeners();

            // Assert
            expect((service as any).setupPlayerIdSubscription).toHaveBeenCalled();
            expect((service as any).setupItemPickupSubscription).toHaveBeenCalled();
            expect((service as any).setupInventoryFullSubscription).toHaveBeenCalled();
        });
    });

    describe('setupItemPickupSubscription', () => {
        it('should handle item pickup event correctly', () => {
            // Arrange
            spyOn(service as any, 'addItems');

            // Act
            (service as any).setupItemPickupSubscription();

            // Call the callback with valid data
            itemPickupCallback({
                channelId: mockSessionId,
                playerId: mockPlayerId,
                itemType: ItemType.Potion,
                position: mockPosition,
            });

            // Assert
            expect((service as any).addItems).toHaveBeenCalledWith([ItemType.Potion]);
        });

        it('should not call addItems when event data is invalid', () => {
            // Arrange
            spyOn(service as any, 'addItems');

            // Act
            (service as any).setupItemPickupSubscription();

            // Test with undefined data - should handle gracefully
            try {
                itemPickupCallback(undefined);
            } catch (error) {
                // This should not throw
                fail('Should handle undefined event data gracefully');
            }

            // Assert
            expect((service as any).addItems).not.toHaveBeenCalled();
        });
    });

    describe('setupInventoryFullSubscription', () => {
        it('should show choice modal when inventory is full', () => {
            // Arrange
            const mockItemType = ItemType.Boat;
            spyOn(service, 'showChoiceModal');

            // Act
            (service as any).setupInventoryFullSubscription();

            // Call the callback with valid data
            inventoryFullCallback({
                channelId: mockSessionId,
                playerId: mockPlayerId,
                currentItems: [ItemType.Potion, ItemType.Random],
                newItemType: mockItemType,
                position: mockPositionForInventory,
            });

            // Assert
            expect(service.showChoiceModal).toHaveBeenCalledWith(mockItemType, mockPositionForInventory);
        });
    });

    describe('setupTurnChangeListener', () => {
        it('should auto-select item on turn change if modal is visible and it is not player turn', fakeAsync(() => {
            // Arrange
            service.isChoiceModalVisible.set(true);
            service.newItem.set(ItemType.Potion);
            service.itemPosition.set(mockPosition);
            spyOn(service as any, 'makeAutomaticChoice');

            // Act
            (service as any).setupTurnChangeListener();

            // Trigger the turn change callback - different player's turn
            turnChangeCallback({
                channelId: mockSessionId,
                playerId: 'other-player-id', // Not the current player
            });

            // Assert
            expect((service as any).makeAutomaticChoice).toHaveBeenCalled();
        }));

        it('should not auto-select item if it is player turn', () => {
            // Arrange
            service.isChoiceModalVisible.set(true);
            spyOn(service as any, 'makeAutomaticChoice');

            // Act
            (service as any).setupTurnChangeListener();

            // Trigger turn change with current player's id
            turnChangeCallback({
                channelId: mockSessionId,
                playerId: mockPlayerId, // This is the current player
            });

            // Assert
            expect((service as any).makeAutomaticChoice).not.toHaveBeenCalled();
        });
    });

    describe('setupSocketConnection', () => {
        it('should set up socket id from service', () => {
            // Arrange
            (service as any).socketId = null;

            // Act
            (service as any).setupSocketConnection();

            // Assert
            expect((service as any).socketId).toEqual(mockSocketId);
        });
    });

    describe('setupCombatCompletedListener', () => {
        it('should clear inventory when player loses combat (loses normally)', () => {
            // Arrange
            const mockInventory: InventoryItem[] = [{ type: ItemType.Potion }, { type: ItemType.Boat }];
            service.items.set(mockInventory);
            spyOn(service, 'clear');

            // Act
            (service as any).setupCombatCompletedListener();

            // Trigger the combat completed event where the player lost
            combatCompletedCallback({
                channelId: mockSessionId,
                attackerId: 'other-player-id',
                defenderId: mockPlayerId, // Player was defender
                endReason: CombatEndReasonType.PlayerVictory,
                winnerId: 'other-player-id',
                loserId: mockPlayerId,
            });

            // Assert
            expect(service.clear).toHaveBeenCalled();
        });

        it('should not clear inventory when player wins combat', () => {
            // Arrange
            const mockInventory: InventoryItem[] = [{ type: ItemType.Potion }, { type: ItemType.Boat }];
            service.items.set(mockInventory);
            spyOn(service, 'clear');

            // Act
            (service as any).setupCombatCompletedListener();

            // Trigger the combat completed event where the player won
            combatCompletedCallback({
                channelId: mockSessionId,
                attackerId: mockPlayerId, // Player was attacker
                defenderId: 'other-player-id',
                endReason: CombatEndReasonType.PlayerVictory,
                winnerId: mockPlayerId,
                loserId: 'other-player-id',
            });

            // Assert
            expect(service.clear).not.toHaveBeenCalled();
        });

        it('should handle undefined event data gracefully', () => {
            // Arrange
            spyOn(service, 'clear');

            // Act
            (service as any).setupCombatCompletedListener();

            // Test with undefined data - should handle gracefully
            try {
                combatCompletedCallback(undefined);
            } catch (error) {
                // This should not throw
                fail('Should handle undefined event data gracefully');
            }

            // Assert
            expect(service.clear).not.toHaveBeenCalled();
        });
    });
});
