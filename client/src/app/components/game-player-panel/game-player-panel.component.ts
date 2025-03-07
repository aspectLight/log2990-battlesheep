import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { GameInfoService } from '@app/services/game/state/game-info.service';
import { AVATAR_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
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
    readonly gameInfoService = inject(GameInfoService);
    readonly playerInfo = this.gameInfoService.playerInfoDisplay();

    getAvatarImagePath(avatar: Avatar): string {
        return AVATAR_IMAGES_PATHS[avatar];
    }
}
