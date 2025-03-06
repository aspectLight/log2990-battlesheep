import { Injectable, NgZone, effect, inject } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { GamePlayerService, Player } from '@app/services/gameplay/game-player.service';
import { BaseRendererService } from '@app/services/rendering/element-renderers/base-renderer.service';
import { AVATAR_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { Avatar } from '@app/shared/enums/avatar.enum';
import { Position } from '@app/shared/interfaces/common/position.interface';

@Injectable({
    providedIn: 'root',
})
export class AvatarRendererService extends BaseRendererService {
    private readonly playerService = inject(GamePlayerService);
    private readonly ngZone = inject(NgZone);

    constructor(protected override readonly boardService: BoardStateService) {
        super(boardService);
        this.setupPlayerSubscriptions();
    }

    override initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = 'auto'): void {
        super.initializeCanvas(canvas, zIndex, pointerEvents);
    }

    private setupPlayerSubscriptions(): void {
        effect(() => {
            const dirtyPositions = this.playerService.dirtyPositions();
            if (dirtyPositions.size > 0) {
                this.ngZone.runOutsideAngular(async () => {
                    await this.processPositions(dirtyPositions);
                });
            }
        });
    }

    private async processPositions(positions: Set<Position>): Promise<void> {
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
            this.validatePosition(position);
            this.clearCellAtPosition(position);
        }
    }

    private async renderPlayers(players: Player[]): Promise<void> {
        for (const player of players) {
            this.validatePosition(player.position);
            const avatarImage = await this.getAvatarImage(player.avatar);
            this.drawImageAtPosition(player.position, avatarImage);
        }
    }

    private async getAvatarImage(avatarType: Avatar): Promise<HTMLImageElement> {
        const imageUrl = this.getAvatarImageUrl(avatarType);
        return this.imageCache[imageUrl] ?? (await this.loadAndCacheImage(imageUrl));
    }

    private getAvatarImageUrl(avatarType: Avatar): string {
        const imageUrl = AVATAR_IMAGES_PATHS[avatarType];
        if (!imageUrl) {
            throw new Error(`No image found for avatar type: ${avatarType}`);
        }
        return imageUrl;
    }

    private async loadAndCacheImage(imageUrl: string): Promise<HTMLImageElement> {
        const image = await this.loadImage(imageUrl);
        this.imageCache[imageUrl] = image;
        return image;
    }

    private handleRenderError(error: unknown): never {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`Failed to update avatars: ${message}`);
    }
}
