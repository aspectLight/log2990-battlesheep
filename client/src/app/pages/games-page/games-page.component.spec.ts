import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NavigationHelper } from '@app/classes/navigation-helper';
import { GameListPanelComponent } from '@app/components/game-list-panel/game-list-panel.component';
import { ROUTES } from '@app/constants/routes.constants';
import { GameManagementService } from '@app/services/game-management.service';
import { SessionStateService } from '@app/services/session-state.service';
import { GamesPageComponent } from './games-page.component';

describe('GamesPageComponent', () => {
    let component: GamesPageComponent;
    let fixture: ComponentFixture<GamesPageComponent>;
    let navigationSpy: jasmine.SpyObj<NavigationHelper>;

    beforeEach(async () => {
        navigationSpy = jasmine.createSpyObj('NavigationHelper', ['navigateTo']);

        await TestBed.configureTestingModule({
            imports: [GameListPanelComponent, GamesPageComponent],
            providers: [
                GameManagementService,
                SessionStateService,
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: NavigationHelper, useValue: navigationSpy },
            ],
        }).compileComponents();
    });

    beforeEach(() => {
        fixture = TestBed.createComponent(GamesPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should navigate to create character page when onCreateSession is called', () => {
        const id = '124';
        component.onCreateSession(id);
        expect(navigationSpy.navigateTo).toHaveBeenCalledWith(ROUTES.createCharacter);
    });

    it('should navigate to the home page when onReturn is called', () => {
        component.onReturn();
        expect(navigationSpy.navigateTo).toHaveBeenCalledWith(ROUTES.home);
    });

    it('should pass isAdmin to the GameListPanelComponent', () => {
        component.isAdmin = true;
        fixture.detectChanges();

        const gameListPanel = fixture.debugElement.query(By.directive(GameListPanelComponent)).componentInstance as GameListPanelComponent;
        expect(gameListPanel.isAdmin).toBe(component.isAdmin);
    });
});
