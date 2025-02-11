import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { NavigationHelper } from '@app/classes/navigation-helper';
import { GameListPanelComponent } from '@app/components/game-list-panel/game-list-panel.component';
import { ROUTES } from '@app/constants/routes.constants';
import { GameManagementService } from '@app/services/game-management.service';
import { AdminGamesPageComponent } from './admin-games-page.component';

describe('AdminGamesPageComponent', () => {
    let component: AdminGamesPageComponent;
    let fixture: ComponentFixture<AdminGamesPageComponent>;
    let navigationSpy: jasmine.SpyObj<NavigationHelper>;

    beforeEach(async () => {
        navigationSpy = jasmine.createSpyObj('NavigationHelper', ['navigateTo']);

        await TestBed.configureTestingModule({
            imports: [GameListPanelComponent, AdminGamesPageComponent],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                GameManagementService,
                { provide: NavigationHelper, useValue: navigationSpy },
            ],
        }).compileComponents();
    });

    beforeEach(() => {
        fixture = TestBed.createComponent(AdminGamesPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should navigate to create game page when onCreateGame is called', () => {
        component.onCreateGame();
        expect(navigationSpy.navigateTo).toHaveBeenCalledWith(ROUTES.admin.createGame);
    });

    it('should navigate to edit game page when onEditGame is called', () => {
        const gameId = '123';
        component.onEditGame(gameId);
        expect(navigationSpy.navigateTo).toHaveBeenCalledWith(ROUTES.admin.editGame, gameId);
    });

    it('should navigate to the home page when onReturn is called', () => {
        component.onReturn();
        expect(navigationSpy.navigateTo).toHaveBeenCalledWith(ROUTES.home);
    });

    it('should pass isAdmin to the GameListPanelComponent', () => {
        const gameListPanel = fixture.debugElement.query(By.directive(GameListPanelComponent)).componentInstance as GameListPanelComponent;
        expect(gameListPanel.isAdmin).toBe(component.isAdmin);
    });
});
