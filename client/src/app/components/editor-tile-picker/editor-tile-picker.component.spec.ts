/* eslint-disable @typescript-eslint/no-explicit-any */
/* import { provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { TILE_BUTTON_LABELS, TILE_BUTTON_TITLES } from '@app/constants/game-board-editor.constants';
import { TILE_IMAGES_PATHS } from '@app/constants/images.constants';
import { TileSelectionService } from '@app/services/tile-selection/tile-selection.service';
import { TileType } from '@common/enums/tile.enum';
import { EditorTilePickerComponent } from './editor-tile-picker.component';

fdescribe('EditorTilePickerComponent', () => {
    let component: EditorTilePickerComponent;
    let fixture: ComponentFixture<EditorTilePickerComponent>;
    let tileSelectionServiceMock: jasmine.SpyObj<TileSelectionService>;

    beforeEach(async () => {
        tileSelectionServiceMock = jasmine.createSpyObj('TileSelectionService', ['selectTile', 'getSelectedTile']);
        tileSelectionServiceMock.getSelectedTile.and.returnValue(signal(TileType.Water));

        await TestBed.configureTestingModule({
            imports: [EditorTilePickerComponent],
            providers: [
                { provide: TileSelectionService, useValue: tileSelectionServiceMock },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(EditorTilePickerComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should have all required properties initialized', () => {
        expect(component.tileTypes).toBeDefined();
        expect(component.labels).toEqual(TILE_BUTTON_LABELS);
        expect(component.titles).toEqual(TILE_BUTTON_TITLES);
        expect(component.availableTiles).toContain(TileType.Water);
        expect(component.availableTiles).toContain(TileType.Door);
        expect(component.availableTiles).toContain(TileType.Wall);
        expect(component.availableTiles).toContain(TileType.Ice);
        expect(component.tileImages).toBe(TILE_IMAGES_PATHS);
    });

    it('should render buttons for all available tiles', () => {
        const buttons = fixture.debugElement.queryAll(By.css('.tile-button'));
        expect(buttons.length).toBe(component.availableTiles.length);
    });

    it('should call selectTile when a tile button is clicked', () => {
        const buttons = fixture.debugElement.queryAll(By.css('.tile-button'));
        buttons[1].nativeElement.click();

        expect(tileSelectionServiceMock.selectTile).toHaveBeenCalledWith(component.availableTiles[1]);
    });

    it('should mark the selected tile button as selected', () => {
        // Water tile is selected (index 0)
        const buttons = fixture.debugElement.queryAll(By.css('.tile-button'));
        expect(buttons[0].nativeElement.classList).toContain('selected');
        expect(buttons[1].nativeElement.classList).not.toContain('selected');
    });

    it('should update selected tile when selection changes', () => {
        // Change selected tile to Door (index 1)
        tileSelectionServiceMock.getSelectedTile.and.returnValue(signal(TileType.Door));
        fixture.detectChanges();

        const buttons = fixture.debugElement.queryAll(By.css('.tile-button'));
        expect(buttons[0].nativeElement.classList).not.toContain('selected');
        expect(buttons[1].nativeElement.classList).toContain('selected');
    });

    it('should return correct image path for string image path', () => {
        const waterTile = TileType.Water;
        const result = component.getTileImagePath(waterTile);

        // Verify it returns the correct path from TILE_IMAGES_PATHS
        // Since water tile has a string path, we can compare directly
        expect(result).toBe(TILE_IMAGES_PATHS[waterTile] as string);
    });

    it('should handle door image path correctly', () => {
        const doorTile = TileType.Door;
        const result = component.getTileImagePath(doorTile);

        // For door tile, the component should return the closed door image
        const doorImagePaths = TILE_IMAGES_PATHS[doorTile] as { open: string; closed: string };
        expect(result).toBe(doorImagePaths.closed);
    });

    it('should have correct aria-label for accessibility', () => {
        const buttons = fixture.debugElement.queryAll(By.css('.tile-button'));

        buttons.forEach((button, index) => {
            const tileType = component.availableTiles[index];
            expect(button.nativeElement.getAttribute('aria-label')).toBe(TILE_BUTTON_LABELS[tileType]);
        });
    });

    it('should have correct title attribute for tooltips', () => {
        const buttons = fixture.debugElement.queryAll(By.css('.tile-button'));

        buttons.forEach((button, index) => {
            const tileType = component.availableTiles[index];
            expect(button.nativeElement.getAttribute('title')).toBe(TILE_BUTTON_TITLES[tileType]);
        });
    });

    it('should display images for each tile', () => {
        const images = fixture.debugElement.queryAll(By.css('.tile-image'));
        expect(images.length).toBe(component.availableTiles.length);

        // Verify each image has a src attribute and alt text
        images.forEach((image, index) => {
            const tileType = component.availableTiles[index];
            expect(image.nativeElement.src).toContain(component.getTileImagePath(tileType).replace(/^\./, ''));
            expect(image.nativeElement.alt).toBe(TILE_BUTTON_LABELS[tileType]);
        });
    });

    it('should correctly handle isSelected method', () => {
        // Test with currently selected tile (Water)
        expect(component.isSelected(TileType.Water)).toBeTrue();

        // Test with non-selected tile
        expect(component.isSelected(TileType.Door)).toBeFalse();

        // Change selected tile
        tileSelectionServiceMock.getSelectedTile.and.returnValue(signal(TileType.Door));

        // Verify selection changed
        expect(component.isSelected(TileType.Water)).toBeFalse();
        expect(component.isSelected(TileType.Door)).toBeTrue();
    });

    it('should call onSelectTile when a button is clicked', () => {
        spyOn(component, 'onSelectTile').and.callThrough();

        const buttons = fixture.debugElement.queryAll(By.css('.tile-button'));
        buttons[2].nativeElement.click();

        expect(component.onSelectTile).toHaveBeenCalledWith(component.availableTiles[2]);
        expect(tileSelectionServiceMock.selectTile).toHaveBeenCalledWith(component.availableTiles[2]);
    });
});
*/
