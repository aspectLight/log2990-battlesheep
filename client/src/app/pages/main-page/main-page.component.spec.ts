import { TestBed } from '@angular/core/testing';
import { NavigationHelper } from '@app/classes/navigation-helper';
import { ROUTES } from '@app/constants/routes.constants';
import { MainPageComponent } from '@app/pages/main-page/main-page.component';
import { PROJECT_METADATA } from './main-page.constants';

describe('MainPageComponent', () => {
    let component: MainPageComponent;
    let navigationHelper: NavigationHelper;
    let navigateToSpy: jasmine.Spy;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [MainPageComponent],
            providers: [NavigationHelper],
        });

        const fixture = TestBed.createComponent(MainPageComponent);
        component = fixture.componentInstance;

        navigationHelper = TestBed.inject(NavigationHelper);
        navigateToSpy = spyOn(navigationHelper, 'navigateTo');

        fixture.detectChanges();
    });

    it('should create the component', () => {
        expect(component).toBeTruthy();
    });

    it('should have the correct title from PROJECT_METADATA', () => {
        expect(component.projectMetadata.title).toBe(PROJECT_METADATA.title);
    });

    it('should have the correct team name from PROJECT_METADATA', () => {
        expect(component.projectMetadata.teamName).toBe(PROJECT_METADATA.teamName);
    });

    it('should have the correct team members from PROJECT_METADATA', () => {
        expect(component.projectMetadata.teamMembers).toEqual(PROJECT_METADATA.teamMembers);
    });

    it('should navigate to the join game route when onJoinGame is called', () => {
        component.onJoinGame();
        expect(navigateToSpy).toHaveBeenCalledWith(ROUTES.joinGame);
    });

    it('should navigate to the create session route when onCreateSession is called', () => {
        component.onCreateSession();
        expect(navigateToSpy).toHaveBeenCalledWith(ROUTES.createGame);
    });

    it('should navigate to the admin games route when onCreateGame is called', () => {
        component.onCreateGame();
        expect(navigateToSpy).toHaveBeenCalledWith(ROUTES.admin.games);
    });
});
