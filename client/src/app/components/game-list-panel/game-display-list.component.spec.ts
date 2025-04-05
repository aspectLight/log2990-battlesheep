// import { provideHttpClientTesting } from '@angular/common/http/testing';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { provideRouter, Router } from '@angular/router';
// import { ROUTES } from '@app/constants/routes.constants';
// import { GameEditionPageMode, GameError } from '@app/enums/game.enum';
// import { GameDisplay, GameVisibilityAction } from '@app/interfaces/game.interface';
// import { GameDisplayService } from '@app/services/game-display.service';
// import { GameSelectionService } from '@app/services/game-selection.service';
// import { UserRoleService } from '@app/services/user-role.service';
// import { GameMode } from '@common/enums/game-mode.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { Visibility } from '@common/enums/visibility.enum';
// import { of, throwError } from 'rxjs';
// import { GameDisplayListComponent } from './game-display-list.component';

// describe('GameDisplayListComponent', () => {
//     let component: GameDisplayListComponent;
//     let fixture: ComponentFixture<GameDisplayListComponent>;
//     let gameDisplayService: jasmine.SpyObj<GameDisplayService>;
//     let userRoleService: jasmine.SpyObj<UserRoleService>;
//     let gameSelectionService: jasmine.SpyObj<GameSelectionService>;
//     let router: jasmine.SpyObj<Router>;

//     const mockGameDisplay: GameDisplay = {
//         id: 'game1',
//         name: 'Test Game',
//         mode: GameMode.Classic,
//         size: GameSize.Medium,
//         description: 'Test Description',
//         mapImageUrl: 'test-url',
//         lastModified: new Date(),
//         visibility: true,
//     };

//     const mockGameDisplays = [mockGameDisplay];

//     beforeEach(async () => {
//         const gameDisplayServiceSpy = jasmine.createSpyObj('GameDisplayService', [
//             'displays',
//             'getGameDisplays',
//             'getGameVisibility',
//             'checkIfGameExists',
//             'deleteGame',
//             'toggleVisibility',
//         ]);
//         gameDisplayServiceSpy.displays.and.returnValue(mockGameDisplays);

//         const userRoleServiceSpy = jasmine.createSpyObj('UserRoleService', ['setCreator']);
//         const gameSelectionServiceSpy = jasmine.createSpyObj('GameSelectionService', ['selectGame']);
//         const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

//         await TestBed.configureTestingModule({
//             imports: [GameDisplayListComponent],
//             providers: [
//                 provideHttpClientTesting(),
//                 provideRouter([]),
//                 { provide: GameDisplayService, useValue: gameDisplayServiceSpy },
//                 { provide: UserRoleService, useValue: userRoleServiceSpy },
//                 { provide: GameSelectionService, useValue: gameSelectionServiceSpy },
//                 { provide: Router, useValue: routerSpy },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(GameDisplayListComponent);
//         component = fixture.componentInstance;
//         gameDisplayService = TestBed.inject(GameDisplayService) as jasmine.SpyObj<GameDisplayService>;
//         userRoleService = TestBed.inject(UserRoleService) as jasmine.SpyObj<UserRoleService>;
//         gameSelectionService = TestBed.inject(GameSelectionService) as jasmine.SpyObj<GameSelectionService>;
//         router = TestBed.inject(Router) as jasmine.SpyObj<Router>;
//     });

//     it('should create', () => {
//         fixture.detectChanges();
//         expect(component).toBeTruthy();
//     });

//     describe('ngOnInit', () => {
//         it('should load games for user when isAdmin is false', () => {
//             // Default is false
//             fixture.detectChanges();
//             expect(gameDisplayService.getGameDisplays).toHaveBeenCalledWith(Visibility.User);
//         });
//     });

//     describe('computed properties', () => {
//         it('should return games list from service', () => {
//             fixture.detectChanges();
//             expect(component.gamesList()).toEqual(mockGameDisplays);
//         });

//         it('should return true for hasGames when games exist', () => {
//             gameDisplayService.displays.and.returnValue(mockGameDisplays);
//             fixture.detectChanges();
//             expect(component.hasGames()).toBeTrue();
//         });

//         it('should return false for hasGames when no games exist', () => {
//             gameDisplayService.displays.and.returnValue([]);
//             fixture.detectChanges();
//             expect(component.hasGames()).toBeFalse();
//         });
//     });

//     describe('onCreateSession', () => {
//         it('should navigate to character creation on successful game visibility check', () => {
//             gameDisplayService.getGameVisibility.and.returnValue(of(void 0));
//             component.onCreateSession('game1');
//             expect(userRoleService.setCreator).toHaveBeenCalled();
//             expect(gameSelectionService.selectGame).toHaveBeenCalledWith('game1');
//             expect(router.navigate).toHaveBeenCalledWith([ROUTES.characterCreation]);
//         });

//         it('should set game error when game visibility check fails', () => {
//             gameDisplayService.getGameVisibility.and.returnValue(throwError(() => GameError.NotFound));
//             component.onCreateSession('game1');
//             expect(userRoleService.setCreator).not.toHaveBeenCalled();
//             expect(gameSelectionService.selectGame).not.toHaveBeenCalled();
//             expect(router.navigate).not.toHaveBeenCalled();
//             expect(component.getGameError(mockGameDisplay)).toBe(GameError.NotFound);
//         });
//     });

//     describe('onDeleteGame', () => {
//         it('should call deleteGame service method', () => {
//             gameDisplayService.deleteGame.and.returnValue(of(void 0));
//             component.onDeleteGame('game1');
//             expect(gameDisplayService.deleteGame).toHaveBeenCalledWith('game1');
//         });

//         it('should set game error when delete fails', () => {
//             gameDisplayService.deleteGame.and.returnValue(throwError(() => GameError.NotFound));
//             component.onDeleteGame('game1');
//             expect(gameDisplayService.deleteGame).toHaveBeenCalledWith('game1');
//             expect(component.getGameError(mockGameDisplay)).toBe(GameError.NotFound);
//         });
//     });

//     describe('onEditGame', () => {
//         it('should navigate to edit game page when game exists', () => {
//             gameDisplayService.checkIfGameExists.and.returnValue(of(void 0));
//             component.onEditGame('game1');
//             expect(gameDisplayService.checkIfGameExists).toHaveBeenCalledWith('game1');
//             expect(router.navigate).toHaveBeenCalledWith([ROUTES.admin.editGame], {
//                 queryParams: { id: 'game1' },
//                 state: { pageMode: GameEditionPageMode.Editing },
//             });
//         });

//         it('should set game error when game does not exist', () => {
//             gameDisplayService.checkIfGameExists.and.returnValue(throwError(() => GameError.NotFound));
//             component.onEditGame('game1');
//             expect(gameDisplayService.checkIfGameExists).toHaveBeenCalledWith('game1');
//             expect(router.navigate).not.toHaveBeenCalled();
//             expect(component.getGameError(mockGameDisplay)).toBe(GameError.NotFound);
//         });
//     });

//     describe('onToggleVisibility', () => {
//         it('should call toggleVisibility service method', () => {
//             const visibilityAction: GameVisibilityAction = {
//                 gameId: 'game1',
//                 currentVisibility: true,
//             };
//             gameDisplayService.toggleVisibility.and.returnValue(of(void 0));
//             component.onToggleVisibility(visibilityAction);
//             expect(gameDisplayService.toggleVisibility).toHaveBeenCalledWith('game1', true);
//         });

//         it('should set game error when toggle visibility fails', () => {
//             const visibilityAction: GameVisibilityAction = {
//                 gameId: 'game1',
//                 currentVisibility: true,
//             };
//             gameDisplayService.toggleVisibility.and.returnValue(throwError(() => GameError.VisibilityConflict));
//             component.onToggleVisibility(visibilityAction);
//             expect(gameDisplayService.toggleVisibility).toHaveBeenCalledWith('game1', true);
//             expect(component.getGameError(mockGameDisplay)).toBe(GameError.VisibilityConflict);
//         });
//     });

//     describe('getGameError', () => {
//         it('should return undefined when no error exists for game', () => {
//             fixture.detectChanges();
//             expect(component.getGameError(mockGameDisplay)).toBeUndefined();
//         });

//         it('should return error when error exists for game', () => {
//             gameDisplayService.getGameVisibility.and.returnValue(throwError(() => GameError.NotFound));
//             component.onCreateSession('game1');
//             expect(component.getGameError(mockGameDisplay)).toBe(GameError.NotFound);
//         });
//     });

//     // Test the private methods directly for coverage
//     describe('private methods', () => {
//         it('should set game error correctly', () => {
//             // Access the private method directly for testing
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (component as any).setGameError('game1', GameError.NotFound);
//             expect(component.getGameError(mockGameDisplay)).toBe(GameError.NotFound);
//         });
//     });
// });
