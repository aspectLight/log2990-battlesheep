import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { AdminGamesPageComponent } from './admin-games-page.component';

// We don't mock imports for standalone components
// Angular will handle them correctly during testing

fdescribe('AdminGamesPageComponent', () => {
    let component: AdminGamesPageComponent;
    let fixture: ComponentFixture<AdminGamesPageComponent>;
    let routerSpy: jasmine.SpyObj<Router>;

    beforeEach(() => {
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);

        TestBed.configureTestingModule({
            imports: [AdminGamesPageComponent],
            providers: [{ provide: Router, useValue: routerSpy }, provideHttpClient()],
        });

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

    it('should render the game display list component with isAdmin property', () => {
        const compiled = fixture.nativeElement;
        const gameDisplayList = compiled.querySelector('app-game-display-list');

        expect(gameDisplayList).toBeTruthy();
        expect(gameDisplayList.getAttribute('ng-reflect-is-admin')).toBe('true');
    });

    it('should render the title and subtitle', () => {
        const compiled = fixture.nativeElement;
        const title = compiled.querySelector('.page-title');
        const subtitle = compiled.querySelector('.subtitle');

        expect(title).toBeTruthy();
        expect(title.textContent).toContain('Gestion des jeux');
        expect(subtitle).toBeTruthy();
        expect(subtitle.textContent).toContain('Créez, modifiez ou supprimez des jeux');
    });

    it('should render the notification dialog component', () => {
        const compiled = fixture.nativeElement;
        const notificationDialog = compiled.querySelector('app-notification-dialog');

        expect(notificationDialog).toBeTruthy();
    });

    it('should render the return button with correct text and icon', () => {
        const compiled = fixture.nativeElement;
        const returnButton = compiled.querySelector('.return-button');
        const icon = returnButton.querySelector('.material-icons');

        expect(returnButton).toBeTruthy();
        expect(returnButton.textContent).toContain('Retour');
        expect(icon).toBeTruthy();
        expect(icon.textContent.trim()).toBe('arrow_back');
    });

    it('should render the create game button with correct text and icon', () => {
        const compiled = fixture.nativeElement;
        const createButton = compiled.querySelector('.create-game-button');
        const icon = createButton.querySelector('.material-icons');

        expect(createButton).toBeTruthy();
        expect(createButton.textContent).toContain('Créer un jeu');
        expect(icon).toBeTruthy();
        expect(icon.textContent.trim()).toBe('add');
    });

    it('should call onReturn when return button is clicked', () => {
        spyOn(component, 'onReturn');
        const returnButton = fixture.nativeElement.querySelector('.return-button');
        returnButton.click();
        expect(component.onReturn).toHaveBeenCalled();
    });

    it('should call createGame when create game button is clicked', () => {
        spyOn(component, 'createGame');
        const createButton = fixture.nativeElement.querySelector('.create-game-button');
        createButton.click();
        expect(component.createGame).toHaveBeenCalled();
    });
});
