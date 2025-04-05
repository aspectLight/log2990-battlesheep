import { CommonModule } from '@angular/common';
import { Component, DestroyRef, HostListener, Injector, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { AVATAR_DISPLAY_NAMES } from '@app/constants/character-config.constants';
import { DESCRIPTION_TEMPLATES, ITEM_INFO, TILE_INFO } from '@app/constants/element-descriptions.constants';
import { DEFAULT_TOOLTIP_POSITION, TOOLTIP_DISPLAY_DURATION, TOOLTIP_MARGIN } from '@app/constants/tooltip.constants';
import { TooltipPositionKey } from '@app/enums/tooltip.enum';
import { InfoTooltipData } from '@app/interfaces/element-info.interface';
import { Position } from '@app/interfaces/game.interface';
import { TooltipPosition } from '@app/interfaces/tooltip.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { SelectedTileService } from '@app/services/selected-tile/selected-tile.service';
import { TileType } from '@common/enums/tile.enum';

@Component({
    selector: 'app-tile-info',
    imports: [CommonModule],
    templateUrl: './tile-info.component.html',
    styleUrl: './tile-info.component.scss',
})
export class TileInfoComponent implements OnInit, OnDestroy {
    readonly selectedTileService = inject(SelectedTileService);
    readonly boardStateService = inject(BoardStateService);
    readonly gameStateService = inject(GameStateService);
    readonly gamePlayerService = inject(GamePlayerService);
    readonly destroyRef = inject(DestroyRef);
    readonly injector = inject(Injector);

    readonly tooltipData = signal<InfoTooltipData>({
        visible: false,
        title: '',
        description: '',
        position: null,
    });

    readonly tooltipPosition = signal<TooltipPosition>({ ...DEFAULT_TOOLTIP_POSITION });

    private tooltipTimeoutId: number | null = null;
    private mousePosition = { x: 0, y: 0 };

    @HostListener('document:mousemove', ['$event'])
    onMouseMove(event: MouseEvent): void {
        this.mousePosition = { x: event.clientX, y: event.clientY };
        if (this.tooltipData().visible) {
            this.updateTooltipPosition();
        }
    }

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
                    this.updateTooltipPosition();
                } else {
                    this.hideTooltip();
                }
            });
    }

    private updateTooltipPosition(): void {
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;

        const position: TooltipPosition = {
            [TooltipPositionKey.Top]: 'auto',
            [TooltipPositionKey.Bottom]: 'auto',
            [TooltipPositionKey.Left]: 'auto',
            [TooltipPositionKey.Right]: 'auto',
        };

        if (this.mousePosition.x > windowWidth / 2) {
            position[TooltipPositionKey.Left] = `${TOOLTIP_MARGIN}px`;
        } else {
            position[TooltipPositionKey.Right] = `${TOOLTIP_MARGIN}px`;
        }

        if (this.mousePosition.y > windowHeight / 2) {
            position[TooltipPositionKey.Top] = `${TOOLTIP_MARGIN}px`;
        } else {
            position[TooltipPositionKey.Bottom] = `${TOOLTIP_MARGIN}px`;
        }

        this.tooltipPosition.set(position);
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
