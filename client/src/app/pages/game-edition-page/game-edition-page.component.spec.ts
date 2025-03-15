import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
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
            imports: [
                GameEditionPageComponent,
                HttpClientTestingModule,
                RouterTestingModule
            ],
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
