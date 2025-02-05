import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { GameListPanelComponent } from '@app/components/game-list-panel/game-list-panel.component';
import { ROUTES } from '@app/constants/routes.constants';
import { GameManagementService } from '@app/services/game-management.service';
import { addLeadingSlash } from '@app/util/route.util';
import { GamesPageComponent } from './games-page.component';

describe('GamesPageComponent', () => {
    let component: GamesPageComponent;
    let fixture: ComponentFixture<GamesPageComponent>;
    let router: Router;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [GamesPageComponent],

            providers: [provideHttpClient(), provideHttpClientTesting(), GameManagementService],
        }).compileComponents();

        router = TestBed.inject(Router);
        spyOn(router, 'navigate');
    });

    beforeEach(() => {
        fixture = TestBed.createComponent(GamesPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should navigate to create character page when onCreateSession is called', () => {
        const id = '124';
        component.onCreateSession(id);
        expect(router.navigate).toHaveBeenCalledWith([addLeadingSlash(ROUTES.createCharacter)]);
    });

    it('should navigate to the home page when onReturn is called', () => {
        component.onReturn();
        expect(router.navigate).toHaveBeenCalledWith([addLeadingSlash(ROUTES.home)]);
    });

    it('should pass isAdmin to the GameListPanelComponent', () => {
        const gameListPanel = fixture.debugElement.query(By.directive(GameListPanelComponent)).componentInstance as GameListPanelComponent;
        expect(gameListPanel.isAdmin).toBe(component.isAdmin);
    });
});
