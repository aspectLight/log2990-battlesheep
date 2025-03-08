import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { GameDisplay } from '@app/shared/interfaces/game-edition/game.communication';

const TITLE_ID_PREFIX = 'game-title';
const DESCRIPTION_ID_PREFIX = 'game-description';

interface GameCardAccessibility {
    titleId: string;
    descriptionId: string;
}

@Component({
    selector: 'app-game-card',
    imports: [DatePipe],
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

    readonly accessibility: GameCardAccessibility = {
        titleId: `${TITLE_ID_PREFIX}-${Date.now()}`,
        descriptionId: `${DESCRIPTION_ID_PREFIX}-${Date.now()}`,
    };
}
