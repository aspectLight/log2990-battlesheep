/* eslint-disable @typescript-eslint/no-explicit-any */
import { signal } from '@angular/core';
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
            providers: [{ provide: TileSelectionService, useValue: tileSelectionServiceMock }],
        }).compileComponents();

        fixture = TestBed.createComponent(EditorTilePickerComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('Component Properties', () => {
        it('should have correct constants exposed', () => {
            expect(component.tileTypes).toBe(TileType);
            expect(component.labels).toBe(TILE_BUTTON_LABELS);
            expect(component.titles).toBe(TILE_BUTTON_TITLES);
            expect(component.tileImages).toBe(TILE_IMAGES_PATHS);
        });

        it('should have the correct available tiles', () => {
            expect(component.availableTiles).toEqual([TileType.Water, TileType.Door, TileType.Wall, TileType.Ice]);
        });
    });

    describe('UI Rendering', () => {
        it('should render buttons for all available tiles', () => {
            const buttons = fixture.debugElement.queryAll(By.css('.tile-item'));
            expect(buttons.length).toBe(component.availableTiles.length);
        });

        it('should display images for each tile', () => {
            const images = fixture.debugElement.queryAll(By.css('.tile-image'));
            expect(images.length).toBe(component.availableTiles.length);

            // Verify each image has a src attribute
            for (const image of images) {
                expect(image.nativeElement.src).toBeTruthy();
            }
        });

        it('should apply the selected class to the currently selected tile button', () => {
            // Water tile is selected (index 0)
            const buttons = fixture.debugElement.queryAll(By.css('.tile-item'));
            expect(buttons[0].nativeElement.classList).toContain('selected');
            expect(buttons[1].nativeElement.classList).not.toContain('selected');
        });

        it('should update selected tile UI when selection changes', () => {
            // Change selected tile to Door (index 1)
            tileSelectionServiceMock.getSelectedTile.and.returnValue(signal(TileType.Door));
            fixture.detectChanges();

            const buttons = fixture.debugElement.queryAll(By.css('.tile-item'));
            expect(buttons[0].nativeElement.classList).not.toContain('selected');
            expect(buttons[1].nativeElement.classList).toContain('selected');
        });

        it('should display correct labels from constants', () => {
            const buttons = fixture.debugElement.queryAll(By.css('.tile-item'));

            for (let i = 0; i < component.availableTiles.length; i++) {
                const tileType = component.availableTiles[i];
                const button = buttons[i];

                // Check aria-label attribute matches the label from constants
                expect(button.attributes['aria-label']).toBe(TILE_BUTTON_LABELS[tileType]);

                // Check title attribute matches the title from constants
                expect(button.attributes['title']).toBe(TILE_BUTTON_TITLES[tileType]);

                // Check visually-hidden text
                const hiddenText = button.query(By.css('.visually-hidden'));
                expect(hiddenText.nativeElement.textContent).toBe(TILE_BUTTON_LABELS[tileType]);
            }
        });
    });

    describe('User Interactions', () => {
        it('should call selectTile when a tile button is clicked', () => {
            const buttons = fixture.debugElement.queryAll(By.css('.tile-item'));
            buttons[1].nativeElement.click();

            expect(tileSelectionServiceMock.selectTile).toHaveBeenCalledWith(component.availableTiles[1]);
        });
    });

    describe('Service Integration', () => {
        it('should use the tile selection service to check if a tile is selected', () => {
            const result = component.isSelected(TileType.Water);
            expect(result).toBeTrue();
            expect(tileSelectionServiceMock.getSelectedTile).toHaveBeenCalled();
        });

        it('should correctly identify non-selected tiles', () => {
            const result = component.isSelected(TileType.Door);
            expect(result).toBeFalse();
        });
    });

    describe('Image Path Resolution', () => {
        it('should return correct image path for string image path', () => {
            // Test with Water which typically has a simple string path
            spyOn(component, 'getTileImagePath').and.callThrough();

            const result = component.getTileImagePath(TileType.Water);

            // Verify the method was called
            expect(component.getTileImagePath).toHaveBeenCalledWith(TileType.Water);

            // Verify result is a string
            expect(typeof result).toBe('string');
        });

        it('should return closed image path for object image path', () => {
            // Create a test case using Door which typically has open/closed states
            const originalTileImages = component.tileImages;

            // Create a temporary mock to ensure we're testing the object path case
            const mockTileImages = { ...originalTileImages };
            mockTileImages[TileType.Door] = {
                closed: 'test/closed.png',
                open: 'test/open.png',
            };

            // Replace the tileImages with our mock
            (component as any).tileImages = mockTileImages;

            const result = component.getTileImagePath(TileType.Door);

            // Verify we get the closed path
            expect(result).toBe('test/closed.png');

            // Restore original tileImages
            (component as any).tileImages = originalTileImages;
        });
    });
});
