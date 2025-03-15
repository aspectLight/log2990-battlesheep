import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GameDisplayListComponent } from './game-display-list.component';

describe('GameListPanelComponent', () => {
    let component: GameDisplayListComponent;
    let fixture: ComponentFixture<GameDisplayListComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [GameDisplayListComponent],
            providers: [provideHttpClientTesting(), provideRouter([])],
        }).compileComponents();

        fixture = TestBed.createComponent(GameDisplayListComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
