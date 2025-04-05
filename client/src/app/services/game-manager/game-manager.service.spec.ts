// import { HttpErrorResponse, HttpStatusCode, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
// import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
// import { TestBed } from '@angular/core/testing';
// import { API_PATHS } from '@common/constants/api-paths';
// import { CreateGameDto, DisplayGameDto, GameDto, UpdateGameDto } from '@common/dto/game.dto';
// import { GameMode } from '@common/enums/game-mode.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { ItemType } from '@common/enums/item.enum';
// import { TileType } from '@common/enums/tile.enum';
// import { Visibility } from '@common/enums/visibility.enum';
// import { environment } from 'src/environments/environment';
// import { GameManagerService } from '../game-manager.service';

// describe('GameManagerService', () => {
//     let service: GameManagerService;
//     let httpMock: HttpTestingController;
//     let baseEndpoint: string;

//     const mockDisplayGame: DisplayGameDto = {
//         id: '1',
//         name: 'Test Game',
//         description: 'Test Description',
//         mode: GameMode.Classic,
//         size: GameSize.Small,
//         mapImageUrl: 'test-url',
//         lastModified: new Date(),
//         visibility: true,
//     };

//     const mockGame: GameDto = {
//         id: '1',
//         name: 'Test Game',
//         description: 'Test Description',
//         mode: GameMode.Classic,
//         size: GameSize.Small,
//         tiles: [[{ type: TileType.Grass, position: { row: 0, col: 0 } }]],
//         items: [{ type: ItemType.Flag, position: { row: 0, col: 0 } }],
//     };

//     const mockCreateGame: CreateGameDto = {
//         name: 'New Game',
//         description: 'New Description',
//         mode: GameMode.Classic,
//         size: GameSize.Small,
//         tiles: [[{ type: TileType.Grass, position: { row: 0, col: 0 } }]],
//         items: [{ type: ItemType.Flag, position: { row: 0, col: 0 } }],
//         image: 'test-image',
//     };

//     const mockUpdateGame: UpdateGameDto = {
//         name: 'Updated Game',
//         description: 'Updated Description',
//         mode: GameMode.Classic,
//         size: GameSize.Small,
//         tiles: [[{ type: TileType.Grass, position: { row: 0, col: 0 } }]],
//         items: [{ type: ItemType.Flag, position: { row: 0, col: 0 } }],
//         image: 'test-image',
//     };

//     beforeEach(() => {
//         TestBed.configureTestingModule({
//             providers: [GameManagerService, provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()],
//         });
//         service = TestBed.inject(GameManagerService);
//         httpMock = TestBed.inject(HttpTestingController);
//         baseEndpoint = `${environment.serverUrl}${API_PATHS.games.base}`;
//     });

//     afterEach(() => {
//         httpMock.verify();
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('getGamesDisplay', () => {
//         it('should get games without visibility filter', () => {
//             service.getGamesDisplay().subscribe((games) => {
//                 expect(games).toEqual([mockDisplayGame]);
//             });

//             const req = httpMock.expectOne(`${baseEndpoint}/displays`);
//             expect(req.request.method).toBe('GET');
//             expect(req.request.headers.has('visibility')).toBeFalsy();
//             req.flush([mockDisplayGame]);
//         });

//         it('should get games with visibility filter', () => {
//             service.getGamesDisplay(Visibility.User).subscribe((games) => {
//                 expect(games).toEqual([mockDisplayGame]);
//             });

//             const req = httpMock.expectOne(`${baseEndpoint}/displays`);
//             expect(req.request.method).toBe('GET');
//             expect(req.request.headers.get('visibility')).toBe(Visibility.User);
//             req.flush([mockDisplayGame]);
//         });

//         it('should handle error response', () => {
//             const errorMessage = 'Failed to fetch games';
//             service.getGamesDisplay().subscribe({
//                 error: (error) => {
//                     expect(error.error).toBe(errorMessage);
//                 },
//             });

//             const req = httpMock.expectOne(`${baseEndpoint}/displays`);
//             req.flush(errorMessage, { status: 500, statusText: 'Internal Server Error' });
//         });
//     });

//     describe('getGame', () => {
//         it('should get game by id', () => {
//             const gameId = '1';

//             service.getGame(gameId).subscribe((game) => {
//                 expect(game).toEqual(mockGame);
//             });

//             const req = httpMock.expectOne(`${baseEndpoint}/${gameId}`);
//             expect(req.request.method).toBe('GET');
//             req.flush(mockGame);
//         });

//         it('should handle error when game not found', () => {
//             const gameId = 'non-existent';
//             service.getGame(gameId).subscribe({
//                 error: (error: HttpErrorResponse) => {
//                     expect(error.status).toBe(HttpStatusCode.NotFound);
//                 },
//             });

//             const req = httpMock.expectOne(`${baseEndpoint}/${gameId}`);
//             req.flush('Game not found', { status: HttpStatusCode.NotFound, statusText: 'Not Found' });
//         });
//     });

//     describe('createGame', () => {
//         it('should create game', () => {
//             service.createGame(mockCreateGame).subscribe(() => {
//                 expect().nothing();
//             });

//             const req = httpMock.expectOne(baseEndpoint);
//             expect(req.request.method).toBe('POST');
//             expect(req.request.body).toEqual(mockCreateGame);
//             req.flush(null);
//         });

//         it('should handle validation error', () => {
//             service.createGame(mockCreateGame).subscribe({
//                 error: (error: HttpErrorResponse) => {
//                     expect(error.status).toBe(HttpStatusCode.BadRequest);
//                 },
//             });

//             const req = httpMock.expectOne(baseEndpoint);
//             req.flush('Invalid game data', { status: HttpStatusCode.BadRequest, statusText: 'Bad Request' });
//         });
//     });

//     describe('updateGame', () => {
//         it('should update game', () => {
//             const gameId = '1';

//             service.updateGame(gameId, mockUpdateGame).subscribe(() => {
//                 expect().nothing();
//             });

//             const req = httpMock.expectOne(`${baseEndpoint}/${gameId}`);
//             expect(req.request.method).toBe('PATCH');
//             expect(req.request.body).toEqual(mockUpdateGame);
//             req.flush(null);
//         });
//     });

//     describe('deleteGame', () => {
//         it('should delete game', () => {
//             const gameId = '1';

//             service.deleteGame(gameId).subscribe(() => {
//                 expect().nothing();
//             });

//             const req = httpMock.expectOne(`${baseEndpoint}/${gameId}`);
//             expect(req.request.method).toBe('DELETE');
//             req.flush(null);
//         });
//     });

//     describe('toggleVisibility', () => {
//         it('should toggle game visibility', () => {
//             const gameId = '1';
//             const visibility = true;
//             const response = { visibility: true };

//             service.toggleVisibility(gameId, visibility).subscribe((result) => {
//                 expect(result).toEqual(response);
//             });

//             const req = httpMock.expectOne(`${baseEndpoint}/${gameId}/visibility?visibility=true`);
//             expect(req.request.method).toBe('PATCH');
//             req.flush(response);
//         });
//     });

//     describe('getGameVisibility', () => {
//         it('should get game visibility', () => {
//             const gameId = '1';
//             const isVisible = true;

//             service.getGameVisibility(gameId).subscribe((visibility) => {
//                 expect(visibility).toBe(isVisible);
//             });

//             const req = httpMock.expectOne(`${baseEndpoint}/${gameId}/visibility`);
//             expect(req.request.method).toBe('GET');
//             req.flush(isVisible);
//         });

//         it('should handle error when fetching visibility', () => {
//             const gameId = 'invalid-id';

//             service.getGameVisibility(gameId).subscribe({
//                 error: (error: HttpErrorResponse) => {
//                     expect(error.status).toBe(HttpStatusCode.NotFound);
//                 },
//             });

//             const req = httpMock.expectOne(`${baseEndpoint}/${gameId}/visibility`);
//             req.flush('Game not found', { status: HttpStatusCode.NotFound, statusText: 'Not Found' });
//         });
//     });

//     describe('verifyGameExists', () => {
//         it('should verify if game exists', () => {
//             const gameId = '1';

//             service.verifyGameExists(gameId).subscribe(() => {
//                 expect().nothing();
//             });

//             const req = httpMock.expectOne(`${baseEndpoint}/${gameId}`);
//             expect(req.request.method).toBe('HEAD');
//             req.flush(null);
//         });

//         it('should handle non-existent game', () => {
//             const gameId = 'non-existent';
//             service.verifyGameExists(gameId).subscribe({
//                 error: (error: HttpErrorResponse) => {
//                     expect(error.status).toBe(HttpStatusCode.NotFound);
//                 },
//             });

//             const req = httpMock.expectOne(`${baseEndpoint}/${gameId}`);
//             req.flush('Game not found', { status: HttpStatusCode.NotFound, statusText: 'Not Found' });
//         });
//     });
// });
