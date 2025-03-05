import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { BaseRendererService } from '@app/services/rendering/element-renderers/base-renderer.service';
import { AVATAR_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { AnimationState, AVATAR_MOVEMENT_DELAY, AvatarRenderOptions, DEFAULT_AVATAR_RENDER_OPTIONS } from '@app/shared/constants/canvas-constants';
import { Avatar } from '@app/shared/enums/avatar.enum';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { animationFrameScheduler, BehaviorSubject, interval, merge, Observable, Subject, Subscription, throwError } from 'rxjs';
import { finalize, map, takeUntil, takeWhile, tap } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class AvatarRendererService extends BaseRendererService implements OnDestroy {
    private readonly animationState$ = new BehaviorSubject<AnimationState | null>(null);
    private readonly cancelAnimation$ = new Subject<void>();
    private animationSubscription?: Subscription;

    constructor(
        protected readonly boardService: BoardStateService,
        private readonly ngZone: NgZone,
    ) {
        super(boardService);
    }

    override ngOnDestroy(): void {
        this.cancelAnimation$.next();
        this.cancelAnimation$.complete();
        this.animationState$.complete();

        if (this.animationSubscription) {
            this.animationSubscription.unsubscribe();
        }

        super.ngOnDestroy();
    }

    async animateAvatarMovement(positions: Position[], avatarType: Avatar): Promise<void> {
        this.validateInitialization();

        if (positions.length === 0) {
            return;
        }

        this.cancelAnimation$.next();

        try {
            positions.forEach((position) => this.validatePosition(position));

            const imageUrl = AVATAR_IMAGES_PATHS[avatarType];
            if (!imageUrl) {
                throw new Error(`No image found for avatar type: ${avatarType}`);
            }

            let avatarImage = this.imageCache[imageUrl];
            if (!avatarImage) {
                avatarImage = await this.loadImage(imageUrl);
                this.imageCache[imageUrl] = avatarImage;
            }

            const animationState: AnimationState = {
                positions,
                currentIndex: 0,
                avatarType,
                imageUrl,
                image: avatarImage,
            };

            this.animationState$.next(animationState);

            return this.runAnimation();
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to animate avatar movement: ${message}`);
        }
    }

    async drawAvatar(position: Position, avatarType: Avatar, options: AvatarRenderOptions = DEFAULT_AVATAR_RENDER_OPTIONS): Promise<void> {
        this.validateInitialization();
        this.validatePosition(position);

        try {
            const imageUrl = AVATAR_IMAGES_PATHS[avatarType];
            if (!imageUrl) {
                throw new Error(`No image found for avatar type: ${avatarType}`);
            }

            let avatarImage = this.imageCache[imageUrl];
            if (!avatarImage) {
                avatarImage = await this.loadImage(imageUrl);
                this.imageCache[imageUrl] = avatarImage;
            }

            if (options.clearBeforeDraw) {
                this.clearCanvas();
            }

            this.drawImageAtPosition(position, avatarImage);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to draw avatar: ${message}`);
        }
    }

    private async runAnimation(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            if (this.animationSubscription) {
                this.animationSubscription.unsubscribe();
            }

            this.ngZone.runOutsideAngular(() => {
                this.animationSubscription = this.createAnimationObservable()
                    .pipe(
                        takeUntil(merge(this.cancelAnimation$, this.destroy$)),
                        finalize(() => resolve()),
                    )
                    .subscribe({
                        error: (err) => {
                            const wrappedError = err instanceof Error ? err : new Error(String(err));
                            reject(wrappedError);
                        },
                    });
            });
        });
    }

    private createAnimationObservable(): Observable<void> {
        const state = this.animationState$.getValue();
        if (!state) {
            return throwError(() => new Error('No animation state available'));
        }

        return interval(AVATAR_MOVEMENT_DELAY, animationFrameScheduler).pipe(
            takeWhile(() => {
                const currentState = this.animationState$.getValue();
                return !!currentState && currentState.currentIndex < currentState.positions.length;
            }),
            map(() => {
                const currentState = this.animationState$.getValue();
                if (!currentState) {
                    throw new Error('Animation state lost during animation');
                }
                return currentState;
            }),
            tap((currentState) => {
                const position = currentState.positions[currentState.currentIndex];
                this.clearCanvas();
                this.drawImageAtPosition(position, currentState.image);

                this.animationState$.next({
                    ...currentState,
                    currentIndex: currentState.currentIndex + 1,
                });
            }),
            map(() => undefined),
        );
    }
}
