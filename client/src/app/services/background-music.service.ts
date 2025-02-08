import { Injectable } from '@angular/core';
import { SOUND_DEFAULTS } from '@app/constants/sound.constants';
import { Howl } from 'howler';

@Injectable({
    providedIn: 'root',
})
export class BackgroundMusicService {
    private sound: Howl | null = null;

    playMusic(soundUrl: string = SOUND_DEFAULTS.backgroundMusicUrl, loop: boolean = true): void {
        if (this.sound) {
            this.stopMusic();
        }

        this.sound = new Howl({
            src: [soundUrl],
            volume: SOUND_DEFAULTS.volume,
            loop,
            autoplay: true,
        });
    }

    stopMusic(): void {
        if (this.sound) {
            this.sound.unload();
            this.sound = null;
        }
    }

    setVolume(volume: number): void {
        if (this.sound) {
            this.sound.volume(volume);
        }
    }
}
