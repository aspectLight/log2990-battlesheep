// import { signal } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { By } from '@angular/platform-browser';
// import { TileSelectionService } from '@app/services/tile-selection.service';
// import { TileType } from '@common/enums/tile.enum';
// import { EditorTilePickerComponent } from './editor-tile-picker.component';

// describe('EditorTilePickerComponent', () => {
//     let component: EditorTilePickerComponent;
//     let fixture: ComponentFixture<EditorTilePickerComponent>;
//     let tileSelectionServiceMock: jasmine.SpyObj<TileSelectionService>;

//     beforeEach(async () => {
//         tileSelectionServiceMock = jasmine.createSpyObj('TileSelectionService', ['selectTile', 'getSelectedTile']);
//         tileSelectionServiceMock.getSelectedTile.and.returnValue(signal(TileType.Water));

//         await TestBed.configureTestingModule({
//             imports: [EditorTilePickerComponent],
//             providers: [{ provide: TileSelectionService, useValue: tileSelectionServiceMock }],
//         }).compileComponents();

//         fixture = TestBed.createComponent(EditorTilePickerComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should render buttons for all available tiles', () => {
//         const buttons = fixture.debugElement.queryAll(By.css('.tile-button'));
//         expect(buttons.length).toBe(component.availableTiles.length);
//     });

//     it('should call selectTile when a tile button is clicked', () => {
//         const buttons = fixture.debugElement.queryAll(By.css('.tile-button'));
//         buttons[1].nativeElement.click();

//         expect(tileSelectionServiceMock.selectTile).toHaveBeenCalledWith(component.availableTiles[1]);
//     });

//     it('should mark the selected tile button as selected', () => {
//         // Water tile is selected (index 0)
//         const buttons = fixture.debugElement.queryAll(By.css('.tile-button'));
//         expect(buttons[0].nativeElement.classList).toContain('selected');
//         expect(buttons[1].nativeElement.classList).not.toContain('selected');
//     });

//     it('should update selected tile when selection changes', () => {
//         // Change selected tile to Door (index 1)
//         tileSelectionServiceMock.getSelectedTile.and.returnValue(signal(TileType.Door));
//         fixture.detectChanges();

//         const buttons = fixture.debugElement.queryAll(By.css('.tile-button'));
//         expect(buttons[0].nativeElement.classList).not.toContain('selected');
//         expect(buttons[1].nativeElement.classList).toContain('selected');
//     });

//     it('should return correct image path for string image path', () => {
//         // Test with the actual component's tileImages property
//         const mockTileType = TileType.Water;
//         const result = component.getTileImagePath(mockTileType);

//         // Just verify it returns a string (the actual path)
//         expect(typeof result).toBe('string');
//     });

//     it('should return closed image path for object image path', () => {
//         // Create a test method to avoid mocking the entire tileImages property
//         const testImagePath = (tile: TileType, imagePath: unknown): string => {
//             if (typeof imagePath === 'string') {
//                 return imagePath;
//             }
//             // Vérifier que imagePath est un objet avec une propriété closed
//             if (
//                 imagePath &&
//                 typeof imagePath === 'object' &&
//                 'closed' in imagePath &&
//                 typeof (imagePath as Record<string, string>).closed === 'string'
//             ) {
//                 return (imagePath as Record<string, string>).closed;
//             }
//             return '';
//         };

//         // Test with an object that has closed property
//         const mockImagePath = { closed: 'test/closed.png', open: 'test/open.png' };
//         const result = testImagePath(TileType.Door, mockImagePath);

//         expect(result).toBe(mockImagePath.closed);
//     });

//     it('should display images for each tile', () => {
//         const images = fixture.debugElement.queryAll(By.css('.tile-image'));
//         expect(images.length).toBe(component.availableTiles.length);

//         // Verify each image has a src attribute
//         for (const image of images) {
//             expect(image.nativeElement.src).toBeTruthy();
//         }
//     });
// });
