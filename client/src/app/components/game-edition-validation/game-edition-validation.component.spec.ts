import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GameEditionValidationComponent } from './game-edition-validation.component';

describe('GameEditionValidationComponent', () => {
    let component: GameEditionValidationComponent;
    let fixture: ComponentFixture<GameEditionValidationComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [GameEditionValidationComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(GameEditionValidationComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
