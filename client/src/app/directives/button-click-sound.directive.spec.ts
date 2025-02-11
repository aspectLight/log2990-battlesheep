import { SOUND_DEFAULTS } from '@app/constants/sound.constants';
import { Howl } from 'howler';
import { ButtonClickSoundDirective } from './button-click-sound.directive';

describe('ButtonClickSoundDirective', () => {
    let directive: ButtonClickSoundDirective;
    let howlSpy: jasmine.SpyObj<Howl>;
    let disabledSoundSpy: jasmine.SpyObj<Howl>;

    beforeEach(() => {
        howlSpy = jasmine.createSpyObj('Howl', ['play', 'once', 'unload']);
        disabledSoundSpy = jasmine.createSpyObj('Howl', ['play', 'unload']);

        spyOn(Howl.prototype, 'play').and.callFake(howlSpy.play);
        spyOn(Howl.prototype, 'once').and.callFake(howlSpy.once);
        spyOn(Howl.prototype, 'unload').and.callFake(howlSpy.unload);

        directive = new ButtonClickSoundDirective();

        directive.disabledSound = disabledSoundSpy as Howl;
    });

    it('should create an instance', () => {
        expect(directive).toBeTruthy();
    });

    it('should play the sound when clicked', () => {
        directive.sound = howlSpy as Howl;

        const event = new MouseEvent('click');
        directive.onClick(event);

        expect(howlSpy.play).toHaveBeenCalled();
    });

    it('should not unload the sound when redirectIsTrue is false', () => {
        directive.sound = howlSpy as Howl;
        directive.redirectIsTrue = false;

        directive.ngOnDestroy();

        expect(howlSpy.unload).toHaveBeenCalled();
    });

    it('should use the default sound URL if none is provided', () => {
        directive.ngOnInit();

        expect(directive.soundUrl).toBe(SOUND_DEFAULTS.buttonClickUrl);
    });

    it('should prevent click if isDisabled is true', () => {
        directive.sound = howlSpy as Howl;
        directive.isDisabled = true;

        const event = new MouseEvent('click');
        spyOn(event, 'preventDefault');
        spyOn(event, 'stopPropagation');

        directive.onClick(event);

        expect(howlSpy.play).not.toHaveBeenCalled();
        expect(event.preventDefault).toHaveBeenCalled();
        expect(event.stopPropagation).toHaveBeenCalled();
    });

    it('should allow click and play sound if isDisabled is false', () => {
        directive.sound = howlSpy as Howl;
        directive.isDisabled = false;

        const event = new MouseEvent('click');
        spyOn(event, 'preventDefault');
        spyOn(event, 'stopPropagation');

        directive.onClick(event);

        expect(howlSpy.play).toHaveBeenCalled();
        expect(event.preventDefault).not.toHaveBeenCalled();
        expect(event.stopPropagation).not.toHaveBeenCalled();
    });

    it('should use the provided sound URL', () => {
        const customSoundUrl = 'assets/sounds/custom-sound.wav';
        directive.soundUrl = customSoundUrl;
        directive.ngOnInit();

        expect(directive.soundUrl).toBe(customSoundUrl);
    });

    it('should use the default volume if none is provided', () => {
        directive.ngOnInit();

        expect(directive.volume).toBe(SOUND_DEFAULTS.volume);
    });

    it('should use the provided volume', () => {
        const customVolume = 0.8;
        directive.volume = customVolume;
        directive.ngOnInit();

        expect(directive.volume).toBe(customVolume);
    });

    it('should unload the sound when redirectIsTrue is true and sound ends', () => {
        directive.sound = howlSpy as Howl;
        directive.redirectIsTrue = true;

        const event = new MouseEvent('click');
        directive.onClick(event);

        expect(howlSpy.play).toHaveBeenCalled();

        const callback: (id: number, error: null) => void = howlSpy.once.calls.mostRecent().args[1];
        callback(1, null);

        expect(howlSpy.unload).toHaveBeenCalled();
    });

    it('should not call unload on destroy if redirectIsTrue is true', () => {
        directive.sound = howlSpy as Howl;
        directive.redirectIsTrue = true;

        directive.ngOnDestroy();

        expect(howlSpy.unload).not.toHaveBeenCalled();
    });

    it('should handle null sound gracefully', () => {
        directive.sound = null;

        const event = new MouseEvent('click');
        directive.onClick(event);

        expect(() => directive.sound?.play()).not.toThrow();
    });

    it('should create a Howl instance with provided sound URL and volume', () => {
        const customSoundUrl = 'assets/sounds/custom-sound.wav';
        const customVolume = 0.8;
        directive.soundUrl = customSoundUrl;
        directive.volume = customVolume;

        directive.ngOnInit();

        expect(directive.sound?.volume()).toBe(customVolume);
    });

    it('should play the disabled sound when isDisabled is true', () => {
        directive.isDisabled = true;
        directive.disabledSound = disabledSoundSpy as Howl;

        const event = new MouseEvent('click');
        spyOn(event, 'preventDefault');
        spyOn(event, 'stopPropagation');

        directive.onClick(event);

        expect(disabledSoundSpy.play).toHaveBeenCalled();
        expect(howlSpy.play).not.toHaveBeenCalled();
        expect(event.preventDefault).toHaveBeenCalled();
        expect(event.stopPropagation).toHaveBeenCalled();
    });
});
