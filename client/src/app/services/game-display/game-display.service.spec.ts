// import { HttpErrorResponse, HttpStatusCode, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
// import { provideHttpClientTesting } from '@angular/common/http/testing';
// import { TestBed } from '@angular/core/testing';
// import { GameError } from '@app/enums/game.enum';
// import { GameDisplay } from '@app/interfaces/game.interface';
// import { GameManagerService } from '@app/services/game-manager/game-manager.service';
// import { Visibility } from '@common/enums/visibility.enum';
// import { of, throwError } from 'rxjs';
// import { GameDisplayService } from './game-display.service';

// describe('GameDisplayService', () => {
//     let service: GameDisplayService;
//     let gameManagerSpy: jasmine.SpyObj<GameManagerService>;

//     const mockGameDisplays: GameDisplay[] = [
//         {
//             id: '1',
//             name: 'Game 1',
//             mode: 'classic' as unknown,
//             size: 'small' as unknown,
//             description: 'Description 1',
//             mapImageUrl: 'url1',
//             lastModified: new Date(),
//             visibility: true,
//         },
//         {
//             id: '2',
//             name: 'Game 2',
//             mode: 'classic' as unknown,
//             size: 'small' as unknown,
//             description: 'Description 2',
//             mapImageUrl: 'url2',
//             lastModified: new Date(),
//             visibility: false,
//         },
//     ];

//     beforeEach(() => {
//         gameManagerSpy = jasmine.createSpyObj('GameManagerService', [
//             'getGamesDisplay',
//             'deleteGame',
//             'getGameVisibility',
//             'toggleVisibility',
//             'verifyGameExists',
//         ]);

//         TestBed.configureTestingModule({
//             providers: [
//                 GameDisplayService,
//                 { provide: GameManagerService, useValue: gameManagerSpy },
//                 provideHttpClient(withInterceptorsFromDi()),
//                 provideHttpClientTesting(),
//             ],
//         });

//         service = TestBed.inject(GameDisplayService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('displays', () => {
//         it('should return the readonly signal of game displays', () => {
//             // Access the private property using any type
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).gameDisplays.set(mockGameDisplays);

//             expect(service.displays()).toEqual(mockGameDisplays);
//         });
//     });

//     describe('getGameDisplays', () => {
//         it('should set game displays when successful', () => {
//             gameManagerSpy.getGamesDisplay.and.returnValue(of(mockGameDisplays));

//             service.getGameDisplays();

//             expect(service.displays()).toEqual(mockGameDisplays);
//             expect(gameManagerSpy.getGamesDisplay).toHaveBeenCalled();
//         });

//         it('should set game displays with visibility parameter when provided', () => {
//             gameManagerSpy.getGamesDisplay.and.returnValue(of(mockGameDisplays));

//             service.getGameDisplays(Visibility.Admin);

//             expect(service.displays()).toEqual(mockGameDisplays);
//             expect(gameManagerSpy.getGamesDisplay).toHaveBeenCalledWith(Visibility.Admin);
//         });

//         it('should set empty array when error occurs', () => {
//             gameManagerSpy.getGamesDisplay.and.returnValue(throwError(() => new Error('Error')));

//             service.getGameDisplays();

//             expect(service.displays()).toEqual([]);
//         });
//     });

//     describe('deleteGame', () => {
//         beforeEach(() => {
//             // Set initial game displays
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).gameDisplays.set(mockGameDisplays);
//         });

//         it('should remove game from displays when successful', (done) => {
//             gameManagerSpy.deleteGame.and.returnValue(of(void 0));

//             service.deleteGame('1').subscribe({
//                 next: () => {
//                     expect(service.displays().length).toBe(1);
//                     expect(service.displays()[0].id).toBe('2');
//                     done();
//                 },
//             });
//         });

//         it('should return NotFound error when game not found', (done) => {
//             const notFoundError = new HttpErrorResponse({ status: HttpStatusCode.NotFound });
//             gameManagerSpy.deleteGame.and.returnValue(throwError(() => notFoundError));

//             service.deleteGame('1').subscribe({
//                 error: (error) => {
//                     expect(error).toBe(GameError.NotFound);
//                     done();
//                 },
//             });
//         });

//         it('should return generic Error for other errors', (done) => {
//             const otherError = new HttpErrorResponse({ status: HttpStatusCode.InternalServerError });
//             gameManagerSpy.deleteGame.and.returnValue(throwError(() => otherError));

//             service.deleteGame('1').subscribe({
//                 error: (error) => {
//                     expect(error).toBe(GameError.Error);
//                     done();
//                 },
//             });
//         });
//     });

//     describe('getGameVisibility', () => {
//         it('should return void when successful', (done) => {
//             gameManagerSpy.getGameVisibility.and.returnValue(of(true));

//             service.getGameVisibility('1').subscribe({
//                 next: (result) => {
//                     expect(result).toBeUndefined();
//                     done();
//                 },
//             });
//         });

//         it('should return NotFound error when game not found', (done) => {
//             const notFoundError = new HttpErrorResponse({ status: HttpStatusCode.NotFound });
//             gameManagerSpy.getGameVisibility.and.returnValue(throwError(() => notFoundError));

//             service.getGameVisibility('1').subscribe({
//                 error: (error) => {
//                     expect(error).toBe(GameError.NotFound);
//                     done();
//                 },
//             });
//         });

//         it('should return generic Error for other errors', (done) => {
//             const otherError = new HttpErrorResponse({ status: HttpStatusCode.InternalServerError });
//             gameManagerSpy.getGameVisibility.and.returnValue(throwError(() => otherError));

//             service.getGameVisibility('1').subscribe({
//                 error: (error) => {
//                     expect(error).toBe(GameError.Error);
//                     done();
//                 },
//             });
//         });
//     });

//     describe('toggleVisibility', () => {
//         beforeEach(() => {
//             // Set initial game displays
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).gameDisplays.set(mockGameDisplays);
//         });

//         it('should update game visibility when successful', (done) => {
//             const response = { visibility: false };
//             gameManagerSpy.toggleVisibility.and.returnValue(of(response));

//             service.toggleVisibility('1', false).subscribe({
//                 next: () => {
//                     const updatedGame = service.displays().find((game) => game.id === '1');
//                     expect(updatedGame?.visibility).toBe(false);
//                     done();
//                 },
//             });
//         });

//         it('should return NotFound error when game not found', (done) => {
//             const notFoundError = new HttpErrorResponse({ status: HttpStatusCode.NotFound });
//             gameManagerSpy.toggleVisibility.and.returnValue(throwError(() => notFoundError));

//             service.toggleVisibility('1', false).subscribe({
//                 error: (error) => {
//                     expect(error).toBe(GameError.NotFound);
//                     done();
//                 },
//             });
//         });

//         it('should return VisibilityConflict error when conflict occurs', (done) => {
//             const conflictError = new HttpErrorResponse({ status: HttpStatusCode.Conflict });
//             gameManagerSpy.toggleVisibility.and.returnValue(throwError(() => conflictError));

//             service.toggleVisibility('1', false).subscribe({
//                 error: (error) => {
//                     expect(error).toBe(GameError.VisibilityConflict);
//                     done();
//                 },
//             });
//         });

//         it('should return generic Error for other errors', (done) => {
//             const otherError = new HttpErrorResponse({ status: HttpStatusCode.InternalServerError });
//             gameManagerSpy.toggleVisibility.and.returnValue(throwError(() => otherError));

//             service.toggleVisibility('1', false).subscribe({
//                 error: (error) => {
//                     expect(error).toBe(GameError.Error);
//                     done();
//                 },
//             });
//         });

//         it('should return generic Error for non-HttpErrorResponse errors', (done) => {
//             const nonHttpError = new Error('Some other error');
//             gameManagerSpy.toggleVisibility.and.returnValue(throwError(() => nonHttpError));

//             service.toggleVisibility('1', false).subscribe({
//                 error: (error) => {
//                     expect(error).toBe(GameError.Error);
//                     done();
//                 },
//             });
//         });
//     });

//     describe('checkIfGameExists', () => {
//         it('should return void when successful', (done) => {
//             gameManagerSpy.verifyGameExists.and.returnValue(of(void 0));

//             service.checkIfGameExists('1').subscribe({
//                 next: (result) => {
//                     expect(result).toBeUndefined();
//                     done();
//                 },
//             });
//         });

//         it('should return NotFound error when game not found', (done) => {
//             const notFoundError = new HttpErrorResponse({ status: HttpStatusCode.NotFound });
//             gameManagerSpy.verifyGameExists.and.returnValue(throwError(() => notFoundError));

//             service.checkIfGameExists('1').subscribe({
//                 error: (error) => {
//                     expect(error).toBe(GameError.NotFound);
//                     done();
//                 },
//             });
//         });

//         it('should return generic Error for other errors', (done) => {
//             const otherError = new HttpErrorResponse({ status: HttpStatusCode.InternalServerError });
//             gameManagerSpy.verifyGameExists.and.returnValue(throwError(() => otherError));

//             service.checkIfGameExists('1').subscribe({
//                 error: (error) => {
//                     expect(error).toBe(GameError.Error);
//                     done();
//                 },
//             });
//         });
//     });
// });
