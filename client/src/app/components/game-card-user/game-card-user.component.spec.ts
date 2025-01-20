import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GameCardUserComponent } from './game-card-user.component';

describe('GameCardUserComponent', () => {
    let component: GameCardUserComponent;
    let fixture: ComponentFixture<GameCardUserComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [GameCardUserComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCardUserComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
