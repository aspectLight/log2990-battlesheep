import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { PROJECT_METADATA } from '@app/constants/project-metadata.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { MainPageComponent } from '@app/pages/main-page/main-page.component';
import { addLeadingSlash } from '@app/util/route.util';

describe('MainPageComponent', () => {
    let component: MainPageComponent;
    let router: Router;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [MainPageComponent],
        });

        const fixture = TestBed.createComponent(MainPageComponent);
        component = fixture.componentInstance;

        router = TestBed.inject(Router);
        spyOn(router, 'navigate');

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should create the component', () => {
        expect(component).toBeTruthy();
    });

    it('should have the correct title from PROJECT_METADATA', () => {
        expect(component.title).toBe(PROJECT_METADATA.title);
    });

    it('should have the correct team name from PROJECT_METADATA', () => {
        expect(component.teamName).toBe(PROJECT_METADATA.teamName);
    });

    it('should have the correct team members from PROJECT_METADATA', () => {
        expect(component.teamMembers).toEqual(PROJECT_METADATA.teamMembers);
    });

    it('should navigate to the join game route when onJoinGame is called', () => {
        component.onJoinGame();
        expect(router.navigate).toHaveBeenCalledWith([addLeadingSlash(ROUTES.joinGame)]);
    });

    it('should navigate to the create session route when onCreateSession is called', () => {
        component.onCreateSession();
        expect(router.navigate).toHaveBeenCalledWith([addLeadingSlash(ROUTES.createGame)]);
    });

    it('should navigate to the admin games route when onCreateGame is called', () => {
        component.onCreateGame();
        expect(router.navigate).toHaveBeenCalledWith([addLeadingSlash(ROUTES.admin.games)]);
    });
});
