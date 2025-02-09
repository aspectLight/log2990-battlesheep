import { TestBed } from '@angular/core/testing';
import { AppComponent } from '@app/pages/app/app.component';
import { BackgroundMusicService } from '@app/services/background-music.service';

describe('AppComponent', () => {
    let backgroundMusicServiceMock: jasmine.SpyObj<BackgroundMusicService>;

    beforeEach(async () => {
        backgroundMusicServiceMock = jasmine.createSpyObj('BackgroundMusicService', ['playMusic']);

        await TestBed.configureTestingModule({
            imports: [AppComponent],
            providers: [{ provide: BackgroundMusicService, useValue: backgroundMusicServiceMock }],
        }).compileComponents();
    });

    it('should create the app', () => {
        const fixture = TestBed.createComponent(AppComponent);
        const app = fixture.componentInstance;
        expect(app).toBeTruthy();
    });

    it('should call playMusic on ngOnInit', () => {
        const fixture = TestBed.createComponent(AppComponent);
        const app = fixture.componentInstance;
        app.ngOnInit();
        expect(backgroundMusicServiceMock.playMusic).toHaveBeenCalled();
    });
});
