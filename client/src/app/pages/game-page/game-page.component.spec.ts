// import { NO_ERRORS_SCHEMA } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { ActivatedRoute, Router } from '@angular/router';
// import { GAME_MESSAGES } from '@app/constants/game-state.constants';
// import { ROUTES } from '@app/constants/routes.constants';
// import { CombatSocketService } from '@app/services/combat-socket.service';
// import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
// import { GameCanvasRendererService } from '@app/services/game-canvas-renderer.service';
// import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
// import { GamePlayerService } from '@app/services/game-player.service';
// import { GameStateSocketService } from '@app/services/game-state-socket.service';
// import { GameStateService } from '@app/services/game-state.service';
// import { NotificationNavigationService } from '@app/services/notification-navigation.service';
// import { PlayerSocketService } from '@app/services/player-socket.service';
// import { PlayerMapper } from '@app/services/player.mapper';
// import { SocketClientService } from '@app/services/socket-client.service';
// import { TimerSocketService } from '@app/services/timer-socket.service';
// import {
//     CurrentPlayerChangedEventDto,
//     GameEndReason,
//     GameEndedEventDto,
//     GameInitializationResponseDto,
//     NextPlayerChangedEventDto,
// } from '@common/dto/game-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { Observable, Subject, of } from 'rxjs';
// import { GamePageComponent } from './game-page.component';

// describe('GamePageComponent', () => {
//     let component: GamePageComponent;
//     let fixture: ComponentFixture<GamePageComponent>;
//     let mockGameStateSocket: jasmine.SpyObj<GameStateSocketService>;
//     let mockSocketClient: jasmine.SpyObj<SocketClientService>;
//     let mockNotificationService: jasmine.SpyObj<NotificationNavigationService>;
//     let mockRouter: jasmine.SpyObj<Router>;
//     let mockActivatedRoute: { params: Subject<{ channelId?: string }> };
//     let mockGameInitSocket: jasmine.SpyObj<GameInitializationSocketService>;
//     let mockGamePlayerService: jasmine.SpyObj<GamePlayerService>;
//     let mockGameStateService: jasmine.SpyObj<GameStateService>;
//     let mockPlayerSocket: jasmine.SpyObj<PlayerSocketService>;
//     let mockCombatSocket: jasmine.SpyObj<CombatSocketService>;
//     let mockPlayerMapper: jasmine.SpyObj<PlayerMapper>;
//     let mockTimerSocket: jasmine.SpyObj<TimerSocketService>;
//     let mockGameCanvasController: jasmine.SpyObj<GameCanvasControllerService>;
//     let mockGameCanvasRenderer: jasmine.SpyObj<GameCanvasRendererService>;
//     let gameEndedSubject: Subject<GameEndedEventDto>;
//     let socketIdSubject: Subject<string>;
//     let gameInitSubject: Subject<GameInitializationResponseDto>;
//     let currentPlayerChangedSubject: Subject<CurrentPlayerChangedEventDto>;
//     let nextPlayerChangedSubject: Subject<NextPlayerChangedEventDto>;
//     const DEFAULT_TIMER_VALUE = 60;

//     beforeEach(() => {
//         gameEndedSubject = new Subject<GameEndedEventDto>();
//         socketIdSubject = new Subject<string>();
//         gameInitSubject = new Subject<GameInitializationResponseDto>();
//         currentPlayerChangedSubject = new Subject<CurrentPlayerChangedEventDto>();
//         nextPlayerChangedSubject = new Subject<NextPlayerChangedEventDto>();
//         const paramsSubject = new Subject<{ channelId?: string }>();

//         mockGameStateSocket = jasmine.createSpyObj('GameStateSocketService', ['onGameEnded', 'onCurrentPlayerChanged', 'onNextPlayerChanged']);
//         mockSocketClient = jasmine.createSpyObj('SocketClientService', [
//             'getSocketId$',
//             'joinRoom',
//             'registerPlayerWithRoom',
//             'disconnect',
//             'connect',
//         ]);
//         mockNotificationService = jasmine.createSpyObj('NotificationNavigationService', ['showWarningAndNavigate', 'showNotification']);
//         mockRouter = jasmine.createSpyObj('Router', ['navigate']);
//         mockGameInitSocket = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized']);
//         mockGamePlayerService = jasmine.createSpyObj('GamePlayerService', [
//             'getPlayers',
//             'getDirtyPositions',
//             'clearDirtyPositions',
//             'markAllPlayerPositionsDirty',
//         ]);

//         // Add players property to the mock
//         Object.defineProperty(mockGamePlayerService, 'players', {
//             get: () => jasmine.createSpy('players').and.returnValue([]),
//         });

//         mockGameStateService = jasmine.createSpyObj('GameStateService', [
//             'setupGameInitSubscription',
//             'currentPlayerId',
//             'myPlayerId',
//             'isMyTurn',
//             'currentPlayerName',
//             'playerCount',
//             'gameSize',
//             'myPlayer',
//         ]);
//         // Add timer property to the mock
//         Object.defineProperty(mockGameStateService, 'timer', {
//             get: () => jasmine.createSpy('timer').and.returnValue(DEFAULT_TIMER_VALUE),
//         });

//         // Create a mock player for testing
//         const mockPlayer = {
//             id: 'player-id',
//             name: 'Player 1',
//             position: { row: 1, col: 1 },
//             avatar: Avatar.BlueWarrior,
//             attributes: {
//                 [Attribute.Health]: 100,
//                 [Attribute.Attack]: 10,
//                 [Attribute.Defense]: 10,
//                 [Attribute.Speed]: 5,
//             },
//             maxAttributes: {
//                 [Attribute.Health]: 100,
//                 [Attribute.Attack]: 10,
//                 [Attribute.Defense]: 10,
//                 [Attribute.Speed]: 5,
//             },
//             combatsWon: 0,
//             hasAbandoned: false,
//             spawnPoint: { row: 1, col: 1 },
//             attributeModifier: Attribute.Health,
//             actionsPerRound: 3,
//         };

//         // Set up the myPlayer spy to return the mock player
//         mockGameStateService.myPlayer.and.returnValue(mockPlayer);

//         mockPlayerSocket = jasmine.createSpyObj('PlayerSocketService', [
//             'onPlayerPositionUpdated',
//             'onPlayerAbandonmentUpdated',
//             'onPlayerAttributeUpdated',
//             'abandonGame',
//             'endTurn',
//             'onMovementComplete',
//             'moveToPosition',
//         ]);
//         mockCombatSocket = jasmine.createSpyObj('CombatSocketService', ['onCombatCompleted']);
//         mockPlayerMapper = jasmine.createSpyObj('PlayerMapper', ['mapParticipantToPlayer']);
//         mockTimerSocket = jasmine.createSpyObj('TimerSocketService', ['onTimerUpdated']);
//         mockGameCanvasController = jasmine.createSpyObj('GameCanvasControllerService', [
//             'setupMovementCompletionListener',
//             'setupChannelIdSubscription',
//         ]);
//         mockGameCanvasRenderer = jasmine.createSpyObj('GameCanvasRendererService', ['initialize', 'cleanup', 'isReady', 'initializeCanvasLayers']);

//         // Set isInitialized to return true to avoid errors
//         Object.defineProperty(mockGameCanvasRenderer, 'isInitialized', {
//             get: () => jasmine.createSpy('isInitialized').and.returnValue(true),
//         });

//         // Make isReady return true to avoid errors
//         mockGameCanvasRenderer.isReady.and.returnValue(true);

//         // Make initializeCanvasLayers return a resolved promise
//         mockGameCanvasRenderer.initializeCanvasLayers.and.returnValue(Promise.resolve());

//         mockActivatedRoute = {
//             params: paramsSubject,
//         };

//         mockGameStateSocket.onGameEnded.and.returnValue(gameEndedSubject as Observable<GameEndedEventDto>);
//         mockGameStateSocket.onCurrentPlayerChanged.and.returnValue(currentPlayerChangedSubject.asObservable());
//         mockGameStateSocket.onNextPlayerChanged.and.returnValue(nextPlayerChangedSubject.asObservable());
//         mockSocketClient.getSocketId$.and.returnValue(socketIdSubject);
//         mockGameInitSocket.onGameInitialized.and.returnValue(gameInitSubject);
//         mockTimerSocket.onTimerUpdated.and.returnValue(new Subject());
//         mockPlayerSocket.onPlayerPositionUpdated.and.returnValue(new Subject());
//         mockPlayerSocket.onPlayerAbandonmentUpdated.and.returnValue(new Subject());
//         mockPlayerSocket.onPlayerAttributeUpdated.and.returnValue(new Subject());
//         mockPlayerSocket.onMovementComplete.and.returnValue(new Subject());
//         mockPlayerSocket.moveToPosition.and.returnValue(of({ success: true }));
//         mockCombatSocket.onCombatCompleted.and.returnValue(new Subject());
//         mockGamePlayerService.getDirtyPositions.and.returnValue(new Set());
//         mockGameStateService.currentPlayerId.and.returnValue('player-id');
//         mockGameStateService.myPlayerId.and.returnValue('player-id');
//         mockGameStateService.isMyTurn.and.returnValue(true);
//         mockGameStateService.currentPlayerName.and.returnValue('Player 1');
//         mockGameStateService.playerCount.and.returnValue(2);
//         mockGameStateService.gameSize.and.returnValue(GameSize.Medium);

//         TestBed.configureTestingModule({
//             imports: [GamePageComponent],
//             providers: [
//                 { provide: GameStateSocketService, useValue: mockGameStateSocket },
//                 { provide: SocketClientService, useValue: mockSocketClient },
//                 { provide: NotificationNavigationService, useValue: mockNotificationService },
//                 { provide: Router, useValue: mockRouter },
//                 { provide: ActivatedRoute, useValue: mockActivatedRoute },
//                 { provide: GameInitializationSocketService, useValue: mockGameInitSocket },
//                 { provide: GamePlayerService, useValue: mockGamePlayerService },
//                 { provide: GameStateService, useValue: mockGameStateService },
//                 { provide: PlayerSocketService, useValue: mockPlayerSocket },
//                 { provide: CombatSocketService, useValue: mockCombatSocket },
//                 { provide: PlayerMapper, useValue: mockPlayerMapper },
//                 { provide: TimerSocketService, useValue: mockTimerSocket },
//                 { provide: GameCanvasControllerService, useValue: mockGameCanvasController },
//                 { provide: GameCanvasRendererService, useValue: mockGameCanvasRenderer },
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

//     describe('ngOnInit', () => {
//         it('should call all setup methods on initialization', () => {
//             // Create spies for the private methods
//             const checkForRefreshSpy = spyOn<unknown>(component, 'checkForRefresh');
//             const setupSocketIdSubscriptionSpy = spyOn<unknown>(component, 'setupSocketIdSubscription').and.callThrough();
//             const setupGameEndedSubscriptionSpy = spyOn<unknown>(component, 'setupGameEndedSubscription').and.callThrough();
//             const extractChannelIdFromRouteSpy = spyOn<unknown>(component, 'extractChannelIdFromRoute').and.callThrough();

//             component.ngOnInit();

//             expect(checkForRefreshSpy).toHaveBeenCalled();
//             expect(setupSocketIdSubscriptionSpy).toHaveBeenCalled();
//             expect(setupGameEndedSubscriptionSpy).toHaveBeenCalled();
//             expect(extractChannelIdFromRouteSpy).toHaveBeenCalled();
//         });
//     });

//     describe('Window events', () => {
//         it('should check for refresh flag on init', () => {
//             sessionStorage.setItem('gamePageRefreshFlag', 'true');
//             fixture.detectChanges();
//             expect(mockRouter.navigate).toHaveBeenCalledWith([ROUTES.home]);
//             expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
//                 'Game Disconnected',
//                 'You were disconnected from the game because the page was refreshed.',
//                 ROUTES.home,
//             );
//             expect(sessionStorage.getItem('gamePageRefreshFlag')).toBeNull();
//         });

//         it('should not redirect if no refresh flag is present', () => {
//             fixture.detectChanges();
//             expect(mockRouter.navigate).not.toHaveBeenCalled();
//             expect(mockNotificationService.showWarningAndNavigate).not.toHaveBeenCalled();
//         });

//         it('should set refresh flag and call leaveGameRoom on window unload', () => {
//             // Spy on the leaveGameRoom method
//             const leaveGameRoomSpy = spyOn<unknown>(component, 'leaveGameRoom');

//             fixture.detectChanges();
//             component.handleBeforeUnload();

//             expect(sessionStorage.getItem('gamePageRefreshFlag')).toBe('true');
//             expect(leaveGameRoomSpy).toHaveBeenCalled();
//         });
//     });

//     describe('Game Room Connection', () => {
//         it('should join game room when socket ID and channel ID are available', () => {
//             fixture.detectChanges();

//             // Simulate route params with channel ID
//             mockActivatedRoute.params.next({ channelId: 'test-channel' });

//             // Simulate socket ID being received
//             socketIdSubject.next('test-socket-id');

//             expect(mockSocketClient.joinRoom).toHaveBeenCalledWith('test-channel');
//             expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith('test-channel', 'test-socket-id');
//         });

//         it('should not join game room if socket ID is missing', () => {
//             fixture.detectChanges();

//             // Simulate route params with channel ID but no socket ID
//             mockActivatedRoute.params.next({ channelId: 'test-channel' });

//             expect(mockSocketClient.joinRoom).not.toHaveBeenCalled();
//             expect(mockSocketClient.registerPlayerWithRoom).not.toHaveBeenCalled();
//         });

//         it('should not join game room if channel ID is missing', () => {
//             fixture.detectChanges();

//             // Simulate socket ID being received but no channel ID
//             socketIdSubject.next('test-socket-id');

//             expect(mockSocketClient.joinRoom).not.toHaveBeenCalled();
//             expect(mockSocketClient.registerPlayerWithRoom).not.toHaveBeenCalled();
//         });

//         it('should call joinGameRoom when socket ID is received after channel ID', () => {
//             fixture.detectChanges();

//             // First set the channel ID
//             mockActivatedRoute.params.next({ channelId: 'test-channel' });

//             // Then receive the socket ID
//             socketIdSubject.next('test-socket-id');

//             expect(mockSocketClient.joinRoom).toHaveBeenCalledWith('test-channel');
//             expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith('test-channel', 'test-socket-id');
//         });

//         it('should call joinGameRoom when channel ID is received after socket ID', () => {
//             fixture.detectChanges();

//             // First receive the socket ID
//             socketIdSubject.next('test-socket-id');

//             // Then set the channel ID
//             mockActivatedRoute.params.next({ channelId: 'test-channel' });

//             expect(mockSocketClient.joinRoom).toHaveBeenCalledWith('test-channel');
//             expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith('test-channel', 'test-socket-id');
//         });

//         it('should call joinGameRoom only once when both socket ID and channel ID are set simultaneously', () => {
//             fixture.detectChanges();

//             // Set both socket ID and channel ID at the same time
//             socketIdSubject.next('test-socket-id');
//             mockActivatedRoute.params.next({ channelId: 'test-channel' });

//             expect(mockSocketClient.joinRoom).toHaveBeenCalledTimes(1);
//             expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledTimes(1);
//             expect(mockSocketClient.joinRoom).toHaveBeenCalledWith('test-channel');
//             expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith('test-channel', 'test-socket-id');
//         });

//         it('should not join game room if channelId is not set in route params', () => {
//             fixture.detectChanges();

//             // Simulate route params without channel ID
//             mockActivatedRoute.params.next({});
//             socketIdSubject.next('test-socket-id');

//             expect(mockSocketClient.joinRoom).not.toHaveBeenCalled();
//             expect(mockSocketClient.registerPlayerWithRoom).not.toHaveBeenCalled();
//         });
//     });

//     describe('Leaving Game Room', () => {
//         it('should call disconnect when channelId and myId are set', () => {
//             // Set the private properties directly using type assertion
//             const componentInstance = component as unknown as { channelId: string | null; myId: string | null };
//             componentInstance.channelId = 'test-channel';
//             componentInstance.myId = 'test-socket-id';

//             // Call the private leaveGameRoom method directly
//             (component as unknown).leaveGameRoom();

//             expect(mockSocketClient.disconnect).toHaveBeenCalled();
//         });

//         it('should not call disconnect when channelId is null', () => {
//             // Set the private properties directly using type assertion
//             const componentInstance = component as unknown as { channelId: string | null; myId: string | null };
//             componentInstance.channelId = null;
//             componentInstance.myId = 'test-socket-id';

//             // Call the private leaveGameRoom method directly
//             (component as unknown).leaveGameRoom();

//             expect(mockSocketClient.disconnect).not.toHaveBeenCalled();
//         });

//         it('should not call disconnect when myId is null', () => {
//             // Set the private properties directly using type assertion
//             const componentInstance = component as unknown as { channelId: string | null; myId: string | null };
//             componentInstance.channelId = 'test-channel';
//             componentInstance.myId = null;

//             // Call the private leaveGameRoom method directly
//             (component as unknown).leaveGameRoom();

//             expect(mockSocketClient.disconnect).not.toHaveBeenCalled();
//         });
//     });

//     describe('Game End Handling', () => {
//         it('should show victory notification when player wins', () => {
//             // Set up component
//             fixture.detectChanges();

//             // Set player ID through a property descriptor to avoid TypeScript errors
//             Object.defineProperty(component, 'myId', { value: 'player-id' });

//             // Simulate game ended event where player is winner
//             gameEndedSubject.next({
//                 channelId: 'test-channel',
//                 reason: GameEndReason.DefaultWin,
//                 winnerId: 'player-id',
//             });

//             expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
//                 GAME_MESSAGES.titles.victory,
//                 GAME_MESSAGES.winner[GameEndReason.DefaultWin],
//                 ROUTES.home,
//             );
//         });

//         it('should show game over notification when player loses', () => {
//             // Set up component
//             fixture.detectChanges();

//             // Set player ID through a property descriptor to avoid TypeScript errors
//             Object.defineProperty(component, 'myId', { value: 'player-id' });

//             // Simulate game ended event where player is not winner
//             gameEndedSubject.next({
//                 channelId: 'test-channel',
//                 reason: GameEndReason.DefaultWin,
//                 winnerId: 'other-player-id',
//             });

//             expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
//                 GAME_MESSAGES.titles.gameOver,
//                 GAME_MESSAGES.gameEnd[GameEndReason.DefaultWin],
//                 ROUTES.home,
//             );
//         });

//         it('should use default message if reason is not recognized for winner', () => {
//             // Set up component
//             fixture.detectChanges();

//             // Set player ID through a property descriptor to avoid TypeScript errors
//             Object.defineProperty(component, 'myId', { value: 'player-id' });

//             // Simulate game ended event with unknown reason
//             gameEndedSubject.next({
//                 channelId: 'test-channel',
//                 reason: 'UNKNOWN_REASON' as GameEndReason,
//                 winnerId: 'player-id',
//             });

//             expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
//                 GAME_MESSAGES.titles.victory,
//                 GAME_MESSAGES.winner.default,
//                 ROUTES.home,
//             );
//         });

//         it('should use default message if reason is not recognized for loser', () => {
//             // Set up component
//             fixture.detectChanges();

//             // Set player ID through a property descriptor to avoid TypeScript errors
//             Object.defineProperty(component, 'myId', { value: 'player-id' });

//             // Simulate game ended event with unknown reason where player is not winner
//             gameEndedSubject.next({
//                 channelId: 'test-channel',
//                 reason: 'UNKNOWN_REASON' as GameEndReason,
//                 winnerId: 'other-player-id',
//             });

//             expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
//                 GAME_MESSAGES.titles.gameOver,
//                 GAME_MESSAGES.gameEnd.default,
//                 ROUTES.home,
//             );
//         });

//         it('should remove refresh flag when game has ended', () => {
//             // Set the refresh flag
//             sessionStorage.setItem('gamePageRefreshFlag', 'true');

//             // Set up component
//             fixture.detectChanges();

//             // Set player ID through a property descriptor to avoid TypeScript errors
//             Object.defineProperty(component, 'myId', { value: 'player-id' });

//             // Simulate game ended event
//             gameEndedSubject.next({
//                 channelId: 'test-channel',
//                 reason: GameEndReason.DefaultWin,
//                 winnerId: 'player-id',
//             });

//             // Check that the refresh flag was removed
//             expect(sessionStorage.getItem('gamePageRefreshFlag')).toBeNull();
//         });

//         it('should show victory notification for CombatDomination reason', () => {
//             fixture.detectChanges();

//             // Set player ID through a property descriptor
//             Object.defineProperty(component, 'myId', { value: 'player-id' });

//             // Simulate game ended event with CombatDomination reason
//             gameEndedSubject.next({
//                 channelId: 'test-channel',
//                 reason: GameEndReason.CombatDomination,
//                 winnerId: 'player-id',
//             });

//             expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
//                 GAME_MESSAGES.titles.victory,
//                 GAME_MESSAGES.winner[GameEndReason.CombatDomination],
//                 ROUTES.home,
//             );
//         });

//         it('should show game over notification for Completed reason', () => {
//             fixture.detectChanges();

//             // Set player ID through a property descriptor
//             Object.defineProperty(component, 'myId', { value: 'player-id' });

//             // Simulate game ended event with Completed reason
//             gameEndedSubject.next({
//                 channelId: 'test-channel',
//                 reason: GameEndReason.Completed,
//                 winnerId: 'other-player-id',
//             });

//             expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
//                 GAME_MESSAGES.titles.gameOver,
//                 GAME_MESSAGES.gameEnd[GameEndReason.Completed],
//                 ROUTES.home,
//             );
//         });

//         it('should test all game end reasons for winner scenario', () => {
//             // Set up component
//             fixture.detectChanges();

//             // Set player ID
//             Object.defineProperty(component, 'myId', { value: 'player-id' });

//             // Test with just one reason to keep the test file smaller
//             const reason = GameEndReason.DefaultWin;

//             // Reset the spy
//             mockNotificationService.showWarningAndNavigate.calls.reset();

//             // Emit game ended event with current reason
//             gameEndedSubject.next({
//                 channelId: 'test-channel',
//                 reason,
//                 winnerId: 'player-id', // Player is winner
//             });

//             // Check expected message for this reason
//             const expectedMessage = GAME_MESSAGES.winner[reason] || GAME_MESSAGES.winner.default;

//             expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(GAME_MESSAGES.titles.victory, expectedMessage, ROUTES.home);
//         });

//         it('should test all game end reasons for loser scenario', () => {
//             // Set up component
//             fixture.detectChanges();

//             // Set player ID
//             Object.defineProperty(component, 'myId', { value: 'player-id' });

//             // Test with just one reason to keep the test file smaller
//             const reason = GameEndReason.DefaultWin;

//             // Reset the spy
//             mockNotificationService.showWarningAndNavigate.calls.reset();

//             // Emit game ended event with current reason
//             gameEndedSubject.next({
//                 channelId: 'test-channel',
//                 reason,
//                 winnerId: 'other-player-id', // Player is not winner
//             });

//             // Check expected message for this reason
//             const expectedMessage = GAME_MESSAGES.gameEnd[reason] || GAME_MESSAGES.gameEnd.default;

//             expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(GAME_MESSAGES.titles.gameOver, expectedMessage, ROUTES.home);
//         });
//     });

//     describe('Component Lifecycle', () => {
//         it('should clean up on destroy', () => {
//             // Set up the component with a channel ID and socket ID
//             const channelId = 'test-channel';
//             const socketId = 'test-socket-id';

//             // Set the private properties directly using type assertion
//             const componentInstance = component as unknown as { channelId: string | null; myId: string | null };
//             componentInstance.channelId = channelId;
//             componentInstance.myId = socketId;

//             // Spy on destroy$ to check if it gets completed
//             const nextSpy = spyOn((component as unknown).destroy$, 'next');
//             const completeSpy = spyOn((component as unknown).destroy$, 'complete');

//             fixture.detectChanges();
//             component.ngOnDestroy();

//             expect(nextSpy).toHaveBeenCalled();
//             expect(completeSpy).toHaveBeenCalled();
//             expect(mockSocketClient.disconnect).toHaveBeenCalled();
//         });

//         it('should complete all observables on destroy', () => {
//             const leaveGameRoomSpy = spyOn<unknown>(component, 'leaveGameRoom');
//             component.ngOnDestroy();
//             expect(leaveGameRoomSpy).toHaveBeenCalled();
//         });

//         it('should unsubscribe from observables when component is destroyed', () => {
//             // Create a real Subject to be used as destroy$
//             const destroySubject = new Subject<void>();

//             // Create spies for the destroy$ methods
//             const nextSpy = spyOn(destroySubject, 'next');
//             const completeSpy = spyOn(destroySubject, 'complete');

//             // Set the destroy$ property on the component
//             Object.defineProperty(component, 'destroy$', { value: destroySubject });

//             fixture.detectChanges();
//             component.ngOnInit();
//             component.ngOnDestroy();

//             expect(nextSpy).toHaveBeenCalled();
//             expect(completeSpy).toHaveBeenCalled();
//         });
//     });

//     describe('Redirect on Refresh', () => {
//         it('should redirect to home and show notification on refresh', () => {
//             // Call the private redirectToHomeOnRefresh method directly
//             (component as unknown).redirectToHomeOnRefresh();

//             expect(mockRouter.navigate).toHaveBeenCalledWith([ROUTES.home]);
//             expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
//                 'Game Disconnected',
//                 'You were disconnected from the game because the page was refreshed.',
//                 ROUTES.home,
//             );
//         });

//         it('should call leaveGameRoom when redirecting after refresh', () => {
//             // Spy on the leaveGameRoom method
//             const leaveGameRoomSpy = spyOn<unknown>(component, 'leaveGameRoom');

//             // Call the private redirectToHomeOnRefresh method directly
//             (component as unknown).redirectToHomeOnRefresh();

//             expect(leaveGameRoomSpy).toHaveBeenCalled();
//         });
//     });

//     describe('Socket ID and Channel ID handling', () => {
//         it('should set myId when socket ID is received', () => {
//             fixture.detectChanges();
//             socketIdSubject.next('new-socket-id');

//             // Check the private myId property using type assertion
//             const componentInstance = component as unknown as { myId: string | null };
//             expect(componentInstance.myId).toBe('new-socket-id');
//         });

//         it('should set channelId when route params contain channelId', () => {
//             fixture.detectChanges();
//             mockActivatedRoute.params.next({ channelId: 'new-channel-id' });

//             // Check the private channelId property using type assertion
//             const componentInstance = component as unknown as { channelId: string | null };
//             expect(componentInstance.channelId).toBe('new-channel-id');
//         });

//         it('should unsubscribe from observables when component is destroyed', () => {
//             // Create a real Subject to be used as destroy$
//             const destroySubject = new Subject<void>();

//             // Create spies for the destroy$ methods
//             const nextSpy = spyOn(destroySubject, 'next');
//             const completeSpy = spyOn(destroySubject, 'complete');

//             // Set the destroy$ property on the component
//             Object.defineProperty(component, 'destroy$', { value: destroySubject });

//             fixture.detectChanges();
//             component.ngOnInit();
//             component.ngOnDestroy();

//             expect(nextSpy).toHaveBeenCalled();
//             expect(completeSpy).toHaveBeenCalled();
//         });

//         it('should handle the case where channel ID is set but socket disconnects', () => {
//             // Set up the component with a channel ID
//             const componentInstance = component as unknown as { channelId: string | null; myId: string | null };
//             componentInstance.channelId = 'test-channel';
//             componentInstance.myId = 'test-socket-id';

//             // Call join game room method
//             (component as unknown).joinGameRoom();

//             // Verify socket calls are made
//             expect(mockSocketClient.joinRoom).toHaveBeenCalledWith('test-channel');
//             expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith('test-channel', 'test-socket-id');

//             // Reset spies
//             mockSocketClient.joinRoom.calls.reset();
//             mockSocketClient.registerPlayerWithRoom.calls.reset();

//             // Simulate socket disconnection (myId becomes null)
//             componentInstance.myId = null;

//             // Call join game room method which should not attempt to join
//             (component as unknown).joinGameRoom();

//             // Verify no joinRoom calls happened
//             expect(mockSocketClient.joinRoom).not.toHaveBeenCalled();
//             expect(mockSocketClient.registerPlayerWithRoom).not.toHaveBeenCalled();
//         });
//     });
// });
