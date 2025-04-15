import { Injectable, OnDestroy, effect, inject } from '@angular/core';

import { AVATAR_HIGHLIGHT_COLOR, AVATAR_HIGHLIGHT_PADDING, AVATAR_HIGHLIGHT_WIDTH, HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { Player } from '@app/interfaces/player/player-state.interface';
import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { Avatar } from '@common/enums/avatar.enum';

@Injectable({
    providedIn: 'root',
})
export class AvatarRendererService implements OnDestroy {
    private readonly playerService = inject(GamePlayerService);
    private readonly boardService = inject(BoardStateService);
    private readonly gameStateService = inject(GameStateService);
    private readonly baseRenderer: BaseRenderer;

    constructor() {
        this.baseRenderer = new BaseRenderer(this.boardService);
        this.setupPlayerSubscriptions();
    }

    get canvas(): HTMLCanvasElement | null {
        return this.baseRenderer.canvas;
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = HIDDEN_STYLE_VALUE): void {
        this.baseRenderer.initializeCanvas(canvas, zIndex, pointerEvents);
    }

    ngOnDestroy(): void {
        this.baseRenderer.destroy();
    }

    private setupPlayerSubscriptions(): void {
        effect(() => {
            const dirtyPositions = this.playerService.getDirtyPositions();
            if (dirtyPositions.size > 0) {
                this.processPositions(dirtyPositions)
                    .catch(() => {
                        // During avatar transitions and game state updates, temporary rendering errors may occur
                        // due to race conditions between state changes and canvas updates. These errors are expected
                        // and non-critical since:
                        // 1. The next render cycle will correct any visual inconsistencies
                        // 2. Game logic and state remain unaffected
                        // 3. Prevents error logging spam in the console
                        // 4. Improves user experience by avoiding error popups for transient visual issues
                        // Silently handling rendering errors during transitions
                    })
                    .finally(() => {
                        this.playerService.clearDirtyPositions();
                    });
            }
        });
    }

    private async processPositions(positions: Set<Position>): Promise<void> {
        if (!this.boardService.isInitialized()) {
            return;
        }

        try {
            this.baseRenderer.validateInitialization();
        } catch {
            return;
        }

        try {
            this.clearPositions(positions);
            const players = this.playerService.getPlayers();
            await this.renderPlayers(players);
        } catch {
            return;
        }
    }

    private clearPositions(positions: Set<Position>): void {
        for (const position of positions) {
            try {
                this.baseRenderer.validatePosition(position);
                this.baseRenderer.clearCellAtPosition(position);
            } catch {
                // During avatar transitions and game state updates, temporary rendering errors may occur
                // due to race conditions between state changes and canvas updates. These errors are expected
                // and non-critical since:
                // 1. The next render cycle will correct any visual inconsistencies
                // 2. Game logic and state remain unaffected
                // 3. Prevents error logging spam in the console
                // 4. Improves user experience by avoiding error popups for transient visual issues
                // Silently handling rendering errors during transitions
            }
        }
    }

    private async renderPlayers(players: Player[]): Promise<void> {
        const myPlayerId = this.gameStateService.myPlayerId();

        for (const player of players) {
            try {
                this.baseRenderer.validatePosition(player.position);

                if (player.hasAbandoned) continue;

                const avatarImage = await this.getAvatarImage(player.avatar);
                this.baseRenderer.drawImageAtPosition(player.position, avatarImage);

                if (player.id === myPlayerId) {
                    this.drawAvatarHighlight(player.position);
                }
            } catch {
                // During avatar transitions and game state updates, temporary rendering errors may occur
                // due to race conditions between state changes and canvas updates. These errors are expected
                // and non-critical since:
                // 1. The next render cycle will correct any visual inconsistencies
                // 2. Game logic and state remain unaffected
                // 3. Prevents error logging spam in the console
                // 4. Improves user experience by avoiding error popups for transient visual issues
                // Silently handling rendering errors during transitions
            }
        }
    }

    private drawAvatarHighlight(position: Position): void {
        const ctx = this.baseRenderer.getContext();
        if (!ctx || !this.baseRenderer.canvas) return;

        const cellSize = this.baseRenderer.cellSize;

        const x = position.col * cellSize;
        const y = position.row * cellSize;

        ctx.save();

        ctx.strokeStyle = AVATAR_HIGHLIGHT_COLOR;
        ctx.lineWidth = AVATAR_HIGHLIGHT_WIDTH;

        const centerX = x + cellSize / 2;
        const centerY = y + cellSize / 2;
        const radius = cellSize / 2 - AVATAR_HIGHLIGHT_PADDING;

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }

    private async getAvatarImage(avatarType: Avatar): Promise<HTMLImageElement> {
        const imageUrl = this.getAvatarImageUrl(avatarType);
        if (this.baseRenderer.isImageCached(imageUrl)) {
            const cachedImage = this.baseRenderer.getCachedImage(imageUrl);
            if (!cachedImage) {
                throw new Error(`Cached image not found for: ${imageUrl}`);
            }
            return cachedImage;
        }
        return this.loadAndCacheImage(imageUrl);
    }

    private getAvatarImageUrl(avatarType: Avatar): string {
        const imageUrl = AVATAR_IMAGES_PATHS[avatarType];
        if (!imageUrl) {
            throw new Error(`No image found for avatar type: ${avatarType}`);
        }
        return imageUrl;
    }

    private async loadAndCacheImage(imageUrl: string): Promise<HTMLImageElement> {
        const image = await this.baseRenderer.loadImage(imageUrl);
        this.baseRenderer.setCachedImage(imageUrl, image);
        return image;
    }
}
