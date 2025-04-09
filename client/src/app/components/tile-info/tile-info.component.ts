import { CommonModule } from '@angular/common';
import { Component, DestroyRef, Injector, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { AVATAR_DISPLAY_NAMES } from '@app/constants/character-config.constants';
import { DESCRIPTION_TEMPLATES, ITEM_INFO, TILE_INFO } from '@app/constants/element-descriptions.constants';
import { TOOLTIP_DISPLAY_DURATION, TOOLTIP_MARGIN } from '@app/constants/tooltip.constants';
import { TooltipPositionKey } from '@app/enums/tooltip.enum';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { InfoTooltipData } from '@app/interfaces/ui/info-display.interface';

import { TooltipPosition } from '@app/interfaces/ui/tooltip.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { SelectedTileService } from '@app/services/selected-tile/selected-tile.service';
import { TileType } from '@common/enums/tile.enum';

const FIXED_TOP_RIGHT_POSITION: TooltipPosition = {
    [TooltipPositionKey.Top]: `${TOOLTIP_MARGIN}px`,
    [TooltipPositionKey.Right]: `${TOOLTIP_MARGIN}px`,
    [TooltipPositionKey.Bottom]: 'auto',
    [TooltipPositionKey.Left]: 'auto',
};

@Component({
    selector: 'app-tile-info',
    imports: [CommonModule],
    templateUrl: './tile-info.component.html',
    styleUrl: './tile-info.component.scss',
})
export class TileInfoComponent implements OnInit, OnDestroy {
    readonly destroyRef = inject(DestroyRef);
    readonly injector = inject(Injector);
    readonly tooltipData = signal<InfoTooltipData>({
        visible: false,
        title: '',
        description: '',
        position: null,
    });
    readonly tooltipPosition = signal<TooltipPosition>(FIXED_TOP_RIGHT_POSITION);

    private readonly selectedTileService = inject(SelectedTileService);
    private readonly boardStateService = inject(BoardStateService);
    private readonly gamePlayerService = inject(GamePlayerService);
    private tooltipTimeoutId: number | null = null;

    ngOnInit(): void {
        this.subscribeToSelectedPosition();
    }

    ngOnDestroy(): void {
        this.clearTooltipTimeout();
    }

    private subscribeToSelectedPosition(): void {
        toObservable(this.selectedTileService.getSelectedPosition(), { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((position) => {
                if (position) {
                    this.showInfoForPosition(position);
                } else {
                    this.hideTooltip();
                }
            });
    }

    private showInfoForPosition(position: Position): void {
        this.clearTooltipTimeout();

        if (this.tryShowPlayerInfo(position)) {
            return;
        }

        if (this.tryShowItemInfo(position)) {
            return;
        }

        this.tryShowTileInfo(position);
    }

    private tryShowPlayerInfo(position: Position): boolean {
        const player = this.gamePlayerService
            .getPlayers()
            .find((p) => !p.hasAbandoned && p.position.row === position.row && p.position.col === position.col);

        if (player) {
            const avatarName = AVATAR_DISPLAY_NAMES[player.avatar];
            this.showTooltip({
                title: player.name || avatarName,
                description: DESCRIPTION_TEMPLATES.playerStats(player.combatsWon, player.actionsPerRound),
            });
            return true;
        }

        return false;
    }

    private tryShowItemInfo(position: Position): boolean {
        const item = this.boardStateService.findItemAtPosition(position);

        if (item?.type && ITEM_INFO[item.type]) {
            const info = ITEM_INFO[item.type];
            this.showTooltip({
                title: info.name,
                description: info.description,
            });
            return true;
        }

        return false;
    }

    private tryShowTileInfo(position: Position): boolean {
        const currentState = this.boardStateService.getStateOrDefault();
        const tile = currentState.tiles[position.row]?.[position.col];

        if (tile?.type) {
            const info = TILE_INFO[tile.type];
            let description = DESCRIPTION_TEMPLATES.tileDescription(info.description, info.effects ?? '');

            if (tile.type === TileType.Door && tile.doorState !== undefined) {
                description += DESCRIPTION_TEMPLATES.doorState(tile.doorState);
            }

            this.showTooltip({
                title: info.name,
                description,
            });
            return true;
        }

        return false;
    }

    private showTooltip(content: { title: string; description: string }): void {
        this.tooltipData.set({
            visible: true,
            title: content.title,
            description: content.description,
            position: this.selectedTileService.getLastSelectedPositionValue(),
        });

        this.tooltipTimeoutId = window.setTimeout(() => {
            this.hideTooltip();
        }, TOOLTIP_DISPLAY_DURATION);
    }

    private hideTooltip(): void {
        this.clearTooltipTimeout();
        this.tooltipData.update((data) => ({ ...data, visible: false }));
    }

    private clearTooltipTimeout(): void {
        if (this.tooltipTimeoutId !== null) {
            window.clearTimeout(this.tooltipTimeoutId);
            this.tooltipTimeoutId = null;
        }
    }
}
