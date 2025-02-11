import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { GameCardUserComponent } from '@app/components/game-card-user/game-card-user.component';
import { GameCardComponent } from '@app/components/game-card/game-card.component';
import { GameManagementService } from '@app/services/game-management.service';
import { GameDisplayDto } from '@common/dto/game.dto';
import { GameMode } from '@common/enums/game/game-mode.enum';
import { GameSize } from '@common/enums/game/game-size.enum';
import { of, throwError } from 'rxjs';

describe('GameCardUserComponent', () => {
    let component: GameCardUserComponent;
    let fixture: ComponentFixture<GameCardUserComponent>;
    let gameManagementService: jasmine.SpyObj<GameManagementService>;
    let httpTestingController: HttpTestingController;

    const mockGame: GameDisplayDto = {
        id: '1',
        name: 'Test Game',
        previewImageUrl: 'https://example.com/image.png',
        size: GameSize['10x10'],
        gameMode: GameMode.CLASSIC,
        lastModified: '2023-10-01T12:00:00',
        description: 'This is a test game.',
        visibility: true,
    };

    beforeEach(async () => {
        const spy = jasmine.createSpyObj('GameManagementService', ['checkGameAttribute']);

        await TestBed.configureTestingModule({
            imports: [GameCardUserComponent, GameCardComponent, ErrorMessageComponent],
            providers: [provideHttpClient(), provideHttpClientTesting(), { provide: GameManagementService, useValue: spy }],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCardUserComponent);
        gameManagementService = TestBed.inject(GameManagementService) as jasmine.SpyObj<GameManagementService>;
        httpTestingController = TestBed.inject(HttpTestingController);

        component = fixture.componentInstance;
        component.gameBlueprint = { ...mockGame };
        component.isGameDeleted = false;
        fixture.detectChanges();
    });

    afterEach(() => {
        httpTestingController.verify();
    });

    it('should create the component', () => {
        expect(component).toBeTruthy();
    });

    it('should display error message when the game is deleted', () => {
        component.isGameDeleted = true;
        fixture.detectChanges();
        const errorMessage = fixture.nativeElement.querySelector('app-error-message');
        expect(errorMessage).toBeTruthy();
    });

    it('should check game visibility and create session if game is visible', () => {
        const mockVisibility = true;
        gameManagementService.checkGameAttribute.and.returnValue(of(mockVisibility));

        component.onCreateSession();

        expect(component.isGameInvisible).toBeFalse();
        expect(component.isGameDeleted).toBeFalse();
    });

    it('should mark the game as invisible when visibility is true', () => {
        const mockVisibility = false;
        gameManagementService.checkGameAttribute.and.returnValue(of(mockVisibility));
        component.onCreateSession();

        expect(component.isGameInvisible).toBeTrue();
        expect(component.isGameDeleted).toBeFalse();
    });

    it('should emit createSession event when the game is visible', () => {
        const mockVisibility = true;
        gameManagementService.checkGameAttribute.and.returnValue(of(mockVisibility));

        spyOn(component.createSession, 'emit');

        component.onCreateSession();
        expect(component.createSession.emit).toHaveBeenCalledWith(mockGame.id);
    });

    it('should mark game as deleted when checkIfGameExists throws an error', () => {
        gameManagementService.checkGameAttribute.and.returnValue(throwError(() => new Error('Game not found')));
        component.onCreateSession();
        expect(component.isGameDeleted).toBeTrue();
    });

    it('should correctly extract visibility from boolean value', () => {
        const visibility = true;
        const result = component['extractVisibility'](visibility);
        expect(result).toBeTrue();
    });

    it('should correctly extract visibility from object with visibility true', () => {
        const visibility = { visibility: true };
        const result = component['extractVisibility'](visibility);
        expect(result).toBeTrue();
    });

    it('should correctly extract visibility from object with visibility false', () => {
        const visibility = { visibility: false };
        const result = component['extractVisibility'](visibility);
        expect(result).toBeFalse(); // Should return false
    });
});
