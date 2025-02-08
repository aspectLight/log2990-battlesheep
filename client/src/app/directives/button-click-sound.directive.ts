import { Directive, HostListener, Input, OnDestroy, OnInit } from '@angular/core';
import { SOUND_DEFAULTS } from '@app/constants/sound.constants';
import { Howl } from 'howler';

@Directive({
    selector: '[appButtonClickSound]',
    standalone: true,
})
export class ButtonClickSoundDirective implements OnInit, OnDestroy {
    @Input() soundUrl: string = SOUND_DEFAULTS.buttonClickUrl;
    @Input() disabledSoundUrl: string = SOUND_DEFAULTS.disabledButtonClickUrl;
    @Input() volume: number = SOUND_DEFAULTS.volume;
    @Input() redirectIsTrue: boolean = false;
    @Input() isDisabled: boolean = false;

    sound: Howl | null = null;
    disabledSound: Howl | null = null;

    @HostListener('click', ['$event'])
    onClick(event: MouseEvent): void {
        if (this.isDisabled) {
            if (this.disabledSound) {
                this.disabledSound.play();
            }
            event.preventDefault();
            event.stopPropagation();
        } else {
            if (this.sound) {
                this.sound.play();
                if (this.redirectIsTrue) {
                    this.sound.once('end', () => {
                        this.sound?.unload();
                    });
                }
            }
        }
    }

    ngOnInit(): void {
        if (this.soundUrl) {
            this.sound = new Howl({
                src: [this.soundUrl],
                volume: this.volume,
                autoplay: false,
            });
        }

        if (this.disabledSoundUrl) {
            this.disabledSound = new Howl({
                src: [this.disabledSoundUrl],
                volume: this.volume,
                autoplay: false,
            });
        }
    }

    ngOnDestroy(): void {
        if (!this.redirectIsTrue && this.sound) {
            this.sound.unload();
        }
        if (this.disabledSound) {
            this.disabledSound.unload();
        }
    }
}
