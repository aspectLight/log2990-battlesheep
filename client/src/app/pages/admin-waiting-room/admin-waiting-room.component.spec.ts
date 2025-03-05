import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminWaitingRoomPageComponent } from './admin-waiting-room.component';

describe('AdminWaitingRoomComponent', () => {
    let component: AdminWaitingRoomPageComponent;
    let fixture: ComponentFixture<AdminWaitingRoomPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [AdminWaitingRoomPageComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(AdminWaitingRoomPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
