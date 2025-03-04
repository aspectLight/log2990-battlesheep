import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GameEditionSetupPageComponent } from './game-edition-setup-page.component';

describe('GameEditionSetupPageComponent', () => {
    let component: GameEditionSetupPageComponent;
    let fixture: ComponentFixture<GameEditionSetupPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [GameEditionSetupPageComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(GameEditionSetupPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
