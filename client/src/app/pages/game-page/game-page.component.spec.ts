// import { NO_ERRORS_SCHEMA, provideZoneChangeDetection } from '@angular/core';
// import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
// import { ActivatedRoute, Router } from '@angular/router';
// import { GAME_DISCONNECTED_MESSAGES } from '@app/constants/game-session.constants';
// import { GAME_END_NAVIGATION_DELAY, GAME_MESSAGES } from '@app/constants/game-state.constants';
// import { WARNING_NOTIFICATION_CONFIG } from '@app/constants/notification.constants';
// import { ROUTES } from '@app/constants/routes.constants';
// import { GameCleanupService } from '@app/services/game-cleanup/game-cleanup.service';
// import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
// import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
// import { NotificationNavigationService } from '@app/services/notification-navigation/notification-navigation.service';
// import { NotificationService } from '@app/services/notification/notification.service';
// import { SocketClientService } from '@app/services/socket-client/socket-client.service';
// import { GameEndReason } from '@common/dtos/game-event.dto';
// import { Subject, of } from 'rxjs';
// import { GamePageComponent } from './game-page.component';

// describe('GamePageComponent', () => {
//     let component: GamePageComponent;
//     let fixture: ComponentFixture<GamePageComponent>;
//     let mockGameStateSocket: jasmine.SpyObj<GameStateSocketService>;
//     let mockSocketClient: jasmine.SpyObj<SocketClientService>;
//     let mockNotificationService: jasmine.SpyObj<NotificationService>;
//     let mockNotificationNavigationService: jasmine.SpyObj<NotificationNavigationService>;
//     let mockGameCleanupService: jasmine.SpyObj<GameCleanupService>;
//     let mockGameInitSocket: jasmine.SpyObj<GameInitializationSocketService>;
//     let mockRouter: jasmine.SpyObj<Router>;
//     let mockActivatedRoute: { params: Subject<{ channelId?: string }> };
//     let socketIdSubject: Subject<string>;
//     let gameEndedSubject: Subject<{ channelId: string; winnerId: string; reason: GameEndReason }>;

//     beforeEach(() => {
//         socketIdSubject = new Subject<string>();
//         gameEndedSubject = new Subject<{ channelId: string; winnerId: string; reason: GameEndReason }>();
//         const paramsSubject = new Subject<{ channelId?: string }>();

//         mockGameStateSocket = jasmine.createSpyObj('GameStateSocketService', ['onGameEnded']);
//         mockSocketClient = jasmine.createSpyObj('SocketClientService', [
//             'getSocketId$',
//             'joinRoom',
//             'registerPlayerWithRoom',
//             'disconnect',
//             'connect',
//             'on',
//         ]);
//         mockNotificationService = jasmine.createSpyObj('NotificationService', ['showNotification']);
//         mockNotificationNavigationService = jasmine.createSpyObj('NotificationNavigationService', ['showWarningAndNavigate']);
//         mockGameCleanupService = jasmine.createSpyObj('GameCleanupService', ['cleanupGameState']);
//         mockGameInitSocket = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized', 'reset']);
//         mockRouter = jasmine.createSpyObj('Router', ['navigate']);
//         mockActivatedRoute = {
//             params: paramsSubject,
//         };

//         mockSocketClient.getSocketId$.and.returnValue(socketIdSubject);
//         mockGameStateSocket.onGameEnded.and.returnValue(gameEndedSubject);
//         mockGameInitSocket.onGameInitialized.and.returnValue(of({ success: true, sessionId: 'test-session' }));

//         TestBed.configureTestingModule({
//             imports: [GamePageComponent],
//             providers: [
//                 { provide: GameStateSocketService, useValue: mockGameStateSocket },
//                 { provide: SocketClientService, useValue: mockSocketClient },
//                 { provide: NotificationService, useValue: mockNotificationService },
//                 { provide: NotificationNavigationService, useValue: mockNotificationNavigationService },
//                 { provide: GameCleanupService, useValue: mockGameCleanupService },
//                 { provide: Router, useValue: mockRouter },
//                 { provide: ActivatedRoute, useValue: mockActivatedRoute },
//                 { provide: GameInitializationSocketService, useValue: mockGameInitSocket },
//                 provideZoneChangeDetection({ eventCoalescing: false }),
//             ],
//             schemas: [NO_ERRORS_SCHEMA],
//         });

//         fixture = TestBed.createComponent(GamePageComponent);
//         component = fixture.componentInstance;

//         // Clear any previous session storage
//         sessionStorage.clear();
//     });

//     afterEach(() => {
//         sessionStorage.clear();
//     });

//     it('should create', () => {
//         fixture.detectChanges();
//         expect(component).toBeTruthy();
//     });

//     describe('Initialization and Cleanup', () => {
//         it('should check for refresh flag on init', () => {
//             // Set refresh flag
//             sessionStorage.setItem('gamePageRefreshFlag', 'true');

//             fixture.detectChanges();

//             expect(mockNotificationNavigationService.showWarningAndNavigate).toHaveBeenCalledWith(
//                 GAME_DISCONNECTED_MESSAGES.title,
//                 GAME_DISCONNECTED_MESSAGES.message,
//                 ROUTES.home,
//             );
//             expect(sessionStorage.getItem('gamePageRefreshFlag')).toBeNull();
//             expect(mockSocketClient.disconnect).toHaveBeenCalled();
//             expect(mockGameCleanupService.cleanupGameState).toHaveBeenCalled();
//         });

//         it('should not redirect to home if no refresh flag is set', () => {
//             fixture.detectChanges();

//             expect(mockNotificationNavigationService.showWarningAndNavigate).not.toHaveBeenCalled();
//             expect(mockSocketClient.disconnect).not.toHaveBeenCalled();
//         });

//         it('should clean up on destroy', () => {
//             fixture.detectChanges();
//             component.ngOnDestroy();

//             expect(mockSocketClient.disconnect).toHaveBeenCalled();
//             expect(mockGameCleanupService.cleanupGameState).toHaveBeenCalled();
//         });

//         it('should set refresh flag on window unload', () => {
//             component.handleBeforeUnload();

//             expect(sessionStorage.getItem('gamePageRefreshFlag')).toBe('true');
//             expect(mockSocketClient.disconnect).toHaveBeenCalled();
//         });
//     });

//     describe('Socket Id Subscription', () => {
//         it('should join game room when socket ID and channel ID are available', () => {
//             const channelId = 'test-channel';
//             const socketId = 'test-socket';

//             fixture.detectChanges();

//             // Emit route params
//             mockActivatedRoute.params.next({ channelId });

//             // Emit socket ID
//             socketIdSubject.next(socketId);

//             expect(mockSocketClient.joinRoom).toHaveBeenCalledWith(channelId);
//             expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith(channelId, socketId);
//         });

//         it('should not join game room if socket ID is missing', () => {
//             const channelId = 'test-channel';

//             fixture.detectChanges();

//             // Emit route params without socket ID
//             mockActivatedRoute.params.next({ channelId });

//             expect(mockSocketClient.joinRoom).not.toHaveBeenCalled();
//             expect(mockSocketClient.registerPlayerWithRoom).not.toHaveBeenCalled();
//         });

//         it('should not join game room if channel ID is missing', () => {
//             const socketId = 'test-socket';

//             fixture.detectChanges();

//             // Emit socket ID without channel ID
//             socketIdSubject.next(socketId);

//             expect(mockSocketClient.joinRoom).not.toHaveBeenCalled();
//             expect(mockSocketClient.registerPlayerWithRoom).not.toHaveBeenCalled();
//         });

//         it('should handle channel ID from route if socket ID already exists', () => {
//             const channelId = 'test-channel';
//             const socketId = 'test-socket';

//             // First set socket ID
//             socketIdSubject.next(socketId);

//             fixture.detectChanges();

//             // Then emit route params
//             mockActivatedRoute.params.next({ channelId });

//             expect(mockSocketClient.joinRoom).toHaveBeenCalledWith(channelId);
//             expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith(channelId, socketId);
//         });

//         it('should handle socket ID if channel ID already exists', () => {
//             const channelId = 'test-channel';
//             const socketId = 'test-socket';

//             // First emit route params
//             mockActivatedRoute.params.next({ channelId });

//             fixture.detectChanges();

//             // Then set socket ID
//             socketIdSubject.next(socketId);

//             expect(mockSocketClient.joinRoom).toHaveBeenCalledWith(channelId);
//             expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith(channelId, socketId);
//         });
//     });

//     describe('Game End Handling', () => {
//         it('should show victory notification when game ends and player is winner', fakeAsync(() => {
//             const socketId = 'test-socket';
//             const channelId = 'test-channel';
//             const reason = GameEndReason.Completed;

//             fixture.detectChanges();

//             // Setup socket and channel IDs
//             socketIdSubject.next(socketId);
//             mockActivatedRoute.params.next({ channelId });

//             // Emit game ended event with player as winner
//             gameEndedSubject.next({ channelId, winnerId: socketId, reason });

//             expect(mockNotificationService.showNotification).toHaveBeenCalledWith({
//                 ...WARNING_NOTIFICATION_CONFIG,
//                 title: GAME_MESSAGES.titles.victory,
//                 message: GAME_MESSAGES.winner[reason],
//             });

//             expect(mockGameCleanupService.cleanupGameState).toHaveBeenCalled();

//             // Fast-forward time to test setTimeout
//             tick(GAME_END_NAVIGATION_DELAY);

//             expect(mockRouter.navigate).toHaveBeenCalledWith([ROUTES.home]);
//         }));

//         it('should show game over notification when game ends and player is not winner', fakeAsync(() => {
//             const socketId = 'test-socket';
//             const channelId = 'test-channel';
//             const reason = GameEndReason.DefaultWin;
//             const winnerSocketId = 'other-player';

//             fixture.detectChanges();

//             // Setup socket and channel IDs
//             socketIdSubject.next(socketId);
//             mockActivatedRoute.params.next({ channelId });

//             // Emit game ended event with other player as winner
//             gameEndedSubject.next({ channelId, winnerId: winnerSocketId, reason });

//             expect(mockNotificationService.showNotification).toHaveBeenCalledWith({
//                 ...WARNING_NOTIFICATION_CONFIG,
//                 title: GAME_MESSAGES.titles.gameOver,
//                 message: GAME_MESSAGES.gameEnd[reason],
//             });

//             expect(mockGameCleanupService.cleanupGameState).toHaveBeenCalled();

//             // Fast-forward time to test setTimeout
//             tick(GAME_END_NAVIGATION_DELAY);

//             expect(mockRouter.navigate).toHaveBeenCalledWith([ROUTES.home]);
//         }));

//         it('should use default message if specific reason message is not defined (winner case)', fakeAsync(() => {
//             const socketId = 'test-socket';
//             const channelId = 'test-channel';
//             const reason = 'UNDEFINED_REASON' as GameEndReason;

//             fixture.detectChanges();

//             // Setup socket and channel IDs
//             socketIdSubject.next(socketId);
//             mockActivatedRoute.params.next({ channelId });

//             // Emit game ended event with player as winner
//             gameEndedSubject.next({ channelId, winnerId: socketId, reason });

//             expect(mockNotificationService.showNotification).toHaveBeenCalledWith({
//                 ...WARNING_NOTIFICATION_CONFIG,
//                 title: GAME_MESSAGES.titles.victory,
//                 message: GAME_MESSAGES.winner.default,
//             });

//             // Fast-forward time to test setTimeout
//             tick(GAME_END_NAVIGATION_DELAY);
//         }));

//         it('should use default message if specific reason message is not defined (non-winner case)', fakeAsync(() => {
//             const socketId = 'test-socket';
//             const channelId = 'test-channel';
//             const reason = 'UNDEFINED_REASON' as GameEndReason;
//             const winnerSocketId = 'other-player';

//             fixture.detectChanges();

//             // Setup socket and channel IDs
//             socketIdSubject.next(socketId);
//             mockActivatedRoute.params.next({ channelId });

//             // Emit game ended event with other player as winner
//             gameEndedSubject.next({ channelId, winnerId: winnerSocketId, reason });

//             expect(mockNotificationService.showNotification).toHaveBeenCalledWith({
//                 ...WARNING_NOTIFICATION_CONFIG,
//                 title: GAME_MESSAGES.titles.gameOver,
//                 message: GAME_MESSAGES.gameEnd.default,
//             });

//             // Fast-forward time to test setTimeout
//             tick(GAME_END_NAVIGATION_DELAY);
//         }));

//         it('should remove refresh flag when game ends', () => {
//             const socketId = 'test-socket';
//             const channelId = 'test-channel';
//             const reason = GameEndReason.Completed;

//             // Set the refresh flag before ending the game
//             sessionStorage.setItem('gamePageRefreshFlag', 'true');

//             fixture.detectChanges();

//             // Setup socket and channel IDs
//             socketIdSubject.next(socketId);
//             mockActivatedRoute.params.next({ channelId });

//             // Emit game ended event
//             gameEndedSubject.next({ channelId, winnerId: socketId, reason });

//             // Refresh flag should be removed
//             expect(sessionStorage.getItem('gamePageRefreshFlag')).toBeNull();
//         });
//     });

//     describe('Private Method Tests', () => {
//         it('should call leaveGameRoom when calling redirectToHomeOnRefresh through checkForRefresh', () => {
//             // Set up spy on private method using any type
//             const leaveGameRoomSpy = spyOn<any>(component, 'leaveGameRoom');

//             // Set refresh flag
//             sessionStorage.setItem('gamePageRefreshFlag', 'true');

//             fixture.detectChanges();

//             expect(leaveGameRoomSpy).toHaveBeenCalled();
//             expect(mockGameCleanupService.cleanupGameState).toHaveBeenCalled();
//             expect(mockNotificationNavigationService.showWarningAndNavigate).toHaveBeenCalledWith(
//                 GAME_DISCONNECTED_MESSAGES.title,
//                 GAME_DISCONNECTED_MESSAGES.message,
//                 ROUTES.home,
//             );
//         });

//         it('should not call leaveGameRoom if myId is missing when calling redirectToHomeOnRefresh', () => {
//             // Set up spy on private method using any type
//             const leaveGameRoomSpy = spyOn<any>(component, 'leaveGameRoom');

//             // Set refresh flag to trigger redirectToHomeOnRefresh
//             sessionStorage.setItem('gamePageRefreshFlag', 'true');

//             // Force myId to be null
//             (component as any).myId = null;
//             (component as any).channelId = null;

//             fixture.detectChanges();

//             // Since both myId and channelId are null, disconnect should not be called
//             expect(mockSocketClient.disconnect).not.toHaveBeenCalled();

//             // But notification and cleanup should still happen
//             expect(mockGameCleanupService.cleanupGameState).toHaveBeenCalled();
//             expect(mockNotificationNavigationService.showWarningAndNavigate).toHaveBeenCalled();
//             expect(leaveGameRoomSpy).not.toHaveBeenCalled();
//         });
//     });
// });
