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

    it('should navigate to the correct route with an id', () => {
        const route = 'someRoute';
        const id = '123';
        navigationHelper.navigateTo(route, id);
        expect(navigateSpy).toHaveBeenCalledWith(['/someRoute?id=123']);
    });

    it('should navigate to the correct route with a leading slash and an id', () => {
        const route = '/someRoute';
        const id = '123';
        navigationHelper.navigateTo(route, id);
        expect(navigateSpy).toHaveBeenCalledWith(['/someRoute?id=123']);
    });

    it('should handle undefined id correctly and navigate without query params', () => {
        const route = '/anotherRoute';
        navigationHelper.navigateTo(route, undefined);
        expect(navigateSpy).toHaveBeenCalledWith(['/anotherRoute']);
    });

    it('should handle empty route and navigate to root with id', () => {
        const route = '';
        const id = '456';
        navigationHelper.navigateTo(route, id);
        expect(navigateSpy).toHaveBeenCalledWith(['/?id=456']);
    });

    it('should handle empty route and navigate to root without id', () => {
        const route = '';
        navigationHelper.navigateTo(route);
        expect(navigateSpy).toHaveBeenCalledWith(['/']);
    });
});
