/* eslint-disable @typescript-eslint/no-explicit-any */
/* import { provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { GAME_ACTION_NOTIFICATIONS } from '@app/constants/notification.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { NotificationService } from '@app/services/notification/notification.service';
import { of, throwError } from 'rxjs';
import { GameActionsComponent } from './game-actions.component';

fdescribe('GameActionsComponent', () => {
    let component: GameActionsComponent;
    let fixture: ComponentFixture<GameActionsComponent>;
    let gamePlayerServiceSpy: jasmine.SpyObj<GamePlayerService>;
    let gameStateServiceSpy: jasmine.SpyObj<GameStateService>;
    let notificationServiceSpy: jasmine.SpyObj<NotificationService>;
    let routerSpy: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        gamePlayerServiceSpy = jasmine.createSpyObj('GamePlayerService', ['abandonGame', 'endTurn']);
        gameStateServiceSpy = jasmine.createSpyObj('GameStateService', [], {
            myPlayerId: signal(null),
            currentPlayerId: signal(null),
        });
        notificationServiceSpy = jasmine.createSpyObj('NotificationService', ['showConfirmation', 'showNotification', 'clearNotification']);
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);

        await TestBed.configureTestingModule({
            imports: [GameActionsComponent],
            providers: [
                { provide: GamePlayerService, useValue: gamePlayerServiceSpy },
                { provide: GameStateService, useValue: gameStateServiceSpy },
                { provide: NotificationService, useValue: notificationServiceSpy },
                { provide: Router, useValue: routerSpy },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GameActionsComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('abandonGame', () => {
        it('should show confirmation dialog with appropriate config', fakeAsync(() => {
            component.abandonGame();
            tick();

            expect(notificationServiceSpy.showConfirmation).toHaveBeenCalledWith(GAME_ACTION_NOTIFICATIONS.confirmAbandon, jasmine.any(Function));
        }));

        it('should call gamePlayerService.abandonGame and navigate to home on confirmation', fakeAsync(() => {
            gamePlayerServiceSpy.abandonGame.and.returnValue(of({}));
            routerSpy.navigate.and.returnValue(Promise.resolve(true));

            // Capture the callback function
            notificationServiceSpy.showConfirmation.and.callFake((notification, onConfirm) => {
                onConfirm();
            });

            component.abandonGame();
            tick();

            expect(gamePlayerServiceSpy.abandonGame).toHaveBeenCalled();
            expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.home]);
        }));

        it('should navigate to home on error during abandon game', fakeAsync(() => {
            gamePlayerServiceSpy.abandonGame.and.returnValue(throwError(() => new Error('Test error')));
            routerSpy.navigate.and.returnValue(Promise.resolve(true));

            // Capture the callback function
            notificationServiceSpy.showConfirmation.and.callFake((notification, onConfirm) => {
                onConfirm();
            });

            component.abandonGame();
            tick();

            expect(gamePlayerServiceSpy.abandonGame).toHaveBeenCalled();
            expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.home]);
        }));
    });

    describe('endTurn', () => {
        it('should call gamePlayerService.endTurn and not navigate on success', fakeAsync(() => {
            gamePlayerServiceSpy.endTurn.and.returnValue(of({}));

            component.endTurn();
            tick();

            expect(gamePlayerServiceSpy.endTurn).toHaveBeenCalled();
            expect(routerSpy.navigate).not.toHaveBeenCalled();
        }));

        it('should navigate to home on error', fakeAsync(() => {
            gamePlayerServiceSpy.endTurn.and.returnValue(throwError(() => new Error('Test error')));
            routerSpy.navigate.and.returnValue(Promise.resolve(true));

            component.endTurn();
            tick();

            expect(gamePlayerServiceSpy.endTurn).toHaveBeenCalled();
            expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.home]);
        }));
    });

    describe('isMyTurn', () => {
        it('should return true when current player is the user', () => {
            const playerId = 'player123';
            (gameStateServiceSpy.myPlayerId as any).set(playerId);
            (gameStateServiceSpy.currentPlayerId as any).set(playerId);
            fixture.detectChanges();

            const result = component.isMyTurn();

            expect(result).toBeTrue();
        });

        it('should return false when current player is not the user', () => {
            (gameStateServiceSpy.myPlayerId as any).set('player123');
            (gameStateServiceSpy.currentPlayerId as any).set('otherPlayer456');
            fixture.detectChanges();

            const result = component.isMyTurn();

            expect(result).toBeFalse();
        });

        it('should return false when myPlayerId is null', () => {
            (gameStateServiceSpy.myPlayerId as any).set(null);
            (gameStateServiceSpy.currentPlayerId as any).set('otherPlayer456');
            fixture.detectChanges();

            const result = component.isMyTurn();

            expect(result).toBeFalse();
        });
    });

    describe('private methods', () => {
        it('should handle game action with navigation on success when navigateOnSuccess is true', fakeAsync(() => {
            spyOn(component as any, 'handleGameAction').and.callThrough();
            gamePlayerServiceSpy.abandonGame.and.returnValue(of({}));
            routerSpy.navigate.and.returnValue(Promise.resolve(true));

            // Capture the callback function
            notificationServiceSpy.showConfirmation.and.callFake((notification, onConfirm) => {
                onConfirm();
            });

            component.abandonGame();
            tick();

            expect((component as any).handleGameAction).toHaveBeenCalled();
            expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.home]);
        }));

        it('should handle game action without navigation on success when navigateOnSuccess is false', fakeAsync(() => {
            spyOn(component as any, 'handleGameAction').and.callThrough();
            gamePlayerServiceSpy.endTurn.and.returnValue(of({}));

            component.endTurn();
            tick();

            expect((component as any).handleGameAction).toHaveBeenCalled();
            expect(routerSpy.navigate).not.toHaveBeenCalled();
        }));

        it('should call navigateToHome method', fakeAsync(() => {
            spyOn(component as any, 'navigateToHome').and.callThrough();
            routerSpy.navigate.and.returnValue(Promise.resolve(true));

            (component as any).navigateToHome();
            tick();

            expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.home]);
        }));
    });

    describe('UI interaction', () => {
        it("should disable end turn button when it is not the player's turn", () => {
            (gameStateServiceSpy.myPlayerId as any).set('player123');
            (gameStateServiceSpy.currentPlayerId as any).set('otherPlayer456');
            fixture.detectChanges();

            const endTurnButton = fixture.nativeElement.querySelector('.end-turn-button');
            expect(endTurnButton.disabled).toBeTrue();
        });

        it("should enable end turn button when it is the player's turn", () => {
            const playerId = 'player123';
            (gameStateServiceSpy.myPlayerId as any).set(playerId);
            (gameStateServiceSpy.currentPlayerId as any).set(playerId);
            fixture.detectChanges();

            const endTurnButton = fixture.nativeElement.querySelector('.end-turn-button');
            expect(endTurnButton.disabled).toBeFalse();
        });

        it('should call abandonGame when abandon button is clicked', () => {
            spyOn(component, 'abandonGame');

            const abandonButton = fixture.nativeElement.querySelector('.abandon-button');
            abandonButton.click();

            expect(component.abandonGame).toHaveBeenCalled();
        });

        it('should call endTurn when end turn button is clicked', () => {
            const playerId = 'player123';
            (gameStateServiceSpy.myPlayerId as any).set(playerId);
            (gameStateServiceSpy.currentPlayerId as any).set(playerId);
            fixture.detectChanges();

            spyOn(component, 'endTurn');

            const endTurnButton = fixture.nativeElement.querySelector('.end-turn-button');
            endTurnButton.click();

            expect(component.endTurn).toHaveBeenCalled();
        });
    });
});
*/
