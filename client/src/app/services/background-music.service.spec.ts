import { TestBed } from '@angular/core/testing';

import { BackgroundMusicService } from './background-music.service';

import { SOUND_DEFAULTS } from '@app/constants/sound.constants';
import { Howl } from 'howler';

describe('BackgroundMusicService', () => {
    let service: BackgroundMusicService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [BackgroundMusicService],
        });

        service = TestBed.inject(BackgroundMusicService);
    });

    afterEach(() => {
        service.stopMusic();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should stop the music and unload the sound', () => {
        spyOn(Howl.prototype, 'unload').and.callThrough();

        service.playMusic();
        service.stopMusic();

        expect(Howl.prototype.unload).toHaveBeenCalled();
        expect(service['sound']).toBeNull();
    });

    it('should stop the current music and play a new one if music is already playing', () => {
        spyOn(Howl.prototype, 'unload').and.callThrough();

        service.playMusic(SOUND_DEFAULTS.backgroundMusicUrl);
        const previousSound = service['sound'];

        service.playMusic('assets/new-music.mp3');
        const newSound = service['sound'];

        expect(Howl.prototype.unload).toHaveBeenCalled();
        expect(previousSound).not.toEqual(newSound);
    });

    it('should adjust the volume of the currently playing music', () => {
        const volumeSpy = spyOn(Howl.prototype, 'volume').and.callThrough();
        const customVolume = 0.7;
        service.playMusic();
        service.setVolume(customVolume);

        expect(volumeSpy).toHaveBeenCalled();
        expect(volumeSpy.calls.mostRecent().args[0]).toBe(customVolume);
    });

    it('should not throw an error if setVolume is called without a playing sound', () => {
        const customVolume = 0.5;
        expect(() => service.setVolume(customVolume)).not.toThrow();
    });
});
