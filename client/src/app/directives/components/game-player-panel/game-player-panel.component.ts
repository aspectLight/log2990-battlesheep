import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { GameStateService } from '@app/services/game-info.service';

import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

@Component({
    selector: 'app-game-player-panel',
    imports: [CommonModule],
    templateUrl: './game-player-panel.component.html',
    styleUrls: ['./game-player-panel.component.scss'],
})
export class GamePlayerPanelComponent {
    readonly attributeEnum = Attribute;
    readonly gameState = inject(GameStateService);
    readonly myPlayer = this.gameState.myPlayer;
    readonly isMyTurn = computed(() => {
        const currentId = this.gameState.currentPlayerId();
        const myId = this.gameState.myPlayerId();
        return currentId !== undefined && currentId === myId;
    });

    getAvatarImagePath(avatar: Avatar): string {
        return AVATAR_IMAGES_PATHS[avatar];
    }
}
