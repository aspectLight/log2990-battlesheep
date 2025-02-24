import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GameEditionSetupComponent } from './game-edition-setup.component';

describe('GameEditionSetupComponent', () => {
    let component: GameEditionSetupComponent;
    let fixture: ComponentFixture<GameEditionSetupComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [GameEditionSetupComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(GameEditionSetupComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
