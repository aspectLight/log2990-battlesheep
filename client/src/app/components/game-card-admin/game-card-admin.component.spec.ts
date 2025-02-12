/* eslint-disable */
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HttpErrorResponse, HttpStatusCode, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatIconModule } from '@angular/material/icon';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { GameCardComponent } from '@app/components/game-card/game-card.component';
import { GameManagementService } from '@app/services/game-management.service';
import { DisplayGameDto } from '@common/dto/game.dto';
import { GameMode, GameSize } from '@common/enums/game';
import { of, throwError } from 'rxjs';
import { GameCardAdminComponent } from './game-card-admin.component';

describe('GameCardAdminComponent', () => {
    let component: GameCardAdminComponent;
    let fixture: ComponentFixture<GameCardAdminComponent>;
    let gameManagementService: jasmine.SpyObj<GameManagementService>;
    let httpTestingController: HttpTestingController;

    const mockGame: DisplayGameDto = {
        id: '1',
        name: 'Test Game',
        mapImageUrl: 'https://example.com/image.png',
        mapSize: GameSize.SMALL_10x10,
        mode: GameMode.CLASSIC,
        lastModified: new Date('2023-10-01T12:00:00'),
        description: 'This is a test game.',
        visibility: true,
    };

    beforeEach(async () => {
        const spy = jasmine.createSpyObj('GameManagementService', ['toggleVisibility', 'checkIfGameExists']);

        await TestBed.configureTestingModule({
            imports: [GameCardAdminComponent, GameCardComponent, MatIconModule, ErrorMessageComponent],
            providers: [provideHttpClient(), provideHttpClientTesting(), { provide: GameManagementService, useValue: spy }],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCardAdminComponent);
        httpTestingController = TestBed.inject(HttpTestingController);
        gameManagementService = TestBed.inject(GameManagementService) as jasmine.SpyObj<GameManagementService>;

        component = fixture.componentInstance;
        component.gameBlueprint = { ...mockGame };
        component.isGameDeleted = false;
        component.isVisibilityConflict = false;
        fixture.detectChanges();
    });

    afterEach(() => {
        httpTestingController.verify();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should emit deleteGame when onDeleteGame is called', () => {
        spyOn(component.deleteGame, 'emit');
        component.onDeleteGame();
        expect(component.deleteGame.emit).toHaveBeenCalledWith(mockGame.id);
    });

    it('should emit editGame when onEditGame is called and the game exists', () => {
        spyOn(component.editGame, 'emit');
        gameManagementService.checkIfGameExists.and.returnValue(of(true));
        component.onEditGame();
        expect(component.editGame.emit).toHaveBeenCalledWith(mockGame.id);
    });

    it('should set isGameDeleted to true when the game does not exist on edit', () => {
        gameManagementService.checkIfGameExists.and.returnValue(of(false));

        component.onEditGame();
        expect(component.isGameDeleted).toBeTrue();
    });

    it('should mark game as deleted when checkIfGameExists returns false', () => {
        gameManagementService.checkIfGameExists.and.returnValue(of(false));
        component.onEditGame();
        expect(component.isGameDeleted).toBeTrue();
    });

    it('should display error message when the game is deleted', () => {
        component.isGameDeleted = true;
        fixture.detectChanges();
        const errorMessage = fixture.nativeElement.querySelector('app-error-message');
        expect(errorMessage).toBeTruthy();
    });

    it('should display error message when there is a visibility conflict', () => {
        component.isVisibilityConflict = true;
        fixture.detectChanges();
        const errorMessage = fixture.nativeElement.querySelector('app-error-message');
        expect(errorMessage).toBeTruthy();
    });

    it('should not toggle visibility when the game is deleted', () => {
        component.isGameDeleted = true;
        component.onToggleGameVisibility();
        expect(gameManagementService.toggleVisibility).not.toHaveBeenCalled();
    });

    it('should toggle visibility and update the game when successful', () => {
        gameManagementService.toggleVisibility.and.returnValue(of(true));
        component.onToggleGameVisibility();
        expect(gameManagementService.toggleVisibility).toHaveBeenCalledWith(mockGame.id, !mockGame.visibility);
        expect(component.gameBlueprint.visibility).toBeFalse();
        expect(component.isVisibilityConflict).toBeFalse();
    });

    it('should handle 404 error when toggling visibility', () => {
        const errorResponse = new HttpErrorResponse({ status: HttpStatusCode.NotFound });
        gameManagementService.toggleVisibility.and.returnValue(throwError(() => errorResponse));
        component.onToggleGameVisibility();
        expect(component.isGameDeleted).toBeTrue();
    });

    it('should handle 401 error when toggling visibility', () => {
        const errorResponse = new HttpErrorResponse({ status: HttpStatusCode.Unauthorized });
        gameManagementService.toggleVisibility.and.returnValue(throwError(() => errorResponse));
        component.onToggleGameVisibility();
        expect(component.isVisibilityConflict).toBeTrue();
    });

    it('should call handleGameExistence when checkIfGameExists returns true', () => {
        const spyHandleGameExistence = spyOn(component as any, 'handleGameExistence');
        gameManagementService.checkIfGameExists.and.returnValue(of(true));

        component['checkIfGameExists']();
        expect(spyHandleGameExistence).toHaveBeenCalledWith(true);
    });

    it('should mark the game as deleted when checkIfGameExists returns false', () => {
        const spyMarkGameAsDeleted = spyOn(component as any, 'markGameAsDeleted');
        gameManagementService.checkIfGameExists.and.returnValue(of(false));

        component['checkIfGameExists'](); // Access the private method
        expect(spyMarkGameAsDeleted).toHaveBeenCalled();
    });
});
