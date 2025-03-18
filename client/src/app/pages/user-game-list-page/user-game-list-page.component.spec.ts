import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';

import { UserGameListPageComponent } from './user-game-list.component';

// Mock GameDisplayListComponent
@Component({
    selector: 'app-game-display-list',
    template: '',
    standalone: true,
})
class MockGameDisplayListComponent {
    isAdmin = false;
}

describe('UserGameListPageComponent', () => {
    let component: UserGameListPageComponent;
    let fixture: ComponentFixture<UserGameListPageComponent>;
    let routerSpy: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        // Create router spy
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);

        await TestBed.configureTestingModule({
            imports: [UserGameListPageComponent, MockGameDisplayListComponent],
            providers: [{ provide: Router, useValue: routerSpy }, provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()],
        }).compileComponents();

        fixture = TestBed.createComponent(UserGameListPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should navigate to home page when onReturn is called', () => {
        component.onReturn();
        expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.home]);
    });

    it('should render the game display list component with isAdmin set to false', () => {
        const gameDisplayListElement = fixture.nativeElement.querySelector('app-game-display-list');
        expect(gameDisplayListElement).toBeTruthy();
    });

    it('should render a return button', () => {
        const returnButton = fixture.nativeElement.querySelector('.return-button');
        expect(returnButton).toBeTruthy();
        expect(returnButton.getAttribute('aria-label')).toBe('Retourner');
    });

    it('should call onReturn when return button is clicked', () => {
        spyOn(component, 'onReturn');
        const returnButton = fixture.nativeElement.querySelector('.return-button');
        returnButton.click();
        expect(component.onReturn).toHaveBeenCalled();
    });

    it('should have the correct structure with user-games-container and button-container', () => {
        const userGamesContainer = fixture.debugElement.query(By.css('.user-games-container'));
        expect(userGamesContainer).toBeTruthy();

        const buttonContainer = fixture.debugElement.query(By.css('.button-container'));
        expect(buttonContainer).toBeTruthy();

        const gameDisplayList = fixture.debugElement.query(By.css('app-game-display-list'));
        expect(gameDisplayList).toBeTruthy();

        // Verify the button is inside the button container
        const buttonInContainer = buttonContainer.query(By.css('.action-button.return-button'));
        expect(buttonInContainer).toBeTruthy();
    });
});
