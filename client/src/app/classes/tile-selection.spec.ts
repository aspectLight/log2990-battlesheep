import { TileSelection } from './tile-selection';

describe('TileSelection', () => {
    let tileSelection: TileSelection;

    beforeEach(() => {
        tileSelection = new TileSelection();
    });

    it('should create an instance', () => {
        expect(tileSelection).toBeTruthy();
    });

    it('should initially have no selected tile', () => {
        expect(tileSelection.getSelectedTile()).toBeNull();
    });

    it('should set selected tile when a tile is provided', () => {
        tileSelection.setSelectedTile('grass');
        expect(tileSelection.getSelectedTile()).toBe('grass');
    });

    it('should toggle off the selected tile when the same tile is provided again', () => {
        tileSelection.setSelectedTile('grass');
        // Setting the same tile again should clear the selection.
        tileSelection.setSelectedTile('grass');
        expect(tileSelection.getSelectedTile()).toBeNull();
    });

    it('should update the selected tile when a different tile is provided', () => {
        tileSelection.setSelectedTile('grass');
        tileSelection.setSelectedTile('water');
        expect(tileSelection.getSelectedTile()).toBe('water');
    });

    it('should set selected tile to null when explicitly setting null', () => {
        tileSelection.setSelectedTile('wall');
        tileSelection.setSelectedTile(null);
        expect(tileSelection.getSelectedTile()).toBeNull();
    });
});
