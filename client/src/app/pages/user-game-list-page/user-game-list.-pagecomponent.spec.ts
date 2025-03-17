import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GameDisplayService } from '@app/services/game-display.service';
import { GameSelectionService } from '@app/services/game-selection.service';
import { UserRoleService } from '@app/services/user-role.service';
import { of } from 'rxjs';
import { UserGameListPageComponent } from './user-game-list.component';

describe('UserGameListComponent', () => {
    let component: UserGameListPageComponent;
    let fixture: ComponentFixture<UserGameListPageComponent>;

    const gameDisplayServiceMock = {
        displays: () => [],
        getGameDisplays: () => {
            // silently
        },
        getGameVisibility: () => of({}),
        checkIfGameExists: () => of({}),
        deleteGame: () => of({}),
        toggleVisibility: () => of({}),
    };

    const userRoleServiceMock = {
        setCreator: () => {
            // silently
        },
    };

    const gameSelectionServiceMock = {
        selectGame: () => {
            // silently
        },
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [UserGameListPageComponent],
            providers: [
                provideHttpClientTesting(),
                provideRouter([]),
                { provide: GameDisplayService, useValue: gameDisplayServiceMock },
                { provide: UserRoleService, useValue: userRoleServiceMock },
                { provide: GameSelectionService, useValue: gameSelectionServiceMock },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(UserGameListPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
