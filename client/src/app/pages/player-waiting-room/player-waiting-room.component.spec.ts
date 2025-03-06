import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PlayerWaitingRoomComponent } from './player-waiting-room.component';

describe('PlayerWaitingRoomComponent', () => {
    let component: PlayerWaitingRoomComponent;
    let fixture: ComponentFixture<PlayerWaitingRoomComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [PlayerWaitingRoomComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(PlayerWaitingRoomComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
