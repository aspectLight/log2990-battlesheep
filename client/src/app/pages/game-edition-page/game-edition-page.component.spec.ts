/* eslint-disable max-classes-per-file */
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute, ActivatedRouteSnapshot, convertToParamMap, Router } from '@angular/router';
import { STATE_PARAMS } from '@app/constants/game-state.constants';
import { GAME_ADMIN_NOTIFICATIONS } from '@app/constants/notification.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { GameEditionPageMode } from '@app/enums/game.enum';
import { GameMetadataValidation } from '@app/interfaces/game/game-config.interface';
import { EditionPageInitializerService } from '@app/services/edition-page-initializer/edition-page-initializer.service';
import { GameCreationService } from '@app/services/game-creation/game-creation.service';
import { GameManagerService } from '@app/services/game-manager/game-manager.service';
import { GameMetadataService } from '@app/services/game-metadata/game-metadata.service';
import { GameValidationService } from '@app/services/game-validation/game-validation.service';
import { NotificationService } from '@app/services/notification/notification.service';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { of, throwError } from 'rxjs';
import { GameEditionPageComponent } from './game-edition-page.component';

@Component({ selector: 'app-editor-metadata-form', template: '' })
class MockEditorMetadataFormComponent {}

@Component({ selector: 'app-edition-canvas', template: '' })
class MockEditionCanvasComponent {}

@Component({ selector: 'app-editor-tile-picker', template: '' })
class MockEditorTilePickerComponent {}

@Component({ selector: 'app-draggable-item-list', template: '' })
class MockDraggableItemListComponent {}

@Component({ selector: 'app-editor-validation', template: '' })
class MockEditorValidationComponent {}

fdescribe('GameEditionPageComponent', () => {
    let component: GameEditionPageComponent;
    let fixture: ComponentFixture<GameEditionPageComponent>;
    let router: jasmine.SpyObj<Router>;
    let route: { snapshot: ActivatedRouteSnapshot };
    let gameCreationService: jasmine.SpyObj<GameCreationService>;
    let editionPageInitializerService: jasmine.SpyObj<EditionPageInitializerService>;
    let gameManagerService: jasmine.SpyObj<GameManagerService>;
    let gameMetadataService: jasmine.SpyObj<GameMetadataService>;
    let notificationService: jasmine.SpyObj<NotificationService>;
    let validationService: jasmine.SpyObj<GameValidationService>;

    beforeEach(async () => {
        router = jasmine.createSpyObj('Router', ['navigate']);
        gameCreationService = jasmine.createSpyObj('GameCreationService', ['saveGame', 'navigateToAdminGames']);
        editionPageInitializerService = jasmine.createSpyObj('EditionPageInitializerService', [
            'setEditionMode',
            'initializeNewGame',
            'setGameId',
            'reloadExistingGame',
        ]);
        gameManagerService = jasmine.createSpyObj('GameManagerService', ['verifyGameExists']);
        gameMetadataService = jasmine.createSpyObj('GameMetadataService', [
            'reset',
            'getValidation',
            'getCurrentMetadata',
            'getMetadata',
            'updateName',
            'updateDescription',
        ]);
        notificationService = jasmine.createSpyObj('NotificationService', ['showConfirmation']);
        // Make showConfirmation execute the callback immediately
        notificationService.showConfirmation.and.callFake((message, callback) => {
            if (callback) callback();
        });

        validationService = jasmine.createSpyObj('GameValidationService', ['validate', 'validationItems'], {
            currentValidation: signal({ isValid: true }),
        });
        // Add implementation for validate method
        validationService.validate.and.returnValue();
        // Add implementation for validationItems - return an empty array since it's used in a computation
        validationService.validationItems.and.returnValue([]);

        // Setup GameMetadataService mock methods
        const mockValidation: GameMetadataValidation = {
            name: { valid: true, errors: [] },
            description: { valid: true, errors: [] },
        };
        gameMetadataService.getValidation.and.returnValue(of(mockValidation));
        gameMetadataService.getCurrentMetadata.and.returnValue({ name: '', description: '' });
        gameMetadataService.getMetadata.and.returnValue(of({ name: '', description: '' }));

        route = {
            snapshot: {
                queryParams: {},
                url: [],
                params: {},
                fragment: null,
                data: {},
                outlet: 'primary',
                component: null,
                routeConfig: null,
                root: {} as ActivatedRouteSnapshot,
                parent: null,
                firstChild: null,
                children: [],
                pathFromRoot: [],
                paramMap: convertToParamMap({}),
                queryParamMap: convertToParamMap({}),
                title: '',
            } as ActivatedRouteSnapshot,
        };

        await TestBed.configureTestingModule({
            imports: [
                GameEditionPageComponent,
                MockEditorMetadataFormComponent,
                MockEditionCanvasComponent,
                MockEditorTilePickerComponent,
                MockDraggableItemListComponent,
                MockEditorValidationComponent,
            ],
            providers: [
                { provide: Router, useValue: router },
                { provide: ActivatedRoute, useValue: route },
                { provide: GameCreationService, useValue: gameCreationService },
                { provide: EditionPageInitializerService, useValue: editionPageInitializerService },
                { provide: GameManagerService, useValue: gameManagerService },
                { provide: GameMetadataService, useValue: gameMetadataService },
                { provide: NotificationService, useValue: notificationService },
                { provide: GameValidationService, useValue: validationService },
                FormBuilder,
            ],
        }).compileComponents();

        history.pushState({ pageMode: GameEditionPageMode.Creating }, '');
        fixture = TestBed.createComponent(GameEditionPageComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('ngOnInit', () => {
        it('should navigate to home if pageMode is not set', () => {
            history.pushState({}, '');
            fixture.detectChanges();
            expect(router.navigate).toHaveBeenCalledWith([ROUTES.home]);
        });

        it('should initialize new game in creation mode', async () => {
            const gameMode = GameMode.Classic;
            const gameSize = GameSize.Small;
            route.snapshot.queryParams = {
                [STATE_PARAMS.game.mode]: gameMode,
                [STATE_PARAMS.game.size]: gameSize,
            };
            editionPageInitializerService.initializeNewGame.and.returnValue(Promise.resolve());
            fixture.detectChanges();
            await fixture.whenStable();
            expect(editionPageInitializerService.setEditionMode).toHaveBeenCalledWith(GameEditionPageMode.Creating);
            expect(editionPageInitializerService.initializeNewGame).toHaveBeenCalledWith(gameMode, gameSize);
        });

        it('should initialize existing game in editing mode', () => {
            history.pushState({ pageMode: GameEditionPageMode.Editing }, '');
            route.snapshot.queryParams = { [STATE_PARAMS.game.id]: '123' };
            gameManagerService.verifyGameExists.and.returnValue(of(void 0));
            fixture.detectChanges();
            expect(editionPageInitializerService.setEditionMode).toHaveBeenCalledWith(GameEditionPageMode.Editing);
            expect(gameManagerService.verifyGameExists).toHaveBeenCalledWith('123');
        });

        it('should navigate to home if game initialization fails', async () => {
            route.snapshot.queryParams = {
                [STATE_PARAMS.game.mode]: GameMode.Classic,
                [STATE_PARAMS.game.size]: GameSize.Small,
            };
            editionPageInitializerService.initializeNewGame.and.returnValue(Promise.reject());
            fixture.detectChanges();
            await fixture.whenStable();
            expect(router.navigate).toHaveBeenCalledWith([ROUTES.home]);
        });
    });

    describe('ngOnDestroy', () => {
        it('should reset game metadata service', () => {
            component.ngOnDestroy();
            expect(gameMetadataService.reset).toHaveBeenCalled();
        });
    });

    describe('onResetGame', () => {
        it('should reinitialize game with current mode', async () => {
            // Set pageMode before test
            component['pageMode'] = GameEditionPageMode.Creating;
            editionPageInitializerService.initializeNewGame.and.returnValue(Promise.resolve());

            await component.onResetGame();

            expect(notificationService.showConfirmation).toHaveBeenCalledWith(GAME_ADMIN_NOTIFICATIONS.confirmReset, jasmine.any(Function));
            expect(editionPageInitializerService.setEditionMode).toHaveBeenCalledWith(GameEditionPageMode.Creating);
        });

        it('should get pageMode from history state if not set', async () => {
            // Set pageMode to null to test getting it from history state
            component['pageMode'] = null;
            history.pushState({ pageMode: GameEditionPageMode.Creating }, '');
            route.snapshot.queryParams = {
                [STATE_PARAMS.game.mode]: GameMode.Classic,
                [STATE_PARAMS.game.size]: GameSize.Small,
            };
            editionPageInitializerService.initializeNewGame.and.returnValue(Promise.resolve());

            await component.onResetGame();

            expect(notificationService.showConfirmation).toHaveBeenCalledWith(GAME_ADMIN_NOTIFICATIONS.confirmReset, jasmine.any(Function));
            expect(editionPageInitializerService.setEditionMode).toHaveBeenCalledWith(GameEditionPageMode.Creating);
        });

        it('should not initialize game if pageMode is still null after checking history', async () => {
            component['pageMode'] = null;
            history.pushState({}, ''); // Set empty state

            await component.onResetGame();

            expect(notificationService.showConfirmation).toHaveBeenCalledWith(GAME_ADMIN_NOTIFICATIONS.confirmReset, jasmine.any(Function));
            expect(editionPageInitializerService.setEditionMode).not.toHaveBeenCalled();
        });
    });

    describe('saveGame', () => {
        it('should save game and navigate to admin games on success', () => {
            gameCreationService.saveGame.and.returnValue(of(void 0));
            component.saveGame();
            expect(gameCreationService.navigateToAdminGames).toHaveBeenCalled();
        });

        it('should handle error silently on save failure', () => {
            gameCreationService.saveGame.and.returnValue(throwError(() => new Error()));
            component.saveGame();
            expect(gameCreationService.navigateToAdminGames).not.toHaveBeenCalled();
        });
    });

    describe('loadExistingGame', () => {
        it('should reload existing game when verification succeeds', () => {
            const gameId = '123';
            gameManagerService.verifyGameExists.and.returnValue(of(void 0));

            component['loadExistingGame'](gameId).subscribe();

            expect(gameManagerService.verifyGameExists).toHaveBeenCalledWith(gameId);
            expect(editionPageInitializerService.reloadExistingGame).toHaveBeenCalled();
            expect(router.navigate).not.toHaveBeenCalled();
        });

        it('should navigate to home when verification fails', () => {
            const gameId = '123';
            gameManagerService.verifyGameExists.and.returnValue(throwError(() => new Error('Game not found')));

            component['loadExistingGame'](gameId).subscribe();

            expect(gameManagerService.verifyGameExists).toHaveBeenCalledWith(gameId);
            expect(editionPageInitializerService.reloadExistingGame).not.toHaveBeenCalled();
            expect(router.navigate).toHaveBeenCalledWith([ROUTES.home]);
        });

        it('should navigate to home if game verification fails during initialization', () => {
            history.pushState({ pageMode: GameEditionPageMode.Editing }, '');
            route.snapshot.queryParams = { [STATE_PARAMS.game.id]: '123' };
            gameManagerService.verifyGameExists.and.returnValue(throwError(() => new Error()));
            fixture.detectChanges();
            expect(router.navigate).toHaveBeenCalledWith([ROUTES.home]);
        });
    });

    describe('initializeGame', () => {
        it('should initialize new game when in Creating mode', async () => {
            history.pushState({ pageMode: GameEditionPageMode.Creating }, '');
            route.snapshot.queryParams = {
                [STATE_PARAMS.game.mode]: GameMode.Classic,
                [STATE_PARAMS.game.size]: GameSize.Small,
            };
            editionPageInitializerService.initializeNewGame.and.returnValue(Promise.resolve());

            await component['initializeGame'](GameEditionPageMode.Creating);

            expect(editionPageInitializerService.setEditionMode).toHaveBeenCalledWith(GameEditionPageMode.Creating);
            expect(editionPageInitializerService.initializeNewGame).toHaveBeenCalled();
        });

        it('should initialize existing game when in Editing mode', () => {
            history.pushState({ pageMode: GameEditionPageMode.Editing }, '');
            route.snapshot.queryParams = { [STATE_PARAMS.game.id]: '123' };
            gameManagerService.verifyGameExists.and.returnValue(of(void 0));

            component['initializeGame'](GameEditionPageMode.Editing);

            expect(editionPageInitializerService.setEditionMode).toHaveBeenCalledWith(GameEditionPageMode.Editing);
            expect(editionPageInitializerService.setGameId).toHaveBeenCalledWith('123');
        });
    });

    describe('initializeNewGame', () => {
        it('should navigate to home if game params are invalid', async () => {
            route.snapshot.queryParams = {};
            await component['initializeNewGame']();
            expect(router.navigate).toHaveBeenCalledWith([ROUTES.home]);
        });

        it('should navigate to home if gameMode is missing', async () => {
            route.snapshot.queryParams = {
                [STATE_PARAMS.game.size]: GameSize.Small,
            };
            await component['initializeNewGame']();
            expect(router.navigate).toHaveBeenCalledWith([ROUTES.home]);
        });

        it('should navigate to home if gameSize is missing', async () => {
            route.snapshot.queryParams = {
                [STATE_PARAMS.game.mode]: GameMode.Classic,
            };
            await component['initializeNewGame']();
            expect(router.navigate).toHaveBeenCalledWith([ROUTES.home]);
        });
    });

    describe('extractGameParams', () => {
        it('should extract game mode and size from query params', () => {
            route.snapshot.queryParams = {
                [STATE_PARAMS.game.mode]: GameMode.Classic,
                [STATE_PARAMS.game.size]: GameSize.Small,
            };
            const result = component['extractGameParams']();
            expect(result).toEqual({
                gameMode: GameMode.Classic,
                gameSize: GameSize.Small,
            });
        });
    });

    describe('areGameParamsValid', () => {
        it('should return true when both gameMode and gameSize are valid', () => {
            const result = component['areGameParamsValid'](GameMode.Classic, GameSize.Small);
            expect(result).toBeTruthy();
        });

        it('should return false when gameMode is undefined', () => {
            const result = component['areGameParamsValid'](undefined as unknown as GameMode, GameSize.Small);
            expect(result).toBeFalsy();
        });

        it('should return false when gameSize is undefined', () => {
            const result = component['areGameParamsValid'](GameMode.Classic, undefined as unknown as GameSize);
            expect(result).toBeFalsy();
        });
    });

    describe('initializeExistingGame', () => {
        it('should navigate to home if gameId is missing', () => {
            route.snapshot.queryParams = {};
            component['initializeExistingGame']();
            expect(router.navigate).toHaveBeenCalledWith([ROUTES.home]);
        });

        it('should set game ID and load existing game when gameId is present', () => {
            const gameId = '123';
            route.snapshot.queryParams = { [STATE_PARAMS.game.id]: gameId };
            gameManagerService.verifyGameExists.and.returnValue(of(void 0));

            component['initializeExistingGame']();

            expect(editionPageInitializerService.setGameId).toHaveBeenCalledWith(gameId);
            expect(gameManagerService.verifyGameExists).toHaveBeenCalledWith(gameId);
        });
    });

    describe('onNavigateBack', () => {
        it('should navigate to setup game when in Creating mode', () => {
            component['pageMode'] = GameEditionPageMode.Creating;
            component.onNavigateBack();
            expect(notificationService.showConfirmation).toHaveBeenCalledWith(GAME_ADMIN_NOTIFICATIONS.confirmNavigateBack, jasmine.any(Function));
            expect(router.navigate).toHaveBeenCalledWith([ROUTES.admin.setupGame]);
        });

        it('should navigate to admin games when in Editing mode', () => {
            component['pageMode'] = GameEditionPageMode.Editing;
            component.onNavigateBack();
            expect(notificationService.showConfirmation).toHaveBeenCalledWith(GAME_ADMIN_NOTIFICATIONS.confirmNavigateBack, jasmine.any(Function));
            expect(router.navigate).toHaveBeenCalledWith([ROUTES.admin.games]);
        });
    });

    describe('navigateToHome', () => {
        it('should navigate to home route', () => {
            component['navigateToHome']();
            expect(router.navigate).toHaveBeenCalledWith([ROUTES.home]);
        });
    });
});
