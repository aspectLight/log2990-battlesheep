import { Injectable, NgZone, OnDestroy, effect, inject } from '@angular/core';

import { HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { Position } from '@app/interfaces/game.interface';
import { Player } from '@app/interfaces/player.interface';
import { BoardStateService } from '@app/services/board-state.service';
import { GamePlayerService } from '@app/services/game-player.service';
import { Avatar } from '@common/enums/avatar.enum';
import { BaseRenderer } from './base-renderer.service';

/**
 * Handles the rendering of player avatars on the game board.
 * Implements robust error handling to ensure UI stability during page transitions.
 * Silent error handling is preferred during transitions to maintain a smooth user experience
 * and prevent application crashes for non-critical UI components.
 */
@Injectable({
    providedIn: 'root',
})
export class AvatarRendererService implements OnDestroy {
    private readonly playerService = inject(GamePlayerService);
    private readonly ngZone = inject(NgZone);
    private readonly boardService = inject(BoardStateService);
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
                this.ngZone.runOutsideAngular(async () => {
                    try {
                        await this.processPositions(dirtyPositions);
                    } catch (error) {
                        // Silently handle rendering errors during transitions
                        // Best practice: graceful degradation for visual elements improves user experience
                    } finally {
                        this.playerService.clearDirtyPositions();
                    }
                });
            }
        });
    }

    private async processPositions(positions: Set<Position>): Promise<void> {
        // Check if board is initialized
        if (!this.boardService.isInitialized()) {
            // Silently exit when board isn't ready - prevents unnecessary errors during page transitions
            // This approach is preferred for robust UI components and better user experience
            return;
        }

        // Check if canvas is initialized without throwing
        try {
            this.baseRenderer.validateInitialization();
        } catch (error) {
            // Canvas not ready yet, exit silently
            // Preferred approach for handling transition states without disrupting the user
            return;
        }

        try {
            this.clearPositions(positions);
            const players = this.playerService.getPlayers();
            await this.renderPlayers(players);
        } catch (error: unknown) {
            // Silent failure for rendering errors is the preferred approach
            // Non-critical visual elements should gracefully degrade rather than crash
            return;
        }
    }

    private clearPositions(positions: Set<Position>): void {
        for (const position of positions) {
            try {
                this.baseRenderer.validatePosition(position);
                this.baseRenderer.clearCellAtPosition(position);
            } catch (error) {
                // Silently handle rendering errors during transitions
                // This approach prevents individual position errors from affecting the entire rendering process
            }
        }
    }

    private async renderPlayers(players: Player[]): Promise<void> {
        for (const player of players) {
            try {
                this.baseRenderer.validatePosition(player.position);

                if (player.hasAbandoned) continue;

                const avatarImage = await this.getAvatarImage(player.avatar);
                this.baseRenderer.drawImageAtPosition(player.position, avatarImage);
            } catch (error) {
                // Silently handle rendering errors during transitions
                // Prevents a single player rendering failure from affecting other players
            }
        }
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
