import { DatePipe, NgIf } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { GAME_MODE_META, GAME_SIZE_META } from '@app/constants/game-ui.constants';
import { GameDisplay } from '@app/interfaces/game/game-state.interface';

@Component({
    selector: 'app-game-card',
    imports: [DatePipe, NgIf],
    templateUrl: './game-card.component.html',
    styleUrl: './game-card.component.scss',
})
export class GameCardComponent {
    readonly gameDisplay = input.required<GameDisplay>();
    readonly isAdmin = input<boolean>(false);

    readonly cardTitle = computed(() => this.gameDisplay().name);
    readonly cardImage = computed(() => this.gameDisplay().mapImageUrl);
    readonly cardSize = computed(() => this.gameDisplay().size);
    readonly cardMode = computed(() => this.gameDisplay().mode);
    readonly cardDate = computed(() => this.gameDisplay().lastModified);
    readonly cardDescription = computed(() => this.gameDisplay().description);

    readonly sizeTooltip = computed(() => {
        const sizeKey = this.cardSize().toLowerCase() as keyof typeof GAME_SIZE_META;
        return GAME_SIZE_META[sizeKey]?.tooltip;
    });

    readonly modeTooltip = computed(() => {
        const modeKey = this.cardMode().toLowerCase() as keyof typeof GAME_MODE_META;
        return GAME_MODE_META[modeKey]?.tooltip;
    });
}
