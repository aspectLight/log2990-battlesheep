import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { AdminGamesPageComponent } from './admin-games-page.component';

describe('AdminGamesPageComponent', () => {
    let component: AdminGamesPageComponent;
    let fixture: ComponentFixture<AdminGamesPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                AdminGamesPageComponent,
                HttpClientTestingModule,
                RouterTestingModule
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(AdminGamesPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
