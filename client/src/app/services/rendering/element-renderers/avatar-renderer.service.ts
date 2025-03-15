import { Injectable, NgZone, OnDestroy, effect, inject } from '@angular/core';

import { HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { Position } from '@app/interfaces/game.interface';
import { Player } from '@app/interfaces/player.interface';
import { BoardStateService } from '@app/services/board-state.service';
import { GamePlayerService } from '@app/services/game-player.service';
import { Avatar } from '@common/enums/avatar.enum';
import { BaseRenderer } from './base-renderer.service';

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
                    } finally {
                        this.playerService.clearDirtyPositions();
                    }
                });
            }
        });
    }

    private async processPositions(positions: Set<Position>): Promise<void> {
        this.baseRenderer.validateInitialization();

        try {
            this.clearPositions(positions);
            const players = this.playerService.getPlayers();
            await this.renderPlayers(players);
        } catch (error: unknown) {
            this.handleRenderError(error);
        }
    }

    private clearPositions(positions: Set<Position>): void {
        for (const position of positions) {
            this.baseRenderer.validatePosition(position);
            this.baseRenderer.clearCellAtPosition(position);
        }
    }

    private async renderPlayers(players: Player[]): Promise<void> {
        for (const player of players) {
            this.baseRenderer.validatePosition(player.position);

            if (player.hasAbandoned) continue;

            const avatarImage = await this.getAvatarImage(player.avatar);
            this.baseRenderer.drawImageAtPosition(player.position, avatarImage);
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

    private handleRenderError(error: unknown): never {
        const message = error instanceof Error ? error.message : JSON.stringify(error, null, 2);
        throw new Error(`Failed to update avatars: ${message}`);
    }
}
