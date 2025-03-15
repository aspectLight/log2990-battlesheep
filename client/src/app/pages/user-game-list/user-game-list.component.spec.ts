import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { UserGameListComponent } from './user-game-list.component';

describe('UserGameListComponent', () => {
    let component: UserGameListComponent;
    let fixture: ComponentFixture<UserGameListComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                UserGameListComponent,
                HttpClientTestingModule,
                RouterTestingModule
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(UserGameListComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
