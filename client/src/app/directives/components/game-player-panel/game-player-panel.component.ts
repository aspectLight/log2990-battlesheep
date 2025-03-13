import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Signal, inject } from '@angular/core';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { PlayerInfoDisplay } from '@app/interfaces/sprint2';
import { GameInfoService } from '@app/services/game-info.service';
import { GamePlayerService } from '@app/services/game-player.service';

import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

@Component({
    selector: 'app-game-player-panel',
    imports: [CommonModule],
    templateUrl: './game-player-panel.component.html',
    styleUrls: ['./game-player-panel.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GamePlayerPanelComponent {
    readonly attributeEnum = Attribute;
    readonly gameInfoService = inject(GameInfoService);
    readonly gamePlayerService = inject(GamePlayerService);
    readonly playerInfo: Signal<PlayerInfoDisplay | undefined> = this.gameInfoService.playerInfoDisplay;
    readonly isMyTurn: Signal<boolean> = this.gamePlayerService.isMyTurn;

    getAvatarImagePath(avatar: Avatar): string {
        return AVATAR_IMAGES_PATHS[avatar];
    }
}
