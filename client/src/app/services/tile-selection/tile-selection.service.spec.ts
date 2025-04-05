// import { TestBed } from '@angular/core/testing';
// import { NO_SELECTION } from '@app/interfaces/canvas.interface';
// import { TileType } from '@common/enums/tile.enum';
// import { TileSelectionService } from './tile-selection.service';

// describe('TileSelectionService', () => {
//     let service: TileSelectionService;

//     beforeEach(() => {
//         TestBed.configureTestingModule({
//             providers: [TileSelectionService],
//         });
//         service = TestBed.inject(TileSelectionService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     it('should initialize with NO_SELECTION', () => {
//         expect(service.getSelectedTile()()).toBe(NO_SELECTION);
//     });

//     it('should update selected tile when selectTile is called with a TileType', () => {
//         const mockTileType = TileType.Wall;
//         service.selectTile(mockTileType);
//         expect(service.getSelectedTile()()).toBe(mockTileType);
//     });

//     it('should set selection to null when selectTile is called with null', () => {
//         // First set a tile
//         service.selectTile(TileType.Wall);
//         expect(service.getSelectedTile()()).toBe(TileType.Wall);

//         // Then set it to null
//         service.selectTile(null);
//         expect(service.getSelectedTile()()).toBe(null);
//     });
// });
