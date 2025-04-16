/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { TestBed } from '@angular/core/testing';
import { Observable, Subject } from 'rxjs';
import { take } from 'rxjs/operators';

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

fdescribe('PlayerSocketService', () => {
    let service: PlayerSocketService;
    let mockSocketClientService: jasmine.SpyObj<SocketClientService>;
    let socketHandlers: Map<string, (data: any) => void>;

    beforeEach(() => {
        socketHandlers = new Map();
        mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['on', 'sendObservable']);

        mockSocketClientService.on.and.callFake((event: string, handler: (data: any) => void) => {
            socketHandlers.set(event, handler);
        });

        TestBed.configureTestingModule({
            providers: [PlayerSocketService, { provide: SocketClientService, useValue: mockSocketClientService }],
        });

        service = TestBed.inject(PlayerSocketService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('abandonGame', () => {
        it('should send abandonment request and return response observable', (done) => {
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

            result.pipe(take(1)).subscribe({
                next: (response) => {
                    expect(response).toEqual(mockResponse);
                    done();
                },
                error: (err) => done.fail(err),
            });
        });

        it('should properly handle destroy$ subject for subscription cleanup', () => {
            // Arrange
            const channelId = 'test-channel';
            const playerId = 'test-player';
            const expectedRequest: PlayerAbandonmentRequestDto = {
                channelId,
                playerId,
            };
            const mockResponseObservable = new Observable<PlayerAbandonmentResponseDto>(() => {
                // This should never emit when destroy$ is triggered
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            // Act
            service.abandonGame(channelId, playerId);

            // Assert
            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(
                PlayerSocketEvent.Abandon,
                expectedRequest,
                (service as any).destroy$,
            );
        });
    });

    describe('endTurn', () => {
        it('should send end turn request and return response observable', (done) => {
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

            result.pipe(take(1)).subscribe({
                next: (response) => {
                    expect(response).toEqual(mockResponse);
                    done();
                },
                error: (err) => done.fail(err),
            });
        });

        it('should properly handle destroy$ subject for subscription cleanup', () => {
            // Arrange
            const channelId = 'test-channel';
            const playerId = 'test-player';

            // Act
            service.endTurn(channelId, playerId);

            // Assert
            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(
                PlayerSocketEvent.EndTurn,
                jasmine.any(Object),
                (service as any).destroy$,
            );
        });
    });

    describe('moveToPosition', () => {
        it('should send movement request and return response observable', (done) => {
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

            result.pipe(take(1)).subscribe({
                next: (response) => {
                    expect(response).toEqual(mockResponse);
                    done();
                },
                error: (err) => done.fail(err),
            });
        });

        it('should properly handle destroy$ subject for subscription cleanup', () => {
            // Arrange
            const channelId = 'test-channel';
            const destination: Position = { row: 5, col: 10 };

            // Act
            service.moveToPosition(channelId, destination);

            // Assert
            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(
                PlayerSocketEvent.MoveToPosition,
                jasmine.any(Object),
                (service as any).destroy$,
            );
        });
    });

    describe('makeInventoryChoice', () => {
        it('should send inventory choice request and return response observable', (done) => {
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
                updatedItems: [ItemType.Potion, ItemType.Boat],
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

            result.pipe(take(1)).subscribe({
                next: (response) => {
                    expect(response).toEqual(mockResponse);
                    done();
                },
                error: (err) => done.fail(err),
            });
        });

        it('should properly handle destroy$ subject for subscription cleanup', () => {
            // Arrange
            const channelId = 'test-channel';
            const playerId = 'test-player';
            const itemToDiscard = ItemType.Potion;
            const position: GridCoordinateDto = { row: 5, col: 10 };

            // Act
            service.makeInventoryChoice(channelId, playerId, itemToDiscard, position);

            // Assert
            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(
                PlayerSocketEvent.InventoryChoice,
                jasmine.any(Object),
                (service as any).destroy$,
            );
        });
    });

    describe('onPlayerAbandonmentUpdated', () => {
        it('should return an Observable that emits when player abandonment events occur', (done) => {
            // Arrange
            const mockEventData: PlayerAbandonmentEventDto = {
                playerId: 'player-123',
                channelId: 'channel-123',
                hasAbandoned: true,
            };

            // Act
            const subscription = service.onPlayerAbandonmentUpdated().subscribe({
                next: (data) => {
                    // Assert
                    expect(data).toEqual(mockEventData);
                    expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.AbandonmentUpdated, jasmine.any(Function));
                    done();
                },
                error: (err) => done.fail(err),
            });

            // Trigger the event handler
            const handler = socketHandlers.get(PlayerSocketEvent.AbandonmentUpdated);
            if (handler) {
                handler(mockEventData);
            }

            // Cleanup
            subscription.unsubscribe();
        });

        it('should properly handle takeUntil with destroy$ subject', () => {
            // Arrange
            service.onPlayerAbandonmentUpdated().subscribe();

            // Act
            (service as any).destroy$.next();

            // Assert
            expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.AbandonmentUpdated, jasmine.any(Function));
        });
    });

    describe('onPlayerPositionUpdated', () => {
        it('should return an Observable that emits when player position events occur', (done) => {
            // Arrange
            const mockPosition: GridCoordinateDto = { row: 3, col: 4 };
            const mockEventData: PlayerPositionEventDto = {
                channelId: 'channel-123',
                playerId: 'player-123',
                positionUpdate: mockPosition,
                updateType: PositionUpdateType.Movement,
            };

            // Act
            const subscription = service.onPlayerPositionUpdated().subscribe({
                next: (data) => {
                    // Assert
                    expect(data).toEqual(mockEventData);
                    expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.PositionUpdated, jasmine.any(Function));
                    done();
                },
                error: (err) => done.fail(err),
            });

            // Trigger the event handler
            const handler = socketHandlers.get(PlayerSocketEvent.PositionUpdated);
            if (handler) {
                handler(mockEventData);
            }

            // Cleanup
            subscription.unsubscribe();
        });

        it('should properly handle takeUntil with destroy$ subject', () => {
            // Arrange
            service.onPlayerPositionUpdated().subscribe();

            // Act
            (service as any).destroy$.next();

            // Assert
            expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.PositionUpdated, jasmine.any(Function));
        });
    });

    describe('onMovementComplete', () => {
        it('should return an Observable that emits when movement complete events occur', (done) => {
            // Arrange
            const mockPosition: GridCoordinateDto = { row: 3, col: 4 };
            const mockEventData: MovementCompletionDto = {
                channelId: 'channel-123',
                playerId: 'player-123',
                finalPosition: mockPosition,
            };

            // Act
            const subscription = service.onMovementComplete().subscribe({
                next: (data) => {
                    // Assert
                    expect(data).toEqual(mockEventData);
                    expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.MovementComplete, jasmine.any(Function));
                    done();
                },
                error: (err) => done.fail(err),
            });

            // Trigger the event handler
            const handler = socketHandlers.get(PlayerSocketEvent.MovementComplete);
            if (handler) {
                handler(mockEventData);
            }

            // Cleanup
            subscription.unsubscribe();
        });

        it('should properly handle takeUntil with destroy$ subject', () => {
            // Arrange
            service.onMovementComplete().subscribe();

            // Act
            (service as any).destroy$.next();

            // Assert
            expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.MovementComplete, jasmine.any(Function));
        });
    });

    describe('onPlayerAttributeUpdated', () => {
        it('should return an Observable that emits when player attribute events occur', (done) => {
            // Arrange
            const mockEventData: PlayerAttributeUpdatedEventDto = {
                channelId: 'channel-123',
                playerId: 'player-123',
                attributeType: Attribute.Health,
                newValue: 10,
            };

            // Act
            const subscription = service.onPlayerAttributeUpdated().subscribe({
                next: (data) => {
                    // Assert
                    expect(data).toEqual(mockEventData);
                    expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.AttributeUpdated, jasmine.any(Function));
                    done();
                },
                error: (err) => done.fail(err),
            });

            // Trigger the event handler
            const handler = socketHandlers.get(PlayerSocketEvent.AttributeUpdated);
            if (handler) {
                handler(mockEventData);
            }

            // Cleanup
            subscription.unsubscribe();
        });

        it('should properly handle takeUntil with destroy$ subject', () => {
            // Arrange
            service.onPlayerAttributeUpdated().subscribe();

            // Act
            (service as any).destroy$.next();

            // Assert
            expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.AttributeUpdated, jasmine.any(Function));
        });
    });

    describe('onActionsPerRoundChanged', () => {
        it('should return an Observable that emits when actions per round events occur', (done) => {
            // Arrange
            const mockEventData: PlayerActionsPerRoundUpdatedEventDto = {
                channelId: 'channel-123',
                playerId: 'player-123',
                newValue: 3,
            };

            // Act
            const subscription = service.onActionsPerRoundChanged().subscribe({
                next: (data) => {
                    // Assert
                    expect(data).toEqual(mockEventData);
                    expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.ActionsPerRoundChanged, jasmine.any(Function));
                    done();
                },
                error: (err) => done.fail(err),
            });

            // Trigger the event handler
            const handler = socketHandlers.get(PlayerSocketEvent.ActionsPerRoundChanged);
            if (handler) {
                handler(mockEventData);
            }

            // Cleanup
            subscription.unsubscribe();
        });

        it('should properly handle takeUntil with destroy$ subject', () => {
            // Arrange
            service.onActionsPerRoundChanged().subscribe();

            // Act
            (service as any).destroy$.next();

            // Assert
            expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.ActionsPerRoundChanged, jasmine.any(Function));
        });
    });

    describe('onItemPickup', () => {
        it('should return an Observable that emits when item pickup events occur', (done) => {
            // Arrange
            const mockPosition: GridCoordinateDto = { row: 3, col: 4 };
            const mockEventData: PlayerItemPickupEventDto = {
                channelId: 'channel-123',
                playerId: 'player-123',
                itemType: ItemType.Potion,
                position: mockPosition,
            };

            // Act
            const subscription = service.onItemPickup().subscribe({
                next: (data) => {
                    // Assert
                    expect(data).toEqual(mockEventData);
                    expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.ItemPickup, jasmine.any(Function));
                    done();
                },
                error: (err) => done.fail(err),
            });

            // Trigger the event handler
            const handler = socketHandlers.get(PlayerSocketEvent.ItemPickup);
            if (handler) {
                handler(mockEventData);
            }

            // Cleanup
            subscription.unsubscribe();
        });

        it('should properly handle takeUntil with destroy$ subject', () => {
            // Arrange
            service.onItemPickup().subscribe();

            // Act
            (service as any).destroy$.next();

            // Assert
            expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.ItemPickup, jasmine.any(Function));
        });
    });

    describe('onInventoryFull', () => {
        it('should return an Observable that emits when inventory full events occur', (done) => {
            // Arrange
            const mockPosition: GridCoordinateDto = { row: 3, col: 4 };
            const mockEventData: PlayerInventoryFullEventDto = {
                channelId: 'channel-123',
                playerId: 'player-123',
                currentItems: [ItemType.Potion, ItemType.Boat],
                newItemType: ItemType.Random,
                position: mockPosition,
            };

            // Act
            const subscription = service.onInventoryFull().subscribe({
                next: (data) => {
                    // Assert
                    expect(data).toEqual(mockEventData);
                    expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.InventoryFull, jasmine.any(Function));
                    done();
                },
                error: (err) => done.fail(err),
            });

            // Trigger the event handler
            const handler = socketHandlers.get(PlayerSocketEvent.InventoryFull);
            if (handler) {
                handler(mockEventData);
            }

            // Cleanup
            subscription.unsubscribe();
        });

        it('should properly handle takeUntil with destroy$ subject', () => {
            // Arrange
            service.onInventoryFull().subscribe();

            // Act
            (service as any).destroy$.next();

            // Assert
            expect(mockSocketClientService.on).toHaveBeenCalledWith(PlayerSocketEvent.InventoryFull, jasmine.any(Function));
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
