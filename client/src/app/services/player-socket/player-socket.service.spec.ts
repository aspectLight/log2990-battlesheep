/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { Observable, Subject } from 'rxjs';

import { Position } from '@app/interfaces/core/coordinate.interface';

import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import {
    MovementCompletionDto,
    PlayerAbandonmentEventDto,
    PlayerAbandonmentRequestDto,
    PlayerAbandonmentResponseDto,
    PlayerActionsPerRoundUpdatedEventDto,
    PlayerAttributeUpdatedEventDto,
    PlayerEndTurnRequestDto,
    PlayerEndTurnResponseDto,
    PlayerInventoryChoiceRequestDto,
    PlayerInventoryChoiceResponseDto,
    PlayerInventoryFullEventDto,
    PlayerItemPickupEventDto,
    PlayerMovementRequestDto,
    PlayerMovementResponseDto,
    PlayerPositionEventDto,
    PlayerSocketEvent,
    PositionUpdateType,
} from '@common/dtos/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';

import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { PlayerSocketService } from './player-socket.service';

describe('PlayerSocketService', () => {
    let service: PlayerSocketService;
    let mockSocketClientService: jasmine.SpyObj<SocketClientService>;

    beforeEach(() => {
        mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['on', 'sendObservable']);

        TestBed.configureTestingModule({
            providers: [PlayerSocketService, { provide: SocketClientService, useValue: mockSocketClientService }],
        });

        service = TestBed.inject(PlayerSocketService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('abandonGame', () => {
        it('should send abandonment request and return response observable', () => {
            // Arrange
            const channelId = 'test-channel';
            const playerId = 'test-player';
            const expectedRequest: PlayerAbandonmentRequestDto = {
                channelId,
                playerId,
            };
            const mockResponse: PlayerAbandonmentResponseDto = {
                channelId,
                success: true,
                playerId,
            };
            const mockResponseObservable = new Observable<PlayerAbandonmentResponseDto>((observer) => {
                observer.next(mockResponse);
                observer.complete();
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            // Act
            const result = service.abandonGame(channelId, playerId);

            // Assert
            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(PlayerSocketEvent.Abandon, expectedRequest, jasmine.any(Subject));

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('endTurn', () => {
        it('should send end turn request and return response observable', () => {
            // Arrange
            const channelId = 'test-channel';
            const playerId = 'test-player';
            const expectedRequest: PlayerEndTurnRequestDto = {
                channelId,
                playerId,
            };
            const mockResponse: PlayerEndTurnResponseDto = {
                success: true,
            };
            const mockResponseObservable = new Observable<PlayerEndTurnResponseDto>((observer) => {
                observer.next(mockResponse);
                observer.complete();
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            // Act
            const result = service.endTurn(channelId, playerId);

            // Assert
            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(PlayerSocketEvent.EndTurn, expectedRequest, jasmine.any(Subject));

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('moveToPosition', () => {
        it('should send movement request and return response observable', () => {
            // Arrange
            const channelId = 'test-channel';
            const destination: Position = { row: 5, col: 10 };
            const expectedRequest: PlayerMovementRequestDto = {
                channelId,
                destination,
            };
            const mockResponse: PlayerMovementResponseDto = {
                success: true,
            };
            const mockResponseObservable = new Observable<PlayerMovementResponseDto>((observer) => {
                observer.next(mockResponse);
                observer.complete();
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            // Act
            const result = service.moveToPosition(channelId, destination);

            // Assert
            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(
                PlayerSocketEvent.MoveToPosition,
                expectedRequest,
                jasmine.any(Subject),
            );

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('makeInventoryChoice', () => {
        it('should send inventory choice request and return response observable', () => {
            // Arrange
            const channelId = 'test-channel';
            const playerId = 'test-player';
            const itemToDiscard = ItemType.Potion;
            const position: GridCoordinateDto = { row: 5, col: 10 };
            const expectedRequest: PlayerInventoryChoiceRequestDto = {
                channelId,
                playerId,
                itemToDiscard,
                position,
            };
            const mockResponse: PlayerInventoryChoiceResponseDto = {
                channelId,
                playerId,
                updatedItems: [ItemType.Potion, ItemType.Trap],
                success: true,
            };
            const mockResponseObservable = new Observable<PlayerInventoryChoiceResponseDto>((observer) => {
                observer.next(mockResponse);
                observer.complete();
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            // Act
            const result = service.makeInventoryChoice(channelId, playerId, itemToDiscard, position);

            // Assert
            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(
                PlayerSocketEvent.InventoryChoice,
                expectedRequest,
                jasmine.any(Subject),
            );

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('onPlayerAbandonmentUpdated', () => {
        it('should return an Observable that emits when player abandonment events occur', () => {
            // Arrange
            const mockEventData: PlayerAbandonmentEventDto = {
                playerId: 'player-123',
                channelId: 'channel-123',
                hasAbandoned: true,
            };

            mockSocketClientService.on.and.callFake((event: string, handler: (data: any) => void) => {
                if (event === PlayerSocketEvent.AbandonmentUpdated) {
                    handler(mockEventData);
                }
            });

            // Act & Assert
            service.onPlayerAbandonmentUpdated().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.AbandonmentUpdated, jasmine.any(Function));
            });
        });
    });

    describe('onPlayerPositionUpdated', () => {
        it('should return an Observable that emits when player position events occur', () => {
            // Arrange
            const mockPosition: GridCoordinateDto = { row: 3, col: 4 };
            const mockEventData: PlayerPositionEventDto = {
                channelId: 'channel-123',
                playerId: 'player-123',
                positionUpdate: mockPosition,
                updateType: PositionUpdateType.Movement,
            };

            mockSocketClientService.on.and.callFake((event: string, handler: (data: any) => void) => {
                if (event === PlayerSocketEvent.PositionUpdated) {
                    handler(mockEventData);
                }
            });

            // Act & Assert
            service.onPlayerPositionUpdated().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.PositionUpdated, jasmine.any(Function));
            });
        });
    });

    describe('onMovementComplete', () => {
        it('should return an Observable that emits when movement complete events occur', () => {
            // Arrange
            const mockPosition: GridCoordinateDto = { row: 3, col: 4 };
            const mockEventData: MovementCompletionDto = {
                channelId: 'channel-123',
                playerId: 'player-123',
                finalPosition: mockPosition,
            };

            mockSocketClientService.on.and.callFake((event: string, handler: (data: any) => void) => {
                if (event === PlayerSocketEvent.MovementComplete) {
                    handler(mockEventData);
                }
            });

            // Act & Assert
            service.onMovementComplete().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.MovementComplete, jasmine.any(Function));
            });
        });
    });

    describe('onPlayerAttributeUpdated', () => {
        it('should return an Observable that emits when player attribute events occur', () => {
            // Arrange
            const mockEventData: PlayerAttributeUpdatedEventDto = {
                channelId: 'channel-123',
                playerId: 'player-123',
                attributeType: Attribute.Health,
                newValue: 10,
            };

            mockSocketClientService.on.and.callFake((event: string, handler: (data: any) => void) => {
                if (event === PlayerSocketEvent.AttributeUpdated) {
                    handler(mockEventData);
                }
            });

            // Act & Assert
            service.onPlayerAttributeUpdated().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.AttributeUpdated, jasmine.any(Function));
            });
        });
    });

    describe('onActionsPerRoundChanged', () => {
        it('should return an Observable that emits when actions per round events occur', () => {
            // Arrange
            const mockEventData: PlayerActionsPerRoundUpdatedEventDto = {
                channelId: 'channel-123',
                playerId: 'player-123',
                newValue: 3,
            };

            mockSocketClientService.on.and.callFake((event: string, handler: (data: any) => void) => {
                if (event === PlayerSocketEvent.ActionsPerRoundChanged) {
                    handler(mockEventData);
                }
            });

            // Act & Assert
            service.onActionsPerRoundChanged().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.ActionsPerRoundChanged, jasmine.any(Function));
            });
        });
    });

    describe('onItemPickup', () => {
        it('should return an Observable that emits when item pickup events occur', () => {
            // Arrange
            const mockPosition: GridCoordinateDto = { row: 3, col: 4 };
            const mockEventData: PlayerItemPickupEventDto = {
                channelId: 'channel-123',
                playerId: 'player-123',
                itemType: ItemType.Potion,
                position: mockPosition,
            };

            mockSocketClientService.on.and.callFake((event: string, handler: (data: any) => void) => {
                if (event === PlayerSocketEvent.ItemPickup) {
                    handler(mockEventData);
                }
            });

            // Act & Assert
            service.onItemPickup().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.ItemPickup, jasmine.any(Function));
            });
        });
    });

    describe('onInventoryFull', () => {
        it('should return an Observable that emits when inventory full events occur', () => {
            // Arrange
            const mockPosition: GridCoordinateDto = { row: 3, col: 4 };
            const mockEventData: PlayerInventoryFullEventDto = {
                channelId: 'channel-123',
                playerId: 'player-123',
                currentItems: [ItemType.Potion, ItemType.Trap],
                newItemType: ItemType.Bone,
                position: mockPosition,
            };

            mockSocketClientService.on.and.callFake((event: string, handler: (data: any) => void) => {
                if (event === PlayerSocketEvent.InventoryFull) {
                    handler(mockEventData);
                }
            });

            // Act & Assert
            service.onInventoryFull().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.InventoryFull, jasmine.any(Function));
            });
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy$ subject', () => {
            // Arrange
            spyOn((service as any).destroy$, 'next');
            spyOn((service as any).destroy$, 'complete');

            // Act
            service.ngOnDestroy();

            // Assert
            expect((service as any).destroy$.next).toHaveBeenCalled();
            expect((service as any).destroy$.complete).toHaveBeenCalled();
        });
    });
});
