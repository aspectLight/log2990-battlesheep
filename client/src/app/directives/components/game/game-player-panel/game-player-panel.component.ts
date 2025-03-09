import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Signal, inject } from '@angular/core';
import { GamePlayerService } from '@app/services/game/session/game-player.service';
import { GameInfoService } from '@app/services/game/state/game-info.service';
import { AVATAR_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { PlayerInfoDisplay } from '@app/shared/interfaces/sprint2';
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
