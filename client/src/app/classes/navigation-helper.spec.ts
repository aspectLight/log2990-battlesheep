import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NavigationHelper } from './navigation-helper';

describe('NavigationHelper', () => {
    let navigationHelper: NavigationHelper;
    let router: Router;
    let navigateSpy: jasmine.Spy;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [NavigationHelper, Router],
        });

        navigationHelper = TestBed.inject(NavigationHelper);
        router = TestBed.inject(Router);

        navigateSpy = spyOn(router, 'navigate');
    });

    it('should be created', () => {
        expect(navigationHelper).toBeTruthy();
    });

    it('should navigate to the correct route with a leading slash', () => {
        const route = 'someRoute';
        navigationHelper.navigateTo(route);
        expect(navigateSpy).toHaveBeenCalledWith(['/someRoute']);
    });

    it('should navigate to the correct route with an already existing leading slash', () => {
        const route = '/someRoute';
        navigationHelper.navigateTo(route);
        expect(navigateSpy).toHaveBeenCalledWith(['/someRoute']);
    });

    it('should add leading slash if it does not exist', () => {
        const path = 'someRoute';
        const result = navigationHelper['addLeadingSlash'](path);
        expect(result).toBe('/someRoute');
    });

    it('should not modify the path if it already starts with a slash', () => {
        const path = '/someRoute';
        const result = navigationHelper['addLeadingSlash'](path);
        expect(result).toBe('/someRoute');
    });
});
