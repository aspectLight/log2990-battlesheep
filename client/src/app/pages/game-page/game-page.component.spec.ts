import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { CombatSocketService } from '@app/services/combat-socket.service/combat-socket.service';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
import { GameCanvasRendererService } from '@app/services/game-canvas-renderer/game-canvas-renderer.service';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { NotificationNavigationService } from '@app/services/notification-navigation/notification-navigation.service';
import { PlayerSocketService } from '@app/services/player-socket.service/player-socket.service';
import { PlayerMapper } from '@app/services/player.mapper/player.mapper';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { TimerSocketService } from '@app/services/timer-socket/timer-socket.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Subject, of } from 'rxjs';
import { GamePageComponent } from './game-page.component';

describe('GamePageComponent', () => {
    let component: GamePageComponent;
    let fixture: ComponentFixture<GamePageComponent>;
    let mockGameStateSocket: jasmine.SpyObj<GameStateSocketService>;
    let mockSocketClient: jasmine.SpyObj<SocketClientService>;
    let mockNotificationService: jasmine.SpyObj<NotificationNavigationService>;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockActivatedRoute: { params: Subject<{ channelId?: string }> };
    let mockGameInitSocket: jasmine.SpyObj<GameInitializationSocketService>;
    let mockGamePlayerService: jasmine.SpyObj<GamePlayerService>;
    let mockGameStateService: jasmine.SpyObj<GameStateService>;
    let mockPlayerSocket: jasmine.SpyObj<PlayerSocketService>;
    let mockCombatSocket: jasmine.SpyObj<CombatSocketService>;
    let mockPlayerMapper: jasmine.SpyObj<PlayerMapper>;
    let mockTimerSocket: jasmine.SpyObj<TimerSocketService>;
    let mockGameCanvasController: jasmine.SpyObj<GameCanvasControllerService>;
    let mockGameCanvasRenderer: jasmine.SpyObj<GameCanvasRendererService>;
    let socketIdSubject: Subject<string>;
    const DEFAULT_TIMER_VALUE = 60;

    beforeEach(() => {
        socketIdSubject = new Subject<string>();
        const paramsSubject = new Subject<{ channelId?: string }>();

        mockGameStateSocket = jasmine.createSpyObj('GameStateSocketService', ['onGameEnded', 'onCurrentPlayerChanged', 'onNextPlayerChanged']);
        mockSocketClient = jasmine.createSpyObj('SocketClientService', [
            'getSocketId$',
            'joinRoom',
            'registerPlayerWithRoom',
            'disconnect',
            'connect',
        ]);
        mockNotificationService = jasmine.createSpyObj('NotificationNavigationService', ['showWarningAndNavigate', 'showNotification']);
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
            actionsPerRound: 3,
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

        mockSocketClient.getSocketId$.and.returnValue(socketIdSubject);
        mockPlayerSocket.moveToPosition.and.returnValue(of({ success: true }));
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

    describe('Window events', () => {
        it('should check for refresh flag on init', () => {
            // Set refresh flag
            sessionStorage.setItem('gamePageRefreshFlag', 'true');

            fixture.detectChanges();

            expect(mockRouter.navigate).toHaveBeenCalledWith([ROUTES.home]);
            expect(mockNotificationService.showWarningAndNavigate).toHaveBeenCalledWith(
                'Game Disconnected',
                'You were disconnected from the game because the page was refreshed.',
                ROUTES.home,
            );
            expect(sessionStorage.getItem('gamePageRefreshFlag')).toBeNull();
        });

        it('should set refresh flag on window unload', () => {
            component.handleBeforeUnload();
            expect(sessionStorage.getItem('gamePageRefreshFlag')).toBe('true');
        });
    });

    describe('Component Lifecycle', () => {
        it('should call disconnect on destroy', () => {
            component.ngOnDestroy();
            expect(mockSocketClient.disconnect).toHaveBeenCalled();
        });
    });
});
