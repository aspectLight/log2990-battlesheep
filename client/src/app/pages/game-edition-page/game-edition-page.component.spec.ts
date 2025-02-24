import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GameEditionPageComponent } from './game-edition-page.component';

describe('GameEditionPageComponent', () => {
    let component: GameEditionPageComponent;
    let fixture: ComponentFixture<GameEditionPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [GameEditionPageComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(GameEditionPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
