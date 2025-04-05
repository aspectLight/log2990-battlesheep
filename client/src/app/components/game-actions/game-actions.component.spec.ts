// import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
// import { Router } from '@angular/router';
// import { ROUTES } from '@app/constants/routes.constants';
// import { GamePlayerService } from '@app/services/game-player.service';
// import { GameStateService } from '@app/services/game-state.service';
// import { of, throwError } from 'rxjs';
// import { GameActionsComponent } from './game-actions.component';

// describe('GameActionsComponent', () => {
//     let component: GameActionsComponent;
//     let fixture: ComponentFixture<GameActionsComponent>;
//     let gamePlayerServiceSpy: jasmine.SpyObj<GamePlayerService>;
//     let gameStateServiceSpy: jasmine.SpyObj<GameStateService>;
//     let routerSpy: jasmine.SpyObj<Router>;

//     beforeEach(async () => {
//         gamePlayerServiceSpy = jasmine.createSpyObj('GamePlayerService', ['abandonGame', 'endTurn']);
//         gameStateServiceSpy = jasmine.createSpyObj('GameStateService', ['myPlayerId', 'currentPlayerId']);
//         routerSpy = jasmine.createSpyObj('Router', ['navigate']);

//         await TestBed.configureTestingModule({
//             imports: [GameActionsComponent],
//             providers: [
//                 { provide: GamePlayerService, useValue: gamePlayerServiceSpy },
//                 { provide: GameStateService, useValue: gameStateServiceSpy },
//                 { provide: Router, useValue: routerSpy },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(GameActionsComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     describe('abandonGame', () => {
//         it('should call gamePlayerService.abandonGame and navigate to home on success', fakeAsync(() => {
//             gamePlayerServiceSpy.abandonGame.and.returnValue(of({}));
//             routerSpy.navigate.and.returnValue(Promise.resolve(true));

//             component.abandonGame();
//             tick();

//             expect(gamePlayerServiceSpy.abandonGame).toHaveBeenCalled();
//             expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.home]);
//         }));

//         it('should navigate to home on error', fakeAsync(() => {
//             gamePlayerServiceSpy.abandonGame.and.returnValue(throwError(() => new Error('Test error')));
//             routerSpy.navigate.and.returnValue(Promise.resolve(true));

//             component.abandonGame();
//             tick();

//             expect(gamePlayerServiceSpy.abandonGame).toHaveBeenCalled();
//             expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.home]);
//         }));
//     });

//     describe('endTurn', () => {
//         it('should call gamePlayerService.endTurn and not navigate on success', fakeAsync(() => {
//             gamePlayerServiceSpy.endTurn.and.returnValue(of({}));

//             component.endTurn();
//             tick();

//             expect(gamePlayerServiceSpy.endTurn).toHaveBeenCalled();
//             expect(routerSpy.navigate).not.toHaveBeenCalled();
//         }));

//         it('should navigate to home on error', fakeAsync(() => {
//             gamePlayerServiceSpy.endTurn.and.returnValue(throwError(() => new Error('Test error')));
//             routerSpy.navigate.and.returnValue(Promise.resolve(true));

//             component.endTurn();
//             tick();

//             expect(gamePlayerServiceSpy.endTurn).toHaveBeenCalled();
//             expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.home]);
//         }));
//     });

//     describe('isMyTurn', () => {
//         it('should return true when current player is the user', () => {
//             const playerId = 'player123';
//             gameStateServiceSpy.myPlayerId.and.returnValue(playerId);
//             gameStateServiceSpy.currentPlayerId.and.returnValue(playerId);

//             const result = component.isMyTurn();

//             expect(result).toBeTrue();
//             expect(gameStateServiceSpy.myPlayerId).toHaveBeenCalled();
//             expect(gameStateServiceSpy.currentPlayerId).toHaveBeenCalled();
//         });

//         it('should return false when current player is not the user', () => {
//             gameStateServiceSpy.myPlayerId.and.returnValue('player123');
//             gameStateServiceSpy.currentPlayerId.and.returnValue('otherPlayer456');

//             const result = component.isMyTurn();

//             expect(result).toBeFalse();
//         });

//         it('should return false when myPlayerId is null', () => {
//             gameStateServiceSpy.myPlayerId.and.returnValue(null);
//             gameStateServiceSpy.currentPlayerId.and.returnValue('otherPlayer456');

//             const result = component.isMyTurn();

//             expect(result).toBeFalse();
//         });
//     });

//     describe('private methods', () => {
//         it('should handle game action with navigation on success when navigateOnSuccess is true', fakeAsync(() => {
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn<any>(component, 'handleGameAction').and.callThrough();
//             gamePlayerServiceSpy.abandonGame.and.returnValue(of({}));
//             routerSpy.navigate.and.returnValue(Promise.resolve(true));

//             component.abandonGame();
//             tick();

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((component as any).handleGameAction).toHaveBeenCalled();
//             expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.home]);
//         }));

//         it('should handle game action without navigation on success when navigateOnSuccess is false', fakeAsync(() => {
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn<any>(component, 'handleGameAction').and.callThrough();
//             gamePlayerServiceSpy.endTurn.and.returnValue(of({}));

//             component.endTurn();
//             tick();

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((component as any).handleGameAction).toHaveBeenCalled();
//             expect(routerSpy.navigate).not.toHaveBeenCalled();
//         }));

//         it('should call navigateToHome method', fakeAsync(() => {
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn<any>(component, 'navigateToHome').and.callThrough();
//             routerSpy.navigate.and.returnValue(Promise.resolve(true));

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (component as any).navigateToHome();
//             tick();

//             expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.home]);
//         }));
//     });
// });
