// import { TestBed } from '@angular/core/testing';
// import { BoardChangeOperation, BoardElement, BoardUpdatedEventDto, GridCoordinateDto, WorldGridEvent } from '@common/dtos/board-event.dto';
// import { ItemType } from '@common/enums/item.enum';
// import { TileType } from '@common/enums/tile.enum';

// import { SocketClientService } from './socket-client.service';
// import { WorldGridSocketService } from './world-grid-socket.service';

// describe('WorldGridSocketService', () => {
//     let service: WorldGridSocketService;
//     let mockSocketClientService: jasmine.SpyObj<SocketClientService>;

//     beforeEach(() => {
//         mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['on']);

//         TestBed.configureTestingModule({
//             providers: [WorldGridSocketService, { provide: SocketClientService, useValue: mockSocketClientService }],
//         });

//         service = TestBed.inject(WorldGridSocketService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('onBoardUpdated', () => {
//         it('should return an Observable that emits when board update events occur', () => {
//             const mockPosition: GridCoordinateDto = { row: 5, col: 10 };

//             const mockBoardElement: BoardElement = {
//                 position: mockPosition,
//                 itemType: ItemType.Potion,
//                 tileType: TileType.Grass,
//             };

//             const mockEventData: BoardUpdatedEventDto = {
//                 channelId: 'channel-123',
//                 operationType: BoardChangeOperation.Added,
//                 targetElement: mockBoardElement,
//             };

//             mockSocketClientService.on.and.callFake((event, handler) => {
//                 if (event === WorldGridEvent.GridUpdated) {
//                     (handler as any)(mockEventData);
//                 }
//             });

//             service.onBoardUpdated().subscribe((data) => {
//                 expect(data).toEqual(mockEventData);
//                 expect(mockSocketClientService.on).toHaveBeenCalledWith(WorldGridEvent.GridUpdated, jasmine.any(Function));
//             });
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should complete the destroy$ subject', () => {
//             spyOn((service as any).destroy$, 'next');
//             spyOn((service as any).destroy$, 'complete');

//             service.ngOnDestroy();

//             expect((service as any).destroy$.next).toHaveBeenCalled();
//             expect((service as any).destroy$.complete).toHaveBeenCalled();
//         });
//     });
// });
