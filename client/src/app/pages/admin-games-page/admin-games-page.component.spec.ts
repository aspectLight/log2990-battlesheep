import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ROUTES } from '@app/constants/routes.constants';
import { AdminGamesPageComponent } from './admin-games-page.component';

describe('AdminGamesPageComponent', () => {
    let component: AdminGamesPageComponent;
    let fixture: ComponentFixture<AdminGamesPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [AdminGamesPageComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(AdminGamesPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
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
