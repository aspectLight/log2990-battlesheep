import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { PROJECT_METADATA } from '@app/constants/game-ui.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { MainPageComponent } from './main-page.component';

fdescribe('MainPageComponent', () => {
    let component: MainPageComponent;
    let fixture: ComponentFixture<MainPageComponent>;
    let routerSpy: jasmine.SpyObj<Router>;

    const EXPECTED_BUTTON_COUNT = 3;

    beforeEach(async () => {
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);

        await TestBed.configureTestingModule({
            imports: [MainPageComponent],
            providers: [{ provide: Router, useValue: routerSpy }],
        }).compileComponents();

        fixture = TestBed.createComponent(MainPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should have project metadata', () => {
        expect(component.projectMetadata).toEqual(PROJECT_METADATA);
    });

    describe('Navigation methods', () => {
        it('should navigate to join session page when onJoinGame is called', () => {
            component.onJoinGame();
            expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.joinSession]);
        });

        it('should navigate to games page when onCreateSession is called', () => {
            component.onCreateSession();
            expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.games]);
        });

        it('should navigate to admin games page when onCreateGame is called', () => {
            component.onCreateGame();
            expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.admin.games]);
        });
    });

    describe('Template rendering', () => {
        it('should display project title', () => {
            const titleElement = fixture.debugElement.query(By.css('h1'));
            expect(titleElement.nativeElement.textContent).toBe(PROJECT_METADATA.title);
        });

        it('should display project logo with correct alt text', () => {
            const logoElement = fixture.debugElement.query(By.css('img'));
            expect(logoElement.nativeElement.src).toContain('assets/images/main--logo.gif');
            expect(logoElement.nativeElement.alt).toBe('Logo of ' + PROJECT_METADATA.title);
        });

        it('should display team name in footer', () => {
            const teamNameElement = fixture.debugElement.query(By.css('footer h4'));
            expect(teamNameElement.nativeElement.textContent).toBe(PROJECT_METADATA.teamName);
        });

        it('should display team members in footer', () => {
            const teamMembersElement = fixture.debugElement.query(By.css('footer p'));
            expect(teamMembersElement.nativeElement.textContent).toContain(PROJECT_METADATA.teamMembers[0].name);
        });

        it('should have three navigation buttons', () => {
            const buttons = fixture.debugElement.queryAll(By.css('button'));
            expect(buttons.length).toBe(EXPECTED_BUTTON_COUNT);
        });

        it('should call onJoinGame when "Joindre une partie" button is clicked', () => {
            spyOn(component, 'onJoinGame');
            const buttons = fixture.debugElement.queryAll(By.css('button'));
            const joinButton = buttons[0];

            joinButton.nativeElement.click();

            expect(component.onJoinGame).toHaveBeenCalled();
        });

        it('should call onCreateSession when "Lancer une partie" button is clicked', () => {
            spyOn(component, 'onCreateSession');
            const buttons = fixture.debugElement.queryAll(By.css('button'));
            const createSessionButton = buttons[1];

            createSessionButton.nativeElement.click();

            expect(component.onCreateSession).toHaveBeenCalled();
        });

        it('should call onCreateGame when "Administrer les jeux" button is clicked', () => {
            spyOn(component, 'onCreateGame');
            const buttons = fixture.debugElement.queryAll(By.css('button'));
            const createGameButton = buttons[2];

            createGameButton.nativeElement.click();

            expect(component.onCreateGame).toHaveBeenCalled();
        });

        it('should have correct button text', () => {
            const buttons = fixture.debugElement.queryAll(By.css('button span'));

            expect(buttons[0].nativeElement.textContent).toBe('Joindre une partie');
            expect(buttons[1].nativeElement.textContent).toBe('Lancer une partie');
            expect(buttons[2].nativeElement.textContent).toBe('Administrer les jeux');
        });
    });
});
