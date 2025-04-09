// import { TestBed } from '@angular/core/testing';
// import { ContainerConfig, ContainerItem } from '@app/interfaces/game.interface';
// import { ItemType } from '@common/enums/item.enum';
// import { ContainerService } from './container.service';

// describe('ContainerService', () => {
//     let service: ContainerService;
//     let mockContainerConfig: ContainerConfig;
//     let mockItems: ContainerItem[];

//     beforeEach(() => {
//         mockItems = [
//             { type: ItemType.Flag, stock: 5 },
//             { type: ItemType.SpawnPoint, stock: 2 },
//         ];
//         mockContainerConfig = { items: mockItems };

//         TestBed.configureTestingModule({
//             providers: [ContainerService],
//         });
//         service = TestBed.inject(ContainerService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     it('should initialize with provided config', () => {
//         service.initialize(mockContainerConfig);
//         expect(service.items()).toEqual(mockItems);
//     });

//     it('should add item and increase stock', () => {
//         service.initialize(mockContainerConfig);
//         service.addItem(ItemType.Flag);
//         expect(service.items()).toEqual([
//             { type: ItemType.Flag, stock: 6 },
//             { type: ItemType.SpawnPoint, stock: 2 },
//         ]);
//     });

//     it('should remove item and decrease stock', () => {
//         service.initialize(mockContainerConfig);
//         service.removeItem(ItemType.Flag);
//         expect(service.items()).toEqual([
//             { type: ItemType.Flag, stock: 4 },
//             { type: ItemType.SpawnPoint, stock: 2 },
//         ]);
//     });

//     it('should not decrease stock below 0', () => {
//         service.initialize(mockContainerConfig);
//         const MAX_REMOVAL_ITERATIONS = 10;
//         for (let i = 0; i < MAX_REMOVAL_ITERATIONS; i++) {
//             service.removeItem(ItemType.Flag);
//         }
//         expect(service.items()).toEqual([
//             { type: ItemType.Flag, stock: 0 },
//             { type: ItemType.SpawnPoint, stock: 2 },
//         ]);
//     });

//     it('should not modify other items when updating stock', () => {
//         service.initialize(mockContainerConfig);
//         service.addItem(ItemType.Flag);
//         service.removeItem(ItemType.SpawnPoint);
//         expect(service.items()).toEqual([
//             { type: ItemType.Flag, stock: 6 },
//             { type: ItemType.SpawnPoint, stock: 1 },
//         ]);
//     });
// });
