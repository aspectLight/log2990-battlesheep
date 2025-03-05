import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserWaitingRoomPageComponent } from './user-waiting-room.component';

describe('UserWaitingRoomComponent', () => {
    let component: UserWaitingRoomPageComponent;
    let fixture: ComponentFixture<UserWaitingRoomPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [UserWaitingRoomPageComponent] }).compileComponents();
        fixture = TestBed.createComponent(UserWaitingRoomPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
