import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GamePageComponent } from './game-page.component';

import { PlayerLobbyComponent } from './player-lobby.component';

describe('SessionPlayersComponent', () => {
    let component: PlayerLobbyComponent;
    let fixture: ComponentFixture<PlayerLobbyComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [PlayerLobbyComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(PlayerLobbyComponent);
        fixture = TestBed.createComponent(GamePageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
