// import { TestBed, fakeAsync, tick } from '@angular/core/testing';
// import { GameEditionPageMode } from '@app/enums/game.enum';
// import { GameMode } from '@common/enums/game-mode.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { of } from 'rxjs';
// import { BoardContainerMediator } from './board-container-mediator.service';
// import { EditionPageInitializerService } from './edition-page-initializer.service';
// import { GameManagerService } from './game-manager/game-manager.service';
// import { GameMetadataService } from './game-metadata.service';

// describe('EditionPageInitializerService', () => {
//     let service: EditionPageInitializerService;
//     let gameManagerMock: jasmine.SpyObj<GameManagerService>;
//     let boardContainerMediatorMock: jasmine.SpyObj<BoardContainerMediator>;
//     let gameMetadataMock: jasmine.SpyObj<GameMetadataService>;

//     beforeEach(() => {
//         gameManagerMock = jasmine.createSpyObj('GameManagerService', ['getGame']);
//         boardContainerMediatorMock = jasmine.createSpyObj('BoardContainerMediator', ['initialize']);
//         gameMetadataMock = jasmine.createSpyObj('GameMetadataService', ['initialize', 'reset']);

//         TestBed.configureTestingModule({
//             providers: [
//                 EditionPageInitializerService,
//                 { provide: GameManagerService, useValue: gameManagerMock },
//                 { provide: BoardContainerMediator, useValue: boardContainerMediatorMock },
//                 { provide: GameMetadataService, useValue: gameMetadataMock },
//             ],
//         });

//         service = TestBed.inject(EditionPageInitializerService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('setGameId and getCurrentGameId', () => {
//         it('should set and get the game ID', () => {
//             const testId = 'test-id';
//             service.setGameId(testId);
//             expect(service.getCurrentGameId()).toBe(testId);
//         });

//         it('should return null when no game ID is set', () => {
//             expect(service.getCurrentGameId()).toBeNull();
//         });
//     });

//     describe('setEditionMode and isEditingMode', () => {
//         it('should set the edition mode', () => {
//             service.setEditionMode(GameEditionPageMode.Editing);
//             expect(service.isEditingMode()).toBeTrue();
//         });

//         it('should return false for isEditingMode when mode is Creating', () => {
//             service.setEditionMode(GameEditionPageMode.Creating);
//             expect(service.isEditingMode()).toBeFalse();
//         });

//         it('should default to Creating mode', () => {
//             expect(service.isEditingMode()).toBeFalse();
//         });
//     });

//     describe('initializeNewGame', () => {
//         it('should initialize a new game with given mode and size', fakeAsync(() => {
//             const gameMode = GameMode.Classic;
//             const gameSize = GameSize.Small;

//             // Set some initial values to verify they get reset
//             service.setGameId('some-id');
//             service.setEditionMode(GameEditionPageMode.Editing);

//             // Mock the async initialize method
//             boardContainerMediatorMock.initialize.and.returnValue(Promise.resolve());

//             service.initializeNewGame(gameMode, gameSize);
//             tick(); // Wait for async operations to complete

//             expect(service.getCurrentGameId()).toBeNull();
//             expect(service.isEditingMode()).toBeFalse();

//             expect(boardContainerMediatorMock.initialize).toHaveBeenCalledWith({
//                 gameMode,
//                 gameSize,
//             });

//             expect(gameMetadataMock.reset).toHaveBeenCalled();
//             expect(gameMetadataMock.initialize).toHaveBeenCalledWith({
//                 name: '',
//                 description: '',
//             });
//         }));

//         it('should properly handle the async flow', async () => {
//             const gameMode = GameMode.Classic;
//             const gameSize = GameSize.Small;

//             // Mock the async initialize method with a delayed promise
//             boardContainerMediatorMock.initialize.and.returnValue(Promise.resolve());

//             // Call the method and await its completion
//             await service.initializeNewGame(gameMode, gameSize);

//             // Verify that initialize was called with correct parameters
//             expect(boardContainerMediatorMock.initialize).toHaveBeenCalledWith({
//                 gameMode,
//                 gameSize,
//             });

//             // Verify that reset and initialize were called on gameMetadata
//             expect(gameMetadataMock.reset).toHaveBeenCalled();
//             expect(gameMetadataMock.initialize).toHaveBeenCalledWith({
//                 name: '',
//                 description: '',
//             });
//         });

//         it('should handle rejected promises from boardContainerMediator', async () => {
//             const gameMode = GameMode.Classic;
//             const gameSize = GameSize.Small;
//             const errorMsg = 'Initialization failed';

//             boardContainerMediatorMock.initialize.and.returnValue(Promise.reject(new Error(errorMsg)));

//             try {
//                 await service.initializeNewGame(gameMode, gameSize);
//                 fail('Should have thrown an error');
//             } catch (error: unknown) {
//                 if (error instanceof Error) {
//                     expect(error.message).toBe(errorMsg);
//                 } else {
//                     fail('Error should be an Error instance');
//                 }
//             }

//             expect(boardContainerMediatorMock.initialize).toHaveBeenCalledWith({
//                 gameMode,
//                 gameSize,
//             });

//             // These should not be called because the promise was rejected
//             expect(gameMetadataMock.reset).not.toHaveBeenCalled();
//             expect(gameMetadataMock.initialize).not.toHaveBeenCalled();
//         });
//     });

//     describe('reloadExistingGame', () => {
//         it('should throw error if no game ID is set', () => {
//             expect(() => service.reloadExistingGame()).toThrowError('No game ID set. Call setGameId first.');
//         });

//         it('should reload existing game successfully', fakeAsync(() => {
//             const testId = 'test-id';
//             const mockGame = {
//                 id: testId,
//                 mode: GameMode.Classic,
//                 size: GameSize.Small,
//                 name: 'Test Game',
//                 description: 'Test Description',
//                 tiles: [],
//                 items: [],
//             };

//             service.setGameId(testId);
//             service.setEditionMode(GameEditionPageMode.Creating); // Set to Creating to verify it changes
//             gameManagerMock.getGame.and.returnValue(of(mockGame));
//             boardContainerMediatorMock.initialize.and.returnValue(Promise.resolve());

//             service.reloadExistingGame();
//             tick();

//             expect(service.isEditingMode()).toBeTrue(); // Verify mode is set to Editing
//             expect(gameManagerMock.getGame).toHaveBeenCalledWith(testId);
//             expect(boardContainerMediatorMock.initialize).toHaveBeenCalledWith({
//                 gameMode: mockGame.mode,
//                 gameSize: mockGame.size,
//                 tiles: mockGame.tiles,
//                 items: mockGame.items,
//             });
//             expect(gameMetadataMock.initialize).toHaveBeenCalledWith({
//                 name: mockGame.name,
//                 description: mockGame.description,
//             });
//         }));

//         it('should handle network error gracefully', () => {
//             const testId = 'test-id';
//             service.setGameId(testId);

//             // Create a mock error subscription to avoid test failure
//             spyOn(console, 'error');

//             // Setup the mock to return an error without using throwError
//             gameManagerMock.getGame.and.returnValue({
//                 subscribe: (callbacks: unknown) => {
//                     if (callbacks.error) {
//                         callbacks.error(new Error('Network error'));
//                     }
//                 },
//             } as unknown);

//             // Call the method
//             service.reloadExistingGame();

//             // Verify that initialize methods were not called because getGame failed
//             expect(boardContainerMediatorMock.initialize).not.toHaveBeenCalled();
//             expect(gameMetadataMock.initialize).not.toHaveBeenCalled();
//         });

//         it('initializes the board with game data', async () => {
//             const testId = 'test-id';
//             const mockGame = {
//                 id: testId,
//                 mode: GameMode.Classic,
//                 size: GameSize.Small,
//                 name: 'Test Game',
//                 description: 'Test Description',
//                 tiles: [],
//                 items: [],
//             };

//             // Setup mocks
//             service.setGameId(testId);
//             gameManagerMock.getGame.and.returnValue(of(mockGame));

//             // Make the promise resolve successfully
//             boardContainerMediatorMock.initialize.and.returnValue(Promise.resolve());

//             // Call the method
//             service.reloadExistingGame();

//             // Verify that the getGame was called with the correct ID
//             expect(gameManagerMock.getGame).toHaveBeenCalledWith(testId);

//             // Verify that initialize was called with the correct parameters
//             expect(boardContainerMediatorMock.initialize).toHaveBeenCalledWith({
//                 gameMode: mockGame.mode,
//                 gameSize: mockGame.size,
//                 tiles: mockGame.tiles,
//                 items: mockGame.items,
//             });
//         });
//     });
// });
