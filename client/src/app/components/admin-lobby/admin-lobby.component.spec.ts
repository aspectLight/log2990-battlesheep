import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminLobbyComponent } from './admin-lobby.component';

describe('AdmiinLobbyComponent', () => {
    let component: AdminLobbyComponent;
    let fixture: ComponentFixture<AdminLobbyComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [AdminLobbyComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(AdminLobbyComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
