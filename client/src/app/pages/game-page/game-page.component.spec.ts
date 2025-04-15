import { CommonModule } from '@angular/common';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { GAME_DISCONNECTED_MESSAGES } from '@app/constants/game-session.constants';
import { GAME_END_NAVIGATION_DELAY, GAME_MESSAGES } from '@app/constants/game-state.constants';
import { NOTIFICATION_TIMING, WARNING_NOTIFICATION_CONFIG } from '@app/constants/notification.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { NotificationContextType } from '@app/enums/notification.enum';
import { ChatPlayerContextService } from '@app/services/chat-player-context/chat-player-context.service';
import { ChatRoomService } from '@app/services/chat-room/chat-room.service';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameCanvasRendererService } from '@app/services/game-canvas-renderer/game-canvas-renderer.service';
import { GameCleanupService } from '@app/services/game-cleanup/game-cleanup.service';
import { GameJournalService } from '@app/services/game-journal/game-journal.service';
import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
import { NotificationNavigationService } from '@app/services/notification-navigation/notification-navigation.service';
import { NotificationService } from '@app/services/notification/notification.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameEndReason } from '@common/dtos/game-event.dto';
import { Subject } from 'rxjs';
import { GamePageComponent } from './game-page.component';

fdescribe('GamePageComponent', () => {
    let component: GamePageComponent;
    let fixture: ComponentFixture<GamePageComponent>;

    // Dependencies
    let mockGameStateSocket: jasmine.SpyObj<GameStateSocketService>;
    let mockSocketClient: jasmine.SpyObj<SocketClientService>;
    let mockNotificationService: jasmine.SpyObj<NotificationService>;
    let mockNotificationNavigationService: jasmine.SpyObj<NotificationNavigationService>;
    let mockGameCleanupService: jasmine.SpyObj<GameCleanupService>;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockChatPlayerContext: jasmine.SpyObj<ChatPlayerContextService>;
    let mockChatService: jasmine.SpyObj<ChatRoomService>;
    let mockGameCanvasRendererService: jasmine.SpyObj<GameCanvasRendererService>;
    let mockGameJournalService: jasmine.SpyObj<GameJournalService>;
    let mockDebugModeStateService: jasmine.SpyObj<DebugModeStateService>;

    // Observables
    let gameEndedSubject: Subject<{ reason: GameEndReason; winnerId: string; channelId: string }>;
    let socketIdSubject: Subject<string>;
    let currentPlayerChangedSubject: Subject<any>;
    let nextPlayerChangedSubject: Subject<any>;

    beforeEach(() => {
        // Create subjects for observables
        gameEndedSubject = new Subject<{ reason: GameEndReason; winnerId: string; channelId: string }>();
        socketIdSubject = new Subject<string>();
        currentPlayerChangedSubject = new Subject<any>();
        nextPlayerChangedSubject = new Subject<any>();

        // Create mock services
        mockGameStateSocket = jasmine.createSpyObj('GameStateSocketService', ['onGameEnded', 'onCurrentPlayerChanged', 'onNextPlayerChanged']);
        mockSocketClient = jasmine.createSpyObj('SocketClientService', ['getSocketId$', 'connect', 'on']);
        mockNotificationService = jasmine.createSpyObj('NotificationService', ['showNotification']);
        mockNotificationNavigationService = jasmine.createSpyObj('NotificationNavigationService', ['showWarningAndNavigate']);
        mockGameCleanupService = jasmine.createSpyObj('GameCleanupService', ['cleanupGameState']);
        mockRouter = jasmine.createSpyObj('Router', ['navigate']);
        mockChatPlayerContext = jasmine.createSpyObj('ChatPlayerContextService', ['setGameMode']);
        mockChatService = jasmine.createSpyObj('ChatRoomService', ['clearMessagesUnlessTransitioning', 'clearMessages']);
        mockGameCanvasRendererService = jasmine.createSpyObj('GameCanvasRendererService', ['cleanup', 'initializeCanvas']);
        mockGameJournalService = jasmine.createSpyObj('GameJournalService', ['clear']);
        mockDebugModeStateService = jasmine.createSpyObj('DebugModeStateService', ['clear']);

        // Setup observable returns
        mockGameStateSocket.onGameEnded.and.returnValue(gameEndedSubject.asObservable());
        mockGameStateSocket.onCurrentPlayerChanged.and.returnValue(currentPlayerChangedSubject.asObservable());
        mockGameStateSocket.onNextPlayerChanged.and.returnValue(nextPlayerChangedSubject.asObservable());
        mockSocketClient.getSocketId$.and.returnValue(socketIdSubject.asObservable());

        TestBed.configureTestingModule({
            imports: [CommonModule],
            providers: [
                { provide: GameStateSocketService, useValue: mockGameStateSocket },
                { provide: SocketClientService, useValue: mockSocketClient },
                { provide: NotificationService, useValue: mockNotificationService },
                { provide: NotificationNavigationService, useValue: mockNotificationNavigationService },
                { provide: GameCleanupService, useValue: mockGameCleanupService },
                { provide: Router, useValue: mockRouter },
                { provide: ChatPlayerContextService, useValue: mockChatPlayerContext },
                { provide: ChatRoomService, useValue: mockChatService },
                { provide: GameCanvasRendererService, useValue: mockGameCanvasRendererService },
                { provide: GameJournalService, useValue: mockGameJournalService },
                { provide: DebugModeStateService, useValue: mockDebugModeStateService },
            ],
        });

        // Clear sessionStorage before each test
        sessionStorage.clear();

        fixture = TestBed.createComponent(GamePageComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('ngOnInit', () => {
        it('should set game mode, clear messages, and setup subscriptions', () => {
            // Arrange - spies already setup in beforeEach

            // Act
            component.ngOnInit();

            // Assert
            expect(mockChatPlayerContext.setGameMode).toHaveBeenCalledWith(true);
            expect(mockChatService.clearMessagesUnlessTransitioning).toHaveBeenCalled();
            expect(mockGameStateSocket.onGameEnded).toHaveBeenCalled();
            expect(mockSocketClient.getSocketId$).toHaveBeenCalled();
        });

        it('should check for refresh flag and handle it if present', () => {
            // Arrange
            sessionStorage.setItem('gamePageRefreshFlag', 'true');
            spyOn<any>(component, 'redirectToHomeOnRefresh');

            // Act
            component.ngOnInit();

            // Assert
            expect((component as any).redirectToHomeOnRefresh).toHaveBeenCalled();
            expect(sessionStorage.getItem('gamePageRefreshFlag')).toBeNull();
        });

        it('should not redirect if refresh flag is not present', () => {
            // Arrange
            spyOn<any>(component, 'redirectToHomeOnRefresh');

            // Act
            component.ngOnInit();

            // Assert
            expect((component as any).redirectToHomeOnRefresh).not.toHaveBeenCalled();
        });
    });

    describe('ngOnDestroy', () => {
        it('should cleanup resources', () => {
            // Arrange
            spyOn<any>(component['destroy$'], 'next');
            spyOn<any>(component['destroy$'], 'complete');

            // Act
            component.ngOnDestroy();

            // Assert
            expect(component['destroy$'].next).toHaveBeenCalled();
            expect(component['destroy$'].complete).toHaveBeenCalled();
            expect(mockGameCleanupService.cleanupGameState).toHaveBeenCalled();
            expect(mockGameJournalService.clear).toHaveBeenCalled();
            expect(mockDebugModeStateService.clear).toHaveBeenCalled();
        });
    });

    describe('handleBeforeUnload', () => {
        it('should set the refresh flag in sessionStorage', () => {
            // Act
            component.handleBeforeUnload();

            // Assert
            expect(sessionStorage.getItem('gamePageRefreshFlag')).toBe('true');
        });
    });

    describe('private methods', () => {
        describe('redirectToHomeOnRefresh', () => {
            it('should cleanup game state, clear messages and show warning', () => {
                // Act
                (component as any).redirectToHomeOnRefresh();

                // Assert
                expect(mockGameCleanupService.cleanupGameState).toHaveBeenCalled();
                expect(mockChatService.clearMessages).toHaveBeenCalled();
                expect(mockNotificationNavigationService.showWarningAndNavigate).toHaveBeenCalledWith(
                    GAME_DISCONNECTED_MESSAGES.title,
                    GAME_DISCONNECTED_MESSAGES.message,
                    ROUTES.home,
                );
            });
        });

        describe('setupSocketIdSubscription', () => {
            it('should subscribe to socket ID and update myId', () => {
                // Arrange
                const testSocketId = 'test-socket-id';
                component.ngOnInit(); // Setup subscription

                // Act
                socketIdSubject.next(testSocketId);

                // Assert
                expect((component as any).myId).toBe(testSocketId);
            });
        });

        describe('setupGameEndedSubscription', () => {
            it('should subscribe to game ended events and show notification', () => {
                // Arrange
                spyOn<any>(component, 'showGameEndedNotification');
                component.ngOnInit(); // Setup subscription
                const gameEndedData = { reason: GameEndReason.Completed, winnerId: 'player-1', channelId: 'channel-1' };

                // Act
                gameEndedSubject.next(gameEndedData);

                // Assert
                expect(sessionStorage.getItem('gamePageRefreshFlag')).toBeNull();
                expect((component as any).showGameEndedNotification).toHaveBeenCalledWith(gameEndedData.reason, false);
            });

            it('should handle when current player is the winner', () => {
                // Arrange
                spyOn<any>(component, 'showGameEndedNotification');
                component.ngOnInit(); // Setup subscription
                const mySocketId = 'my-socket-id';
                socketIdSubject.next(mySocketId);
                const gameEndedData = { reason: GameEndReason.Completed, winnerId: mySocketId, channelId: 'channel-1' };

                // Act
                gameEndedSubject.next(gameEndedData);

                // Assert
                expect((component as any).showGameEndedNotification).toHaveBeenCalledWith(gameEndedData.reason, true);
            });
        });

        describe('showGameEndedNotification', () => {
            it('should show victory notification when player is winner', fakeAsync(() => {
                // Arrange
                const reason = GameEndReason.Completed;
                const isWinner = true;

                // Act
                (component as any).showGameEndedNotification(reason, isWinner);
                tick(NOTIFICATION_TIMING.notificationRenderDelay); // Add tick to wait for setTimeout

                // Assert
                expect(mockNotificationService.showNotification).toHaveBeenCalledWith({
                    ...WARNING_NOTIFICATION_CONFIG,
                    title: GAME_MESSAGES.titles.victory,
                    message: GAME_MESSAGES.winner[reason],
                    contextType: NotificationContextType.Victory,
                });
                expect(mockGameCleanupService.cleanupGameState).toHaveBeenCalled();

                tick(GAME_END_NAVIGATION_DELAY);
                expect(mockRouter.navigate).toHaveBeenCalledWith([ROUTES.home]);
            }));

            it('should show game over notification when player is not winner', fakeAsync(() => {
                // Arrange
                const reason = GameEndReason.DefaultWin;
                const isWinner = false;

                // Act
                (component as any).showGameEndedNotification(reason, isWinner);
                tick(NOTIFICATION_TIMING.notificationRenderDelay); // Add tick to wait for setTimeout

                // Assert
                expect(mockNotificationService.showNotification).toHaveBeenCalledWith({
                    ...WARNING_NOTIFICATION_CONFIG,
                    title: GAME_MESSAGES.titles.gameOver,
                    message: GAME_MESSAGES.gameEnd[reason],
                    contextType: NotificationContextType.Defeat,
                });
                expect(mockGameCleanupService.cleanupGameState).toHaveBeenCalled();

                tick(GAME_END_NAVIGATION_DELAY);
                expect(mockRouter.navigate).toHaveBeenCalledWith([ROUTES.home]);
            }));

            it('should use default message when reason is not defined', fakeAsync(() => {
                // Arrange
                const reason = 'undefined-reason' as unknown as GameEndReason;
                const isWinner = true;

                // Act
                (component as any).showGameEndedNotification(reason, isWinner);
                tick(NOTIFICATION_TIMING.notificationRenderDelay); // Add tick to wait for setTimeout

                // Assert
                expect(mockNotificationService.showNotification).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        message: GAME_MESSAGES.winner.default,
                    }),
                );

                tick(GAME_END_NAVIGATION_DELAY);
            }));

            it('should use default message for loser when reason is not defined', fakeAsync(() => {
                // Arrange
                const reason = 'undefined-reason' as unknown as GameEndReason;
                const isWinner = false;

                // Act
                (component as any).showGameEndedNotification(reason, isWinner);
                tick(NOTIFICATION_TIMING.notificationRenderDelay); // Add tick to wait for setTimeout

                // Assert
                expect(mockNotificationService.showNotification).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        message: GAME_MESSAGES.gameEnd.default,
                    }),
                );

                tick(GAME_END_NAVIGATION_DELAY);
            }));
        });
    });
});
