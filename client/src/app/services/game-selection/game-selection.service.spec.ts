/* eslint-disable @typescript-eslint/no-explicit-any */
import { provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GameSelectionService } from './game-selection.service';

fdescribe('GameSelectionService', () => {
    let service: GameSelectionService;
    const mockGameId = 'game-123';

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [GameSelectionService, provideZoneChangeDetection({ eventCoalescing: false })],
        });
        service = TestBed.inject(GameSelectionService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('getSelectedGameId', () => {
        it('should return the selected game ID when a game is selected', () => {
            // Arrange
            service.selectGame(mockGameId);

            // Act
            const result = service.getSelectedGameId();

            // Assert
            expect(result).toBe(mockGameId);
        });

        it('should throw an error when no game is selected', () => {
            // Arrange
            service.clearSelection();

            // Act & Assert
            expect(() => service.getSelectedGameId()).toThrowError('No game template has been selected');
        });

        it('should throw the correct error message when no game is selected', () => {
            // Arrange
            service.clearSelection();

            // Act & Assert
            try {
                service.getSelectedGameId();
                fail('Expected an error to be thrown');
            } catch (error: any) {
                expect(error.message).toBe('No game template has been selected');
            }
        });
    });

    describe('private selectedGameIdSignal', () => {
        it('should be readonly through the public selectedGameId signal', () => {
            // Assert
            expect(() => {
                // @ts-ignore - Attempting to call set on a readonly signal
                service.selectedGameId.set('test');
            }).toThrow();
        });
    });
});
