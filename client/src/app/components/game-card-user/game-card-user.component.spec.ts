import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { GameCardUserComponent } from '@app/components/game-card-user/game-card-user.component';
import { GameCardComponent } from '@app/components/game-card/game-card.component';
import { GameManagementService } from '@app/services/game-management.service';
import { DisplayGameDto } from '@common/dto/game.dto';
import { GameMode, GameSize } from '@common/enums/game';

describe('GameCardUserComponent', () => {
    let component: GameCardUserComponent;
    let fixture: ComponentFixture<GameCardUserComponent>;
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
        const spy = jasmine.createSpyObj('GameManagementService', ['checkGameAttribute']);

        await TestBed.configureTestingModule({
            imports: [GameCardUserComponent, GameCardComponent, ErrorMessageComponent],
            providers: [provideHttpClient(), provideHttpClientTesting(), { provide: GameManagementService, useValue: spy }],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCardUserComponent);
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
        expect(result).toBeFalse();
    });
});
