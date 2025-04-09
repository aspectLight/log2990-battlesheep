// /* eslint-disable @typescript-eslint/no-explicit-any */
// import { DestroyRef } from '@angular/core';
// import { fakeAsync, TestBed, tick } from '@angular/core/testing';
// import { AUTO_SELECTION_NOTIFICATION_TIMEOUT } from '@app/constants/inventory.constants';
// import { InventoryItem } from '@app/interfaces/game/item.interface';
// import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
// import { GameStateService } from '@app/services/game-state/game-state.service';
// import { PlayerSocketService } from '@app/services/player-socket/player-socket.service';
// import { SocketClientService } from '@app/services/socket-client/socket-client.service';
// import { GridCoordinateDto } from '@common/dtos/board-event.dto';
// import { ItemType } from '@common/enums/item.enum';
// import { Observable, of, Subscription } from 'rxjs';
// import { PlayerInventoryService } from './player-inventory.service';

// fdescribe('PlayerInventoryService', () => {
//     let service: PlayerInventoryService;
//     let playerSocketServiceMock: jasmine.SpyObj<PlayerSocketService>;
//     let gameStateServiceMock: jasmine.SpyObj<GameStateService>;
//     let socketClientServiceMock: jasmine.SpyObj<SocketClientService>;
//     let gameStateSocketServiceMock: jasmine.SpyObj<GameStateSocketService>;
//     let destroyRefMock: jasmine.SpyObj<DestroyRef>;

//     // For storing callback functions to manually trigger them
//     let turnChangeCallback: (event: any) => void;
//     let itemPickupCallback: (event: any) => void;
//     let inventoryFullCallback: (event: any) => void;

//     const mockSocketId = 'socket-123';
//     const mockPlayerId = 'player-123';
//     const mockSessionId = 'session-123';
//     const mockPosition: GridCoordinateDto = { row: 1, col: 1 };

//     beforeEach(() => {
//         // Create our spies and mocks
//         playerSocketServiceMock = jasmine.createSpyObj('PlayerSocketService', ['makeInventoryChoice', 'onItemPickup', 'onInventoryFull']);

//         gameStateServiceMock = jasmine.createSpyObj('GameStateService', [], {
//             sessionId: jasmine.createSpy().and.returnValue(mockSessionId),
//             myPlayerId: jasmine.createSpy().and.returnValue(mockPlayerId),
//         });

//         socketClientServiceMock = jasmine.createSpyObj('SocketClientService', ['getSocketId$']);

//         gameStateSocketServiceMock = jasmine.createSpyObj('GameStateSocketService', ['onCurrentPlayerChanged']);

//         destroyRefMock = jasmine.createSpyObj('DestroyRef', [], {
//             onDestroy: jasmine.createSpy(),
//         });

//         // Set up the mocks to capture callbacks
//         playerSocketServiceMock.onItemPickup.and.returnValue({
//             subscribe: (fn: any) => {
//                 itemPickupCallback = fn;
//                 return new Subscription();
//             },
//         } as unknown as Observable<any>);

//         playerSocketServiceMock.onInventoryFull.and.returnValue({
//             subscribe: (fn: any) => {
//                 inventoryFullCallback = fn;
//                 return new Subscription();
//             },
//         } as unknown as Observable<any>);

//         gameStateSocketServiceMock.onCurrentPlayerChanged.and.returnValue({
//             subscribe: (fn: any) => {
//                 turnChangeCallback = fn;
//                 return new Subscription();
//             },
//         } as unknown as Observable<any>);

//         socketClientServiceMock.getSocketId$.and.returnValue(of(mockSocketId));

//         // Simulate makeInventoryChoice behavior for all tests
//         playerSocketServiceMock.makeInventoryChoice.and.returnValue(
//             of({
//                 channelId: mockSessionId,
//                 playerId: mockPlayerId,
//                 success: true,
//                 updatedItems: [ItemType.Trap, ItemType.Bone],
//             }),
//         );

//         TestBed.configureTestingModule({
//             providers: [
//                 PlayerInventoryService,
//                 { provide: PlayerSocketService, useValue: playerSocketServiceMock },
//                 { provide: GameStateService, useValue: gameStateServiceMock },
//                 { provide: SocketClientService, useValue: socketClientServiceMock },
//                 { provide: GameStateSocketService, useValue: gameStateSocketServiceMock },
//                 { provide: DestroyRef, useValue: destroyRefMock },
//             ],
//         });

//         service = TestBed.inject(PlayerInventoryService);

//         // Mock takeUntilDestroyed to avoid pipe errors
//         (service as any).destroyRef = {
//             onDestroy: () => () => {},
//         };
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('makeInventoryChoice', () => {
//         it('should call playerSocketService.makeInventoryChoice and update items on success', () => {
//             // Arrange
//             const itemToDiscard = ItemType.Potion;
//             const position = mockPosition;
//             const updatedItems = [ItemType.Trap, ItemType.Bone];

//             playerSocketServiceMock.makeInventoryChoice.and.returnValue(
//                 of({
//                     channelId: mockSessionId,
//                     playerId: mockPlayerId,
//                     success: true,
//                     updatedItems,
//                 }),
//             );

//             spyOn(service.items, 'set');
//             spyOn(service, 'closeChoiceModal');

//             // Act
//             service.makeInventoryChoice(itemToDiscard, position);

//             // Assert
//             expect(playerSocketServiceMock.makeInventoryChoice).toHaveBeenCalledWith(mockSessionId, mockSocketId, itemToDiscard, position);
//             expect(service.items.set).toHaveBeenCalledWith(updatedItems.map((type) => ({ type })));
//             expect(service.closeChoiceModal).toHaveBeenCalled();
//         });

//         it('should not make inventory choice if socketId is null', () => {
//             // Arrange
//             const itemToDiscard = ItemType.Potion;
//             const position = mockPosition;

//             // Mock the socketId as null by accessing the private property
//             (service as any).socketId = null;

//             // Reset any previous calls
//             playerSocketServiceMock.makeInventoryChoice.calls.reset();

//             // Act
//             service.makeInventoryChoice(itemToDiscard, position);

//             // Assert
//             expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
//         });

//         it('should not make inventory choice if channelId is null', () => {
//             // Arrange
//             const itemToDiscard = ItemType.Potion;
//             const position = mockPosition;

//             // Mock the sessionId to return null
//             (gameStateServiceMock.sessionId as jasmine.Spy).and.returnValue(null);

//             // Reset any previous calls
//             playerSocketServiceMock.makeInventoryChoice.calls.reset();

//             // Act
//             service.makeInventoryChoice(itemToDiscard, position);

//             // Assert
//             expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
//         });
//     });

//     describe('rejectNewItem', () => {
//         it('should call makeInventoryChoice with the new item and close modal on success', () => {
//             // Arrange
//             const itemToReject = ItemType.Potion;
//             const position = mockPosition;

//             // Set newItem value
//             service.newItem.set(itemToReject);

//             // Reset any previous calls
//             playerSocketServiceMock.makeInventoryChoice.calls.reset();

//             spyOn(service, 'closeChoiceModal');

//             // Act
//             service.rejectNewItem(position);

//             // Assert
//             expect(playerSocketServiceMock.makeInventoryChoice).toHaveBeenCalledWith(mockSessionId, mockSocketId, itemToReject, position);
//             expect(service.closeChoiceModal).toHaveBeenCalled();
//         });

//         it('should not reject item if socketId is null', () => {
//             // Arrange
//             const position = mockPosition;
//             service.newItem.set(ItemType.Potion);

//             // Mock the socketId as null
//             (service as any).socketId = null;

//             // Reset any previous calls
//             playerSocketServiceMock.makeInventoryChoice.calls.reset();

//             // Act
//             service.rejectNewItem(position);

//             // Assert
//             expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
//         });

//         it('should not reject item if newItem is null', () => {
//             // Arrange
//             const position = mockPosition;
//             service.newItem.set(null);

//             // Reset any previous calls
//             playerSocketServiceMock.makeInventoryChoice.calls.reset();

//             // Act
//             service.rejectNewItem(position);

//             // Assert
//             expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
//         });

//         it('should not reject item if channelId is null', () => {
//             // Arrange
//             const position = mockPosition;
//             service.newItem.set(ItemType.Potion);

//             // Mock the sessionId to return null
//             (gameStateServiceMock.sessionId as jasmine.Spy).and.returnValue(null);

//             // Reset any previous calls
//             playerSocketServiceMock.makeInventoryChoice.calls.reset();

//             // Act
//             service.rejectNewItem(position);

//             // Assert
//             expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
//         });
//     });

//     describe('clear', () => {
//         it('should clear items array', () => {
//             // Arrange
//             const initialItems: InventoryItem[] = [{ type: ItemType.Potion }, { type: ItemType.Trap }];
//             service.items.set(initialItems);
//             spyOn(service.items, 'set');

//             // Act
//             service.clear();

//             // Assert
//             expect(service.items.set).toHaveBeenCalledWith([]);
//         });
//     });

//     describe('showChoiceModal', () => {
//         it('should set new item, position and make modal visible', () => {
//             // Arrange
//             const itemType = ItemType.Potion;
//             const position = mockPosition;
//             spyOn(service.newItem, 'set');
//             spyOn(service.itemPosition, 'set');
//             spyOn(service.isChoiceModalVisible, 'set');
//             spyOn(service.autoSelectionMade, 'set');

//             // Act
//             service.showChoiceModal(itemType, position);

//             // Assert
//             expect(service.newItem.set).toHaveBeenCalledWith(itemType);
//             expect(service.itemPosition.set).toHaveBeenCalledWith(position);
//             expect(service.isChoiceModalVisible.set).toHaveBeenCalledWith(true);
//             expect(service.autoSelectionMade.set).toHaveBeenCalledWith(null);
//         });
//     });

//     describe('closeChoiceModal', () => {
//         it('should reset modal state', () => {
//             // Arrange
//             spyOn(service.isChoiceModalVisible, 'set');
//             spyOn(service.newItem, 'set');
//             spyOn(service.itemPosition, 'set');
//             spyOn(service.autoSelectionMade, 'set');

//             // Act
//             service.closeChoiceModal();

//             // Assert
//             expect(service.isChoiceModalVisible.set).toHaveBeenCalledWith(false);
//             expect(service.newItem.set).toHaveBeenCalledWith(null);
//             expect(service.itemPosition.set).toHaveBeenCalledWith(null);
//             expect(service.autoSelectionMade.set).toHaveBeenCalledWith(null);
//         });
//     });

//     describe('getInventoryItemTypes', () => {
//         it('should return array of item types', () => {
//             // Arrange
//             const items: InventoryItem[] = [{ type: ItemType.Potion }, { type: ItemType.Trap }];
//             service.items.set(items);

//             // Act
//             const result = service.getInventoryItemTypes();

//             // Assert
//             expect(result).toEqual([ItemType.Potion, ItemType.Trap]);
//         });
//     });

//     describe('makeAutomaticChoice', () => {
//         it('should automatically choose item when conditions are met', () => {
//             // Arrange
//             const itemType = ItemType.Potion;
//             const position = mockPosition;

//             service.newItem.set(itemType);
//             service.itemPosition.set(position);

//             // Reset any previous calls
//             playerSocketServiceMock.makeInventoryChoice.calls.reset();

//             spyOn(service.autoSelectionMade, 'set');
//             spyOn(service.items, 'set');

//             // Act
//             (service as any).makeAutomaticChoice();

//             // Assert
//             expect(service.autoSelectionMade.set).toHaveBeenCalledWith(itemType);
//             expect(playerSocketServiceMock.makeInventoryChoice).toHaveBeenCalledWith(mockSessionId, mockSocketId, itemType, position);
//         });

//         it('should not make automatic choice if new item is null', () => {
//             // Arrange
//             service.newItem.set(null);
//             service.itemPosition.set(mockPosition);

//             // Reset any previous calls
//             playerSocketServiceMock.makeInventoryChoice.calls.reset();

//             // Act
//             (service as any).makeAutomaticChoice();

//             // Assert
//             expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
//         });

//         it('should not make automatic choice if position is null', () => {
//             // Arrange
//             service.newItem.set(ItemType.Potion);
//             service.itemPosition.set(null);

//             // Reset any previous calls
//             playerSocketServiceMock.makeInventoryChoice.calls.reset();

//             // Act
//             (service as any).makeAutomaticChoice();

//             // Assert
//             expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
//         });

//         it('should not make automatic choice if socketId is null', () => {
//             // Arrange
//             service.newItem.set(ItemType.Potion);
//             service.itemPosition.set(mockPosition);

//             // Mock the socketId as null
//             (service as any).socketId = null;

//             // Reset any previous calls
//             playerSocketServiceMock.makeInventoryChoice.calls.reset();

//             // Act
//             (service as any).makeAutomaticChoice();

//             // Assert
//             expect(playerSocketServiceMock.makeInventoryChoice).not.toHaveBeenCalled();
//         });
//     });

//     describe('handleSuccessfulAutomaticChoice', () => {
//         it('should update items and close modal after timeout', fakeAsync(() => {
//             // Arrange
//             const updatedItems = [ItemType.Trap, ItemType.Bone];
//             spyOn(service.items, 'set');
//             spyOn(service, 'closeChoiceModal');

//             // Act
//             (service as any).handleSuccessfulAutomaticChoice(updatedItems);

//             // Assert - before timeout
//             expect(service.items.set).toHaveBeenCalledWith(updatedItems.map((type) => ({ type })));
//             expect(service.closeChoiceModal).not.toHaveBeenCalled();

//             // Advance timer
//             tick(AUTO_SELECTION_NOTIFICATION_TIMEOUT);

//             // Assert - after timeout
//             expect(service.closeChoiceModal).toHaveBeenCalled();
//         }));
//     });

//     describe('addItems', () => {
//         it('should add new items to existing items array', () => {
//             // Arrange
//             const initialItems: InventoryItem[] = [{ type: ItemType.Potion }];
//             const newItemTypes = [ItemType.Trap, ItemType.Bone];
//             service.items.set(initialItems);

//             spyOn(service.items, 'update').and.callThrough();

//             // Act
//             (service as any).addItems(newItemTypes);

//             // Assert
//             expect(service.items.update).toHaveBeenCalled();
//             expect(service.items()).toEqual([{ type: ItemType.Potion }, { type: ItemType.Trap }, { type: ItemType.Bone }]);
//         });
//     });

//     describe('Socket listeners', () => {
//         // We need to directly call the event handlers

//         it('should call makeAutomaticChoice when turn changes and it is not my turn', () => {
//             // Arrange
//             service.isChoiceModalVisible.set(true);
//             spyOn(service as any, 'makeAutomaticChoice');

//             // Act - manually invoke the callback
//             turnChangeCallback({
//                 channelId: mockSessionId,
//                 playerId: 'other-player',
//             });

//             // Assert
//             expect((service as any).makeAutomaticChoice).toHaveBeenCalled();
//         });

//         it('should not call makeAutomaticChoice when it is my turn', () => {
//             // Arrange
//             service.isChoiceModalVisible.set(true);
//             spyOn(service as any, 'makeAutomaticChoice');

//             // Act - manually invoke the callback
//             turnChangeCallback({
//                 channelId: mockSessionId,
//                 playerId: mockPlayerId,
//             });

//             // Assert
//             expect((service as any).makeAutomaticChoice).not.toHaveBeenCalled();
//         });

//         it('should call addItems on item pickup for current player', () => {
//             // Arrange
//             spyOn(service as any, 'addItems');

//             // Act - manually invoke the callback
//             itemPickupCallback({
//                 channelId: mockSessionId,
//                 playerId: mockPlayerId,
//                 itemType: ItemType.Potion,
//                 position: mockPosition,
//             });

//             // Assert
//             expect((service as any).addItems).toHaveBeenCalledWith([ItemType.Potion]);
//         });

//         it('should not call addItems for other players', () => {
//             // Arrange
//             spyOn(service as any, 'addItems');

//             // Act - manually invoke the callback
//             itemPickupCallback({
//                 channelId: mockSessionId,
//                 playerId: 'other-player',
//                 itemType: ItemType.Potion,
//                 position: mockPosition,
//             });

//             // Assert
//             expect((service as any).addItems).not.toHaveBeenCalled();
//         });

//         it('should call showChoiceModal on inventory full for current player', () => {
//             // Arrange
//             spyOn(service, 'showChoiceModal');

//             // Act - manually invoke the callback
//             inventoryFullCallback({
//                 channelId: mockSessionId,
//                 playerId: mockPlayerId,
//                 currentItems: [ItemType.Potion, ItemType.Bone],
//                 newItemType: ItemType.Trap,
//                 position: mockPosition,
//             });

//             // Assert
//             expect(service.showChoiceModal).toHaveBeenCalledWith(ItemType.Trap, mockPosition);
//         });

//         it('should not call showChoiceModal for other players', () => {
//             // Arrange
//             spyOn(service, 'showChoiceModal');

//             // Act - manually invoke the callback
//             inventoryFullCallback({
//                 channelId: mockSessionId,
//                 playerId: 'other-player',
//                 currentItems: [ItemType.Potion, ItemType.Bone],
//                 newItemType: ItemType.Trap,
//                 position: mockPosition,
//             });

//             // Assert
//             expect(service.showChoiceModal).not.toHaveBeenCalled();
//         });
//     });
// });
