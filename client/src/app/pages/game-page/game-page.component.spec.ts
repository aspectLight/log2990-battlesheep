import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { GAME_MESSAGES } from '@app/constants/game-state.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller.service';
import { GameCanvasRendererService } from '@app/services/game-canvas-renderer.service';
import { GamePlayerService } from '@app/services/game-player.service';
import { GameStateService } from '@app/services/game-state.service';
import { PlayerMapper } from '@app/services/mappers/player.mapper';
import { NotificationNavigationService } from '@app/services/notification.service';
import { CombatSocketService } from '@app/services/websockets/combat-socket.service';
import { GameInitializationSocketService } from '@app/services/websockets/game-initialization-socket.service';
import { GameStateSocketService } from '@app/services/websockets/game-state-socket.service';
import { PlayerSocketService } from '@app/services/websockets/player-socket.service';
import { SocketClientService } from '@app/services/websockets/socket-client.service';
import { TimerSocketService } from '@app/services/websockets/timer-socket.service';
import { GameEndReason, GameEndedEventDto, GameInitializationResponseDto } from '@common/dto/game-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Observable, Subject, of } from 'rxjs';
import { GamePageComponent } from './game-page.component';

describe('GamePageComponent', () => {
    let component: GamePageComponent;
    let fixture: ComponentFixture<GamePageComponent>;
    let mockGameStateSocket: jasmine.SpyObj<GameStateSocketService>;
    let mockSocketClient: jasmine.SpyObj<SocketClientService>;
    let mockNotificationService: jasmine.SpyObj<NotificationNavigationService>;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockActivatedRoute: { params: Subject<{ channelId: string }> };
    let mockGameInitSocket: jasmine.SpyObj<GameInitializationSocketService>;
    let mockGamePlayerService: jasmine.SpyObj<GamePlayerService>;
    let mockGameStateService: jasmine.SpyObj<GameStateService>;
    let mockPlayerSocket: jasmine.SpyObj<PlayerSocketService>;
    let mockCombatSocket: jasmine.SpyObj<CombatSocketService>;
    let mockPlayerMapper: jasmine.SpyObj<PlayerMapper>;
    let mockTimerSocket: jasmine.SpyObj<TimerSocketService>;
    let mockGameCanvasController: jasmine.SpyObj<GameCanvasControllerService>;
    let mockGameCanvasRenderer: jasmine.SpyObj<GameCanvasRendererService>;
    let gameEndedSubject: Subject<GameEndedEventDto>;
    let socketIdSubject: Subject<string>;
    let gameInitSubject: Subject<GameInitializationResponseDto>;
    const DEFAULT_TIMER_VALUE = 60;

    beforeEach(() => {
        gameEndedSubject = new Subject<GameEndedEventDto>();
        socketIdSubject = new Subject<string>();
        gameInitSubject = new Subject<GameInitializationResponseDto>();
        const paramsSubject = new Subject<{ channelId: string }>();

        mockGameStateSocket = jasmine.createSpyObj('GameStateSocketService', ['onGameEnded']);
        mockSocketClient = jasmine.createSpyObj('SocketClientService', [
            'getSocketId$',
            'joinRoom',
            'registerPlayerWithRoom',
            'disconnect',
            'connect',
        ]);
        mockNotificationService = jasmine.createSpyObj('NotificationNavigationService', ['showWarningAndNavigate']);
        mockRouter = jasmine.createSpyObj('Router', ['navigate']);
        mockGameInitSocket = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized']);
        mockGamePlayerService = jasmine.createSpyObj('GamePlayerService', [
            'getPlayers',
            'getDirtyPositions',
            'clearDirtyPositions',
            'markAllPlayerPositionsDirty',
        ]);

        // Add players property to the mock
        Object.defineProperty(mockGamePlayerService, 'players', {
            get: () => jasmine.createSpy('players').and.returnValue([]),
        });

        mockGameStateService = jasmine.createSpyObj('GameStateService', [
            'setupGameInitSubscription',
            'currentPlayerId',
            'myPlayerId',
            'isMyTurn',
            'currentPlayerName',
            'playerCount',
            'gameSize',
            'myPlayer',
        ]);
        // Add timer property to the mock
        Object.defineProperty(mockGameStateService, 'timer', {
            get: () => jasmine.createSpy('timer').and.returnValue(DEFAULT_TIMER_VALUE),
        });

        // Create a mock player for testing
        const mockPlayer = {
            id: 'player-id',
            name: 'Player 1',
            position: { row: 1, col: 1 },
            avatar: Avatar.BlueWarrior,
            attributes: {
                [Attribute.Health]: 100,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
                [Attribute.Speed]: 5,
            },
            maxAttributes: {
                [Attribute.Health]: 100,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
                [Attribute.Speed]: 5,
            },
            combatsWon: 0,
            hasAbandoned: false,
            spawnPoint: { row: 1, col: 1 },
            attributeModifier: Attribute.Health,
        };

        // Set up the myPlayer spy to return the mock player
        mockGameStateService.myPlayer.and.returnValue(mockPlayer);

        mockPlayerSocket = jasmine.createSpyObj('PlayerSocketService', [
            'onPlayerPositionUpdated',
            'onPlayerAbandonmentUpdated',
            'onPlayerAttributeUpdated',
            'abandonGame',
            'endTurn',
            'onMovementComplete',
            'moveToPosition',
        ]);
        mockCombatSocket = jasmine.createSpyObj('CombatSocketService', ['onCombatCompleted']);
        mockPlayerMapper = jasmine.createSpyObj('PlayerMapper', ['mapParticipantToPlayer']);
        mockTimerSocket = jasmine.createSpyObj('TimerSocketService', ['onTimerUpdated']);
        mockGameCanvasController = jasmine.createSpyObj('GameCanvasControllerService', [
            'setupMovementCompletionListener',
            'setupChannelIdSubscription',
        ]);
        mockGameCanvasRenderer = jasmine.createSpyObj('GameCanvasRendererService', ['initialize', 'cleanup', 'isReady', 'initializeCanvasLayers']);

        // Set isInitialized to return true to avoid errors
        Object.defineProperty(mockGameCanvasRenderer, 'isInitialized', {
            get: () => jasmine.createSpy('isInitialized').and.returnValue(true),
        });

        // Make isReady return true to avoid errors
        mockGameCanvasRenderer.isReady.and.returnValue(true);

        // Make initializeCanvasLayers return a resolved promise
        mockGameCanvasRenderer.initializeCanvasLayers.and.returnValue(Promise.resolve());

        mockActivatedRoute = {
            params: paramsSubject,
        };

        mockGameStateSocket.onGameEnded.and.returnValue(gameEndedSubject as Observable<GameEndedEventDto>);
        mockSocketClient.getSocketId$.and.returnValue(socketIdSubject);
        mockGameInitSocket.onGameInitialized.and.returnValue(gameInitSubject);
        mockTimerSocket.onTimerUpdated.and.returnValue(new Subject());
        mockPlayerSocket.onPlayerPositionUpdated.and.returnValue(new Subject());
        mockPlayerSocket.onPlayerAbandonmentUpdated.and.returnValue(new Subject());
        mockPlayerSocket.onPlayerAttributeUpdated.and.returnValue(new Subject());
        mockPlayerSocket.onMovementComplete.and.returnValue(new Subject());
        mockPlayerSocket.moveToPosition.and.returnValue(of({ success: true }));
        mockCombatSocket.onCombatCompleted.and.returnValue(new Subject());
        mockGamePlayerService.getDirtyPositions.and.returnValue(new Set());
        mockGameStateService.currentPlayerId.and.returnValue('player-id');
        mockGameStateService.myPlayerId.and.returnValue('player-id');
        mockGameStateService.isMyTurn.and.returnValue(true);
        mockGameStateService.currentPlayerName.and.returnValue('Player 1');
        mockGameStateService.playerCount.and.returnValue(2);
        mockGameStateService.gameSize.and.returnValue(GameSize.Medium);

        TestBed.configureTestingModule({
            imports: [GamePageComponent],
            providers: [
                { provide: GameStateSocketService, useValue: mockGameStateSocket },
                { provide: SocketClientService, useValue: mockSocketClient },
                { provide: NotificationNavigationService, useValue: mockNotificationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: mockActivatedRoute },
                { provide: GameInitializationSocketService, useValue: mockGameInitSocket },
                { provide: GamePlayerService, useValue: mockGamePlayerService },
                { provide: GameStateService, useValue: mockGameStateService },
                { provide: PlayerSocketService, useValue: mockPlayerSocket },
                { provide: CombatSocketService, useValue: mockCombatSocket },
                { provide: PlayerMapper, useValue: mockPlayerMapper },
                { provide: TimerSocketService, useValue: mockTimerSocket },
                { provide: GameCanvasControllerService, useValue: mockGameCanvasController },
                { provide: GameCanvasRendererService, useValue: mockGameCanvasRenderer },
            ],
            schemas: [NO_ERRORS_SCHEMA],
        });

        fixture = TestBed.createComponent(GamePageComponent);
        component = fixture.componentInstance;

        // Clear any previous session storage
        sessionStorage.clear();
    });

    afterEach(() => {
        sessionStorage.clear();
    });

    it('should create', () => {
        fixture.detectChanges();
        expect(component).toBeTruthy();
    });

    it('should check for refresh flag on init', () => {
        sessionStorage.setItem('gamePageRefreshFlag', 'true');
        fixture.detectChanges();
        expect(mockRouter.navigate).toHaveBeenCalledWith([ROUTES.home]);
        expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalled();
        expect(sessionStorage.getItem('gamePageRefreshFlag')).toBeNull();
    });

    it('should not redirect if no refresh flag is present', () => {
        fixture.detectChanges();
        expect(mockRouter.navigate).not.toHaveBeenCalled();
        expect(mockNotificationService.showWarningAndNavigate).not.toHaveBeenCalled();
    });

    it('should set refresh flag on window unload', () => {
        fixture.detectChanges();
        component.handleBeforeUnload();
        expect(sessionStorage.getItem('gamePageRefreshFlag')).toBe('true');
    });

    it('should join game room when socket ID and channel ID are available', () => {
        fixture.detectChanges();

        // Simulate route params with channel ID
        mockActivatedRoute.params.next({ channelId: 'test-channel' });

        // Simulate socket ID being received
        socketIdSubject.next('test-socket-id');

        expect(mockSocketClient.joinRoom).toHaveBeenCalledWith('test-channel');
        expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith('test-channel', 'test-socket-id');
    });

    it('should not join game room if socket ID is missing', () => {
        fixture.detectChanges();

        // Simulate route params with channel ID but no socket ID
        mockActivatedRoute.params.next({ channelId: 'test-channel' });

        expect(mockSocketClient.joinRoom).not.toHaveBeenCalled();
        expect(mockSocketClient.registerPlayerWithRoom).not.toHaveBeenCalled();
    });

    it('should not join game room if channel ID is missing', () => {
        fixture.detectChanges();

        // Simulate socket ID being received but no channel ID
        socketIdSubject.next('test-socket-id');

        expect(mockSocketClient.joinRoom).not.toHaveBeenCalled();
        expect(mockSocketClient.registerPlayerWithRoom).not.toHaveBeenCalled();
    });

    it('should call joinGameRoom when socket ID is received after channel ID', () => {
        fixture.detectChanges();

        // First set the channel ID
        mockActivatedRoute.params.next({ channelId: 'test-channel' });

        // Then receive the socket ID
        socketIdSubject.next('test-socket-id');

        expect(mockSocketClient.joinRoom).toHaveBeenCalledWith('test-channel');
        expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith('test-channel', 'test-socket-id');
    });

    it('should call joinGameRoom when channel ID is received after socket ID', () => {
        fixture.detectChanges();

        // First receive the socket ID
        socketIdSubject.next('test-socket-id');

        // Then set the channel ID
        mockActivatedRoute.params.next({ channelId: 'test-channel' });

        expect(mockSocketClient.joinRoom).toHaveBeenCalledWith('test-channel');
        expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith('test-channel', 'test-socket-id');
    });

    it('should call joinGameRoom only once when both socket ID and channel ID are set simultaneously', () => {
        fixture.detectChanges();

        // Set both socket ID and channel ID at the same time
        socketIdSubject.next('test-socket-id');
        mockActivatedRoute.params.next({ channelId: 'test-channel' });

        expect(mockSocketClient.joinRoom).toHaveBeenCalledTimes(1);
        expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledTimes(1);
        expect(mockSocketClient.joinRoom).toHaveBeenCalledWith('test-channel');
        expect(mockSocketClient.registerPlayerWithRoom).toHaveBeenCalledWith('test-channel', 'test-socket-id');
    });

    it('should show victory notification when player wins', () => {
        // Set up component
        fixture.detectChanges();

        // Set player ID through a property descriptor to avoid TypeScript errors
        Object.defineProperty(component, 'myId', { value: 'player-id' });

        // Simulate game ended event where player is winner
        gameEndedSubject.next({
            channelId: 'test-channel',
            reason: GameEndReason.DefaultWin,
            winnerId: 'player-id',
        });

        expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
            GAME_MESSAGES.titles.victory,
            GAME_MESSAGES.winner[GameEndReason.DefaultWin],
            ROUTES.home,
        );
    });

    it('should show game over notification when player loses', () => {
        // Set up component
        fixture.detectChanges();

        // Set player ID through a property descriptor to avoid TypeScript errors
        Object.defineProperty(component, 'myId', { value: 'player-id' });

        // Simulate game ended event where player is not winner
        gameEndedSubject.next({
            channelId: 'test-channel',
            reason: GameEndReason.DefaultWin,
            winnerId: 'other-player-id',
        });

        expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
            GAME_MESSAGES.titles.gameOver,
            GAME_MESSAGES.gameEnd[GameEndReason.DefaultWin],
            ROUTES.home,
        );
    });

    it('should use default message if reason is not recognized for winner', () => {
        // Set up component
        fixture.detectChanges();

        // Set player ID through a property descriptor to avoid TypeScript errors
        Object.defineProperty(component, 'myId', { value: 'player-id' });

        // Simulate game ended event with unknown reason
        gameEndedSubject.next({
            channelId: 'test-channel',
            reason: 'UNKNOWN_REASON' as GameEndReason,
            winnerId: 'player-id',
        });

        expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
            GAME_MESSAGES.titles.victory,
            GAME_MESSAGES.winner.default,
            ROUTES.home,
        );
    });

    it('should use default message if reason is not recognized for loser', () => {
        // Set up component
        fixture.detectChanges();

        // Set player ID through a property descriptor to avoid TypeScript errors
        Object.defineProperty(component, 'myId', { value: 'player-id' });

        // Simulate game ended event with unknown reason where player is not winner
        gameEndedSubject.next({
            channelId: 'test-channel',
            reason: 'UNKNOWN_REASON' as GameEndReason,
            winnerId: 'other-player-id',
        });

        expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
            GAME_MESSAGES.titles.gameOver,
            GAME_MESSAGES.gameEnd.default,
            ROUTES.home,
        );
    });

    it('should clean up on destroy', () => {
        // Set up the component with a channel ID and socket ID
        const channelId = 'test-channel';
        const socketId = 'test-socket-id';

        // Set the private properties directly using type assertion
        const componentInstance = component as unknown as { channelId: string | null; myId: string | null };
        componentInstance.channelId = channelId;
        componentInstance.myId = socketId;

        fixture.detectChanges();
        component.ngOnDestroy();
        expect(mockSocketClient.disconnect).toHaveBeenCalled();
    });
});
