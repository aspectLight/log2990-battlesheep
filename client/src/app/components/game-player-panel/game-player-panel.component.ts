import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { GameInfoService } from '@app/services/gameplay/game-info.service';
import { AVATAR_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { Avatar } from '@app/shared/enums/avatar.enum';
import { Attribute } from '@shared/enums/attribute.enum';

@Component({
    selector: 'app-game-player-panel',
    imports: [CommonModule],
    templateUrl: './game-player-panel.component.html',
    styleUrls: ['./game-player-panel.component.scss'],
})
export class GamePlayerPanelComponent {
    readonly attributeEnum = Attribute;
    readonly gameInfoService = inject(GameInfoService);
    readonly playerInfo = this.gameInfoService.getPlayerInfoDisplay();

    getAvatarImagePath(avatar: Avatar): string {
        return AVATAR_IMAGES_PATHS[avatar];
    }
}
