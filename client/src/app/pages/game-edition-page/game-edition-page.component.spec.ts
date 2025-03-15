import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { GameEditionPageMode } from '@app/enums/game.enum';
import { GameEditionPageComponent } from './game-edition-page.component';

describe('GameEditionPageComponent', () => {
    let component: GameEditionPageComponent;
    let fixture: ComponentFixture<GameEditionPageComponent>;
    let router: Router;

    beforeEach(async () => {
        // Mock history.state
        const mockState = { pageMode: GameEditionPageMode.Creating };
        spyOnProperty(history, 'state').and.returnValue(mockState);

        await TestBed.configureTestingModule({
            imports: [GameEditionPageComponent],
            providers: [provideHttpClientTesting(), provideRouter([])],
        }).compileComponents();

        router = TestBed.inject(Router);
        spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));

        fixture = TestBed.createComponent(GameEditionPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
