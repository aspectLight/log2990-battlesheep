import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GameDisplayService } from '@app/services/game-display.service';
import { GameSelectionService } from '@app/services/game-selection.service';
import { UserRoleService } from '@app/services/user-role.service';
import { of } from 'rxjs';
import { UserGameListComponent } from './user-game-list.component';

describe('UserGameListComponent', () => {
    let component: UserGameListComponent;
    let fixture: ComponentFixture<UserGameListComponent>;

    // Mocks pour les services
    const gameDisplayServiceMock = {
        displays: () => [],
        getGameDisplays: () => {
            /* Mock vide pour les tests */
        },
        getGameVisibility: () => of({}),
        checkIfGameExists: () => of({}),
        deleteGame: () => of({}),
        toggleVisibility: () => of({}),
    };

    const userRoleServiceMock = {
        setCreator: () => {
            /* Mock vide pour les tests */
        },
    };

    const gameSelectionServiceMock = {
        selectGame: () => {
            /* Mock vide pour les tests */
        },
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [UserGameListComponent],
            providers: [
                provideHttpClientTesting(),
                provideRouter([]),
                { provide: GameDisplayService, useValue: gameDisplayServiceMock },
                { provide: UserRoleService, useValue: userRoleServiceMock },
                { provide: GameSelectionService, useValue: gameSelectionServiceMock },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(UserGameListComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
