import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WaitingRoomService } from '@app/services/waiting-room/waiting-room.service';
import { of } from 'rxjs';
import { WaitingRoomPlayerListComponent } from './waiting-room-player-list.component';

describe('WaitingRoomPlayerListComponent', () => {
    let component: WaitingRoomPlayerListComponent;
    let fixture: ComponentFixture<WaitingRoomPlayerListComponent>;
    let mockWaitingRoomService: jasmine.SpyObj<WaitingRoomService>;

    beforeEach(async () => {
        mockWaitingRoomService = jasmine.createSpyObj('WaitingRoomService', ['isCurrentPlayer', 'removePlayer'], {
            players: jasmine.createSpy().and.returnValue([]),
            isHost: jasmine.createSpy().and.returnValue(false),
            currentPlayerId: jasmine.createSpy().and.returnValue(null),
            hostId: jasmine.createSpy().and.returnValue(null),
        });

        mockWaitingRoomService.removePlayer.and.returnValue(of(true));

        await TestBed.configureTestingModule({
            imports: [WaitingRoomPlayerListComponent],
            providers: [{ provide: WaitingRoomService, useValue: mockWaitingRoomService }],
        }).compileComponents();

        fixture = TestBed.createComponent(WaitingRoomPlayerListComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
