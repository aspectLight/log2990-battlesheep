import { CommonModule } from '@angular/common';
import { Component, OnInit, Signal, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { Player } from '@app/interfaces/player/player-state.interface';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { HoverPathService } from '@app/services/hover-path/hover-path.service';

import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

@Component({
    selector: 'app-game-player-panel',
    imports: [CommonModule, MatIconModule],
    templateUrl: './game-player-panel.component.html',
    styleUrls: ['./game-player-panel.component.scss'],
})
export class GamePlayerPanelComponent implements OnInit {
    readonly attributeEnum = Attribute;
    readonly myPlayer: Signal<Player | undefined> = computed(() => this.gameState.myPlayer());
    readonly movementCost: Signal<number | null> = computed(() => this.hoverPathService.currentPathCost());

    private readonly gameState = inject(GameStateService);
    private readonly hoverPathService = inject(HoverPathService);
    private readonly attributeClasses: Record<Attribute, string> = {
        [Attribute.Health]: 'health',
        [Attribute.Speed]: 'speed',
        [Attribute.Attack]: 'attack',
        [Attribute.Defense]: 'defense',
    };

    ngOnInit(): void {
        this.hoverPathService.initialize();
    }

    getAvatarImagePath(avatar: Avatar): string {
        return AVATAR_IMAGES_PATHS[avatar];
    }

    getAttributeClass(attribute: Attribute): string {
        return this.attributeClasses[attribute];
    }
}
