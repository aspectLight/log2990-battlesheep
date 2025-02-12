import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TileSelection } from '@app/classes/tile-selection';
import { TileType } from '@common/interfaces/map-grid.interface';
import { TilePickerComponent } from './tile-picker.component';

describe('TilePickerComponent', () => {
    let component: TilePickerComponent;
    let fixture: ComponentFixture<TilePickerComponent>;
    let tileSelectionSpy: jasmine.SpyObj<TileSelection>;

    beforeEach(async () => {
        const spy = jasmine.createSpyObj('TileSelection', ['setSelectedTile']);

        await TestBed.configureTestingModule({
            imports: [TilePickerComponent],
            providers: [{ provide: TileSelection, useValue: spy }],
        }).compileComponents();

        fixture = TestBed.createComponent(TilePickerComponent);
        component = fixture.componentInstance;
        tileSelectionSpy = TestBed.inject(TileSelection) as jasmine.SpyObj<TileSelection>;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should call tileSelection.setSelectedTile when selectTile is called', () => {
        const tile: TileType = 'grass';
        component.selectTile(tile);
        expect(tileSelectionSpy.setSelectedTile).toHaveBeenCalledWith(tile);
    });
});
