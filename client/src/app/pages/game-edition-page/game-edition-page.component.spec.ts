import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { Router, provideRouter } from '@angular/router';
import { GameEditionPageMode } from '@app/enums/game.enum';
import { EditionPageInitializerService } from '@app/services/edition-page-initializer.service';
import { GameCreationService } from '@app/services/game-creation.service';
import { GameManagerService } from '@app/services/game-manager.service';
import { GameMetadataService } from '@app/services/game-metadata.service';
import { of } from 'rxjs';
import { GameEditionPageComponent } from './game-edition-page.component';

describe('GameEditionPageComponent', () => {
    let component: GameEditionPageComponent;
    let fixture: ComponentFixture<GameEditionPageComponent>;
    let router: Router;

    // Mocks pour les services
    const gameCreationServiceMock = {
        saveGame: () => of({}),
        navigateToAdminGames: () => {
            /* Mock vide pour les tests */
        },
    };

    const editionPageInitializerServiceMock = {
        setEditionMode: () => {
            /* Mock vide pour les tests */
        },
        initializeNewGame: async () => {
            /* Mock async pour les tests */
            return Promise.resolve();
        },
        setGameId: () => {
            /* Mock vide pour les tests */
        },
        reloadExistingGame: () => {
            /* Mock vide pour les tests */
        },
    };

    const gameManagerServiceMock = {
        verifyGameExists: () => of({}),
    };

    const gameMetadataServiceMock = {
        reset: () => {
            /* Mock vide pour les tests */
        },
        getValidation: () => of({}),
        getCurrentMetadata: () => ({ name: 'Test Game', description: 'Test Description' }),
        getMetadata: () => of({ name: 'Test Game', description: 'Test Description' }),
        updateName: () => {
            /* Mock vide pour les tests */
        },
        updateDescription: () => {
            /* Mock vide pour les tests */
        },
    };

    beforeEach(async () => {
        // Mock history.state
        const mockState = { pageMode: GameEditionPageMode.Creating };
        spyOnProperty(history, 'state').and.returnValue(mockState);

        await TestBed.configureTestingModule({
            imports: [GameEditionPageComponent],
            providers: [
                provideHttpClientTesting(),
                provideRouter([]),
                FormBuilder,
                { provide: GameCreationService, useValue: gameCreationServiceMock },
                { provide: EditionPageInitializerService, useValue: editionPageInitializerServiceMock },
                { provide: GameManagerService, useValue: gameManagerServiceMock },
                { provide: GameMetadataService, useValue: gameMetadataServiceMock },
            ],
        }).compileComponents();

        router = TestBed.inject(Router);
        spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));

        fixture = TestBed.createComponent(GameEditionPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
