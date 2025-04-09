// import { provideZoneChangeDetection } from '@angular/core';
// import { TestBed } from '@angular/core/testing';
// import { GameSelectionService } from './game-selection.service';

// describe('GameSelectionService', () => {
//     let service: GameSelectionService;
//     const mockGameId = 'game-123';

//     beforeEach(() => {
//         TestBed.configureTestingModule({
//             providers: [GameSelectionService, provideZoneChangeDetection({ eventCoalescing: false })],
//         });
//         service = TestBed.inject(GameSelectionService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('initialization', () => {
//         it('should initialize with null selected game ID', () => {
//             expect(service.selectedGameId()).toBeNull();
//         });
//     });

//     describe('selectGame', () => {
//         it('should set the selected game ID', () => {
//             // Arrange
//             const expectedGameId = mockGameId;

//             // Act
//             service.selectGame(expectedGameId);

//             // Assert
//             expect(service.selectedGameId()).toBe(expectedGameId);
//         });

//         it('should update the signal value when selecting a game', () => {
//             // Arrange
//             let signalValue: string | null = null;
//             const expectedGameId = mockGameId;

//             // Act
//             service.selectGame(expectedGameId);
//             signalValue = service.selectedGameId();

//             // Assert
//             expect(signalValue).toBe(expectedGameId);
//         });
//     });

//     describe('clearSelection', () => {
//         it('should clear the selected game ID', () => {
//             // Arrange
//             service.selectGame(mockGameId);
//             expect(service.selectedGameId()).toBe(mockGameId);

//             // Act
//             service.clearSelection();

//             // Assert
//             expect(service.selectedGameId()).toBeNull();
//         });
//     });

//     describe('getSelectedGameId', () => {
//         it('should return the selected game ID when a game is selected', () => {
//             // Arrange
//             service.selectGame(mockGameId);

//             // Act
//             const result = service.getSelectedGameId();

//             // Assert
//             expect(result).toBe(mockGameId);
//         });

//         it('should throw an error when no game is selected', () => {
//             // Arrange
//             service.clearSelection();

//             // Act & Assert
//             expect(() => service.getSelectedGameId()).toThrowError('No game template has been selected');
//         });

//         it('should throw the correct error message when no game is selected', () => {
//             // Arrange
//             service.clearSelection();

//             // Act & Assert
//             try {
//                 service.getSelectedGameId();
//                 fail('Expected an error to be thrown');
//             } catch (error: unknown) {
//                 expect(error.message).toBe('No game template has been selected');
//             }
//         });
//     });

//     describe('private selectedGameIdSignal', () => {
//         it('should be accessible through the public selectedGameId signal', () => {
//             // Arrange
//             const expectedGameId = mockGameId;

//             // Act
//             (service as unknown).selectedGameIdSignal.set(expectedGameId);

//             // Assert
//             expect(service.selectedGameId()).toBe(expectedGameId);
//         });

//         it('should be readonly through the public selectedGameId signal', () => {
//             // Assert
//             expect(() => {
//                 // @ts-ignore - Attempting to call set on a readonly signal
//                 service.selectedGameId.set('test');
//             }).toThrow();
//         });
//     });
// });
