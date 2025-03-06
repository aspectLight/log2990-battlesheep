import { Injectable, OnDestroy, inject } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { GamePlayerService, Player } from '@app/services/gameplay/game-player.service';
import { BaseRendererService } from '@app/services/rendering/element-renderers/base-renderer.service';
import { AVATAR_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { Avatar } from '@app/shared/enums/avatar.enum';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { filter, takeUntil } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AvatarRendererService extends BaseRendererService implements OnDestroy {
    private readonly playerService = inject(GamePlayerService);
    private readonly dirtyPositionsBuffer = new Set<Position>();

    constructor(protected readonly boardService: BoardStateService) {
        super(boardService);
        this.setupPlayerSubscriptions();
    }

    override ngOnDestroy(): void {
        super.ngOnDestroy();
    }

    override initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = 'auto'): void {
        super.initializeCanvas(canvas, zIndex, pointerEvents);
    }

    async update(dirtyRegions: Set<Position> | Position): Promise<void> {
        this.validateInitialization();
        const positions = this.normalizePositions(dirtyRegions);
        if (positions.size === 0) return;
        await this.processPositions(positions);
    }

    private normalizePositions(dirtyRegions: Set<Position> | Position): Set<Position> {
        return dirtyRegions instanceof Set ? dirtyRegions : new Set([dirtyRegions]);
    }

    private async processPositions(positions: Set<Position>): Promise<void> {
        try {
            this.clearPositions(positions);
            const players = await this.getAllPlayers();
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

    private async getAllPlayers(): Promise<Player[]> {
        return new Promise<Player[]>((resolve) => {
            this.playerService.getPlayers().subscribe({
                next: (players) => resolve(players),
                error: () => resolve([]),
            });
        });
    }

    private setupPlayerSubscriptions(): void {
        this.playerService
            .getDirtyPositions()
            .pipe(
                takeUntil(this.destroy$),
                filter(() => this.isInitialized),
            )
            .subscribe((position: Position) => {
                this.addToDirtyBuffer(position);
                this.scheduleBufferUpdate();
            });
    }

    private addToDirtyBuffer(position: Position): void {
        this.dirtyPositionsBuffer.add(position);
    }

    private scheduleBufferUpdate(): void {
        setTimeout(() => {
            if (this.dirtyPositionsBuffer.size > 0) {
                void this.update(new Set(this.dirtyPositionsBuffer));
                this.dirtyPositionsBuffer.clear();
            }
        }, 0);
    }
}
