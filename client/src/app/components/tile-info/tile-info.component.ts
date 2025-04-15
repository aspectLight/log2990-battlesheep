import { CommonModule } from '@angular/common';
import { Component, DestroyRef, Injector, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { AVATAR_DISPLAY_NAMES } from '@app/constants/character-config.constants';
import { DESCRIPTION_TEMPLATES, ITEM_INFO, TILE_INFO } from '@app/constants/element-descriptions.constants';
import { FIXED_TOP_RIGHT_POSITION, TOOLTIP_DISPLAY_DURATION } from '@app/constants/tooltip.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { InfoTooltipData, TooltipElement } from '@app/interfaces/ui/info-display.interface';

import { TooltipPosition } from '@app/interfaces/ui/tooltip.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { SelectedTileService } from '@app/services/selected-tile/selected-tile.service';
import { TileType } from '@common/enums/tile.enum';

@Component({
    selector: 'app-tile-info',
    imports: [CommonModule],
    templateUrl: './tile-info.component.html',
    styleUrl: './tile-info.component.scss',
})
export class TileInfoComponent implements OnInit, OnDestroy {
    readonly tooltipPosition = signal<TooltipPosition>(FIXED_TOP_RIGHT_POSITION);

    readonly tooltipData = signal<InfoTooltipData>({
        visible: false,
        elements: [],
        position: null,
    });

    private readonly destroyRef = inject(DestroyRef);
    private readonly injector = inject(Injector);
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

        const elements: TooltipElement[] = [];

        const playerElement = this.getPlayerInfo(position);
        if (playerElement) {
            elements.push(playerElement);
        }

        const itemElement = this.getItemInfo(position);
        if (itemElement) {
            elements.push(itemElement);
        }

        const tileElement = this.getTileInfo(position);
        if (tileElement) {
            elements.push(tileElement);
        }

        if (elements.length > 0) {
            this.showTooltip(elements);
        } else {
            this.hideTooltip();
        }
    }

    private getPlayerInfo(position: Position): TooltipElement | null {
        const player = this.gamePlayerService
            .getPlayers()
            .find((p) => !p.hasAbandoned && p.position.row === position.row && p.position.col === position.col);

        if (player) {
            const avatarName = AVATAR_DISPLAY_NAMES[player.avatar];
            return {
                // Using || instead of ?? here as we're performing boolean operations to check if any condition is true, not handling null/undefined cases
                // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
                title: player.name || avatarName,
                description: DESCRIPTION_TEMPLATES.playerStats(player.combatsWon, player.actionsPerRound),
            };
        }

        return null;
    }

    private getItemInfo(position: Position): TooltipElement | null {
        const item = this.boardStateService.findItemAtPosition(position);

        if (item?.type && ITEM_INFO[item.type]) {
            const info = ITEM_INFO[item.type];
            return {
                title: info.name,
                description: info.description,
            };
        }

        return null;
    }

    private getTileInfo(position: Position): TooltipElement | null {
        const currentState = this.boardStateService.getStateOrDefault();
        const tile = currentState.tiles[position.row]?.[position.col];

        if (tile?.type) {
            const info = TILE_INFO[tile.type];
            let description = DESCRIPTION_TEMPLATES.tileDescription(info.description, info.effects ?? '');

            if (tile.type === TileType.Door && tile.doorState !== undefined) {
                description += DESCRIPTION_TEMPLATES.doorState(tile.doorState);
            }

            return {
                title: info.name,
                description,
            };
        }

        return null;
    }

    private showTooltip(elements: TooltipElement[]): void {
        this.tooltipData.set({
            visible: true,
            elements,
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
