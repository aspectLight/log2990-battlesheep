/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { SelectedTileService } from './selected-tile.service';

fdescribe('SelectedTileService', () => {
    let service: SelectedTileService;

    const POSITION_1: Position = { row: 1, col: 2 };
    const POSITION_2: Position = { row: 3, col: 4 };
    const SAME_AS_POSITION_1: Position = { row: 1, col: 2 };

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(SelectedTileService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('initialization', () => {
        it('should initialize with null positions', () => {
            expect(service.getSelectedPosition()()).toBeNull();
            expect((service as any).lastSelectedPosition()).toBeNull();
        });
    });

    describe('toggleSelectedPosition', () => {
        it('should select a position when none is selected', () => {
            const isDeselection = service.toggleSelectedPosition(POSITION_1);

            expect(isDeselection).toBeFalse();
            expect(service.getSelectedPosition()()).toEqual(POSITION_1);
            expect((service as any).lastSelectedPosition()).toEqual(POSITION_1);
        });

        it('should deselect a position when clicking the same position', () => {
            service.toggleSelectedPosition(POSITION_1);

            const isDeselection = service.toggleSelectedPosition(SAME_AS_POSITION_1);

            expect(isDeselection).toBeTrue();
            expect(service.getSelectedPosition()()).toBeNull();
            expect((service as any).lastSelectedPosition()).toBeNull();
        });

        it('should change selection when clicking a different position', () => {
            service.toggleSelectedPosition(POSITION_1);

            const isDeselection = service.toggleSelectedPosition(POSITION_2);

            expect(isDeselection).toBeFalse();
            expect(service.getSelectedPosition()()).toEqual(POSITION_2);
            expect((service as any).lastSelectedPosition()).toEqual(POSITION_2);
        });

        it('should correctly handle position equality regardless of object reference', () => {
            service.toggleSelectedPosition(POSITION_1);

            const isDeselection = service.toggleSelectedPosition(SAME_AS_POSITION_1);

            expect(isDeselection).toBeTrue();
        });

        it('should return false when selection is locked', () => {
            spyOn<any>(service, 'isSelectionLocked').and.returnValue(true);

            const result = service.toggleSelectedPosition(POSITION_1);

            expect(result).toBeFalse();
            expect(service.getSelectedPosition()()).toBeNull();
        });
    });

    describe('getSelectedPosition', () => {
        it('should return the selectedPosition signal', () => {
            const signal = service.getSelectedPosition();

            expect(typeof signal).toBe('function');
            expect(signal()).toBeNull();

            // Directly use toggleSelectedPosition since setSelectedPosition doesn't exist
            service.toggleSelectedPosition(POSITION_1);
            expect(signal()).toEqual(POSITION_1);
        });
    });

    describe('getLastSelectedPositionValue', () => {
        it('should return the value of lastSelectedPosition', () => {
            expect(service.getLastSelectedPositionValue()).toBeNull();

            service.toggleSelectedPosition(POSITION_1);
            expect(service.getLastSelectedPositionValue()).toEqual(POSITION_1);
        });
    });

    describe('private utility methods', () => {
        describe('isPositionEqual', () => {
            it('should correctly compare positions', () => {
                const isPositionEqual = (service as any).isPositionEqual.bind(service);

                expect(isPositionEqual(POSITION_1, SAME_AS_POSITION_1)).toBeTrue();

                expect(isPositionEqual(POSITION_1, POSITION_2)).toBeFalse();

                expect(isPositionEqual(null, POSITION_1)).toBeFalse();
                expect(isPositionEqual(POSITION_1, null)).toBeFalse();
                expect(isPositionEqual(null, null)).toBeFalse();
            });
        });

        describe('selection locking', () => {
            it('should lock and unlock selection correctly', () => {
                const lockSelection = (service as any).lockSelection.bind(service);
                const unlockSelection = (service as any).unlockSelection.bind(service);
                const isSelectionLocked = (service as any).isSelectionLocked.bind(service);

                expect(isSelectionLocked()).toBeFalse();

                lockSelection();
                expect(isSelectionLocked()).toBeTrue();

                unlockSelection();
                expect(isSelectionLocked()).toBeFalse();
            });

            it('should ensure toggleSelectedPosition unlocks after execution', () => {
                const lockSpy = spyOn<any>(service, 'lockSelection').and.callThrough();
                const unlockSpy = spyOn<any>(service, 'unlockSelection').and.callThrough();

                service.toggleSelectedPosition(POSITION_1);

                expect(lockSpy).toHaveBeenCalled();
                expect(unlockSpy).toHaveBeenCalled();
            });

            it('should unlock even if an error occurs', () => {
                const unlockSpy = spyOn<any>(service, 'unlockSelection').and.callThrough();

                spyOn<any>(service, 'clearCurrentSelection').and.throwError('Test error');

                expect(() => service.toggleSelectedPosition(POSITION_1)).toThrow();

                expect(unlockSpy).toHaveBeenCalled();
            });
        });

        describe('private selection manipulation methods', () => {
            it('should clear current selection', () => {
                service.toggleSelectedPosition(POSITION_1);
                expect(service.getSelectedPosition()()).not.toBeNull();

                (service as any).clearCurrentSelection();

                expect(service.getSelectedPosition()()).toBeNull();
            });

            it('should clear last selection', () => {
                service.toggleSelectedPosition(POSITION_1);
                expect((service as any).lastSelectedPosition()).not.toBeNull();

                (service as any).clearLastSelection();

                expect((service as any).lastSelectedPosition()).toBeNull();
            });

            it('should select new position', () => {
                (service as any).selectNewPosition(POSITION_1);

                expect(service.getSelectedPosition()()).toEqual(POSITION_1);
                expect((service as any).lastSelectedPosition()).toEqual(POSITION_1);
            });

            it('should update last position', () => {
                (service as any).updateLastPosition(POSITION_1);

                expect((service as any).lastSelectedPosition()).toEqual(POSITION_1);
                expect((service as any).lastSelectedPosition()).not.toBe(POSITION_1); // Check that it's a copy
            });
        });
    });
});
