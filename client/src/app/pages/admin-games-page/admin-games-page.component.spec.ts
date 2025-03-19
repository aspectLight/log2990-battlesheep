import { Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { AdminGamesPageComponent } from './admin-games-page.component';

describe('AdminGamesPageComponent', () => {
    let component: AdminGamesPageComponent;
    let routerSpy: jasmine.SpyObj<Router>;

    beforeEach(() => {
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);
        component = new AdminGamesPageComponent(routerSpy);
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should have isAdmin set to true', () => {
        expect(component.isAdmin).toBeTrue();
    });

    it('should navigate to home page when onReturn is called', () => {
        component.onReturn();
        expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.home]);
    });

    it('should navigate to setup game page when createGame is called', () => {
        component.createGame();
        expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.admin.setupGame]);
    });
});
