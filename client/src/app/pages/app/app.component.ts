import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { GlobalDirectivesModule } from '@app/modules/global-directives.module';
import { BackgroundMusicService } from '@app/services/background-music.service';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    imports: [RouterOutlet, GlobalDirectivesModule],
})
export class AppComponent implements OnInit {
    constructor(private backgroundMusicService: BackgroundMusicService) {}

    ngOnInit(): void {
        this.backgroundMusicService.playMusic();
    }
}
