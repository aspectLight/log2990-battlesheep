/* eslint-disable max-classes-per-file */
/* eslint-disable max-lines */
import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router } from '@angular/router';
import { WAITING_ROOM_MESSAGES } from '@app/constants/game-session.constants';
import { WAITING_ROOM_NOTIFICATIONS } from '@app/constants/notification.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { RoomEventType } from '@app/enums/connection.enum';
import { WaitingRoomError } from '@app/enums/session.enum';
import { ChatPlayerContextService } from '@app/services/chat-player-context/chat-player-context.service';
import { ChatRoomService } from '@app/services/chat-room/chat-room.service';
import { GameBoardService } from '@app/services/game-board/game-board.service';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { NotificationNavigationService } from '@app/services/notification-navigation/notification-navigation.service';
import { RoomLockService } from '@app/services/room-lock/room-lock.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { GameInitializationResponseDto, LiveSessionDto } from '@common/dtos/game-event.dto';
import { RoomEndReason, RoomFailureReason } from '@common/dtos/room-event.dto';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import { WaitingRoomPageComponent } from './waiting-room-page.component';

// Mock Child Components
@Component({ selector: 'app-waiting-room-player-list', template: '' })
class MockWaitingRoomPlayerListComponent {}

@Component({ selector: 'app-access-code-display', template: '' })
class MockAccessCodeDisplayComponent {}

@Component({ selector: 'app-notification-dialog', template: '' })
class MockNotificationDialogComponent {}

@Component({ selector: 'app-chat-room', template: '' })
class MockChatRoomComponent {}

fdescribe('WaitingRoomPageComponent', () => {
    let component: WaitingRoomPageComponent;
    let fixture: ComponentFixture<WaitingRoomPageComponent>;

    // Constants for testing
    const DEFAULT_PLAYER_COUNT = 2;
    const MAX_PLAYERS_COUNT = 4;

    // Mock services
    let lobbyFacadeMock: jasmine.SpyObj<LobbyFacadeService>;
    let routerMock: jasmine.SpyObj<Router>;
    let notificationServiceMock: jasmine.SpyObj<NotificationNavigationService>;
    let gameInitSocketMock: jasmine.SpyObj<GameInitializationSocketService>;
    let gameBoardMock: jasmine.SpyObj<GameBoardService>;
    let socketClientMock: jasmine.SpyObj<SocketClientService>;
    let roomLockServiceMock: jasmine.SpyObj<RoomLockService>;
    let userRoleServiceMock: jasmine.SpyObj<UserRoleService>;
    let chatPlayerContextMock: jasmine.SpyObj<ChatPlayerContextService>;
    let chatServiceMock: jasmine.SpyObj<ChatRoomService>;

    // Mock subjects
    let roomEventsSubject: Subject<{ type: RoomEventType }>;
    let socketIdSubject: BehaviorSubject<string | null>;
    let gameInitializedSubject: Subject<GameInitializationResponseDto>;

    const mockRoomId = 'test-room-id';

    beforeEach(async () => {
        // Initialize subjects
        roomEventsSubject = new Subject<{ type: RoomEventType }>();
        socketIdSubject = new BehaviorSubject<string | null>(null);
        gameInitializedSubject = new Subject<GameInitializationResponseDto>();

        // Create mock services
        lobbyFacadeMock = jasmine.createSpyObj(
            'LobbyFacadeService',
            ['roomId', 'leaveRoom', 'startLiveSession', 'errorCode', 'clearErrorCode', 'cleanup'],
            {
                roomEvents$: roomEventsSubject.asObservable(),
                isHost: signal(true),
                players: signal([]),
            },
        );

        userRoleServiceMock = jasmine.createSpyObj('UserRoleService', [], {
            isCreator: signal(true),
        });

        roomLockServiceMock = jasmine.createSpyObj('RoomLockService', ['toggleRoomLock', 'cleanup', 'isUnlockButtonDisabled'], {
            isRoomLocked: signal(false),
            isTogglingLock: signal(false),
            playerCount: signal(DEFAULT_PLAYER_COUNT),
            maxPlayers: signal(MAX_PLAYERS_COUNT),
            isManuallyLocked: signal(false),
            isAtMaxCapacity: signal(false),
        });

        routerMock = jasmine.createSpyObj('Router', ['navigate']);

        notificationServiceMock = jasmine.createSpyObj('NotificationNavigationService', [
            'showErrorAndNavigate',
            'showWarningAndNavigate',
            'showRoomEndedNotificationAndNavigate',
        ]);

        gameInitSocketMock = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized']);

        gameBoardMock = jasmine.createSpyObj('GameBoardService', ['initializeFromGameInit']);

        socketClientMock = jasmine.createSpyObj('SocketClientService', ['registerPlayerWithRoom', 'getSocketId$']);

        chatPlayerContextMock = jasmine.createSpyObj('ChatPlayerContextService', ['setGameMode']);
        chatServiceMock = jasmine.createSpyObj('ChatRoomService', ['clearMessagesUnlessTransitioning', 'markTransitioningToGame'], {
            messages: signal([]),
        });

        // Configure default mock return values
        lobbyFacadeMock.roomId.and.returnValue(mockRoomId);
        lobbyFacadeMock.errorCode.and.returnValue(null);
        roomLockServiceMock.isUnlockButtonDisabled.and.returnValue(false);
        socketClientMock.getSocketId$.and.returnValue(socketIdSubject.asObservable());
        gameInitSocketMock.onGameInitialized.and.returnValue(gameInitializedSubject.asObservable());

        await TestBed.configureTestingModule({
            imports: [
                CommonModule,
                WaitingRoomPageComponent,
                // Add mock components back to imports
                MockWaitingRoomPlayerListComponent,
                MockAccessCodeDisplayComponent,
                MockNotificationDialogComponent,
                MockChatRoomComponent,
            ],
            providers: [
                provideNoopAnimations(),
                { provide: LobbyFacadeService, useValue: lobbyFacadeMock },
                { provide: UserRoleService, useValue: userRoleServiceMock },
                { provide: Router, useValue: routerMock },
                { provide: NotificationNavigationService, useValue: notificationServiceMock },
                { provide: GameInitializationSocketService, useValue: gameInitSocketMock },
                { provide: GameBoardService, useValue: gameBoardMock },
                { provide: SocketClientService, useValue: socketClientMock },
                { provide: RoomLockService, useValue: roomLockServiceMock },
                { provide: ChatPlayerContextService, useValue: chatPlayerContextMock },
                { provide: ChatRoomService, useValue: chatServiceMock },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(WaitingRoomPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('Initialization and Lifecycle', () => {
        it('should check for refresh and setup room joining on init', () => {
            const checkForRefreshSpy = spyOn<any>(component, 'checkForRefresh');
            const setupRoomJoiningSpy = spyOn<any>(component, 'setupRoomJoining');

            component.ngOnInit();

            expect(checkForRefreshSpy).toHaveBeenCalled();
            expect(setupRoomJoiningSpy).toHaveBeenCalled();
            expect(chatPlayerContextMock.setGameMode).toHaveBeenCalledWith(false);
            expect(chatServiceMock.clearMessagesUnlessTransitioning).toHaveBeenCalled();
        });

        it('should handle refresh flag correctly', () => {
            // Test with refresh flag present
            spyOn(sessionStorage, 'getItem').and.returnValue('true');
            spyOn(sessionStorage, 'removeItem');
            const redirectSpy = spyOn<any>(component, 'redirectToHomeOnRefresh');

            (component as any).checkForRefresh();

            expect(sessionStorage.getItem).toHaveBeenCalledWith('waitingRoomRefreshFlag');
            expect(sessionStorage.removeItem).toHaveBeenCalledWith('waitingRoomRefreshFlag');
            expect(redirectSpy).toHaveBeenCalled();

            // Test with no refresh flag
            (sessionStorage.getItem as jasmine.Spy).and.returnValue(null);
            redirectSpy.calls.reset();

            (component as any).checkForRefresh();

            expect(redirectSpy).not.toHaveBeenCalled();
        });

        it('should call cleanup on destroy', () => {
            component.ngOnDestroy();

            expect(lobbyFacadeMock.cleanup).toHaveBeenCalled();
            expect(roomLockServiceMock.cleanup).toHaveBeenCalled();
        });

        it('should set refresh flag on beforeunload', () => {
            spyOn(sessionStorage, 'setItem');

            component.onBeforeUnload();

            expect(sessionStorage.setItem).toHaveBeenCalledWith('waitingRoomRefreshFlag', 'true');
        });

        it('should redirect to home on refresh', () => {
            (component as any).redirectToHomeOnRefresh();

            expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);
            expect(notificationServiceMock.showWarningAndNavigate).toHaveBeenCalledWith(
                WAITING_ROOM_NOTIFICATIONS.pageRefreshed.title,
                WAITING_ROOM_NOTIFICATIONS.pageRefreshed.message,
                ROUTES.home,
            );
        });

        it('should setup room joining with socket connection', fakeAsync(() => {
            // Reset any previous calls
            socketClientMock.registerPlayerWithRoom.calls.reset();
            const mockSocketId = 'test-socket-id';

            // Run setup
            (component as any).setupRoomJoining();

            // No socket ID yet
            expect(socketClientMock.registerPlayerWithRoom).not.toHaveBeenCalled();

            // Emit socket ID
            socketIdSubject.next(mockSocketId);
            tick();

            expect(socketClientMock.registerPlayerWithRoom).toHaveBeenCalledWith(mockRoomId, mockSocketId);
        }));
    });

    describe('Room lock operations', () => {
        it('should handle error when roomId is null during toggle', async () => {
            const handleErrorSpy = spyOn<any>(component, 'handleError');
            roomLockServiceMock.toggleRoomLock.and.rejectWith(new Error('Room not found'));

            await component.toggleRoomLock();

            expect(roomLockServiceMock.toggleRoomLock).toHaveBeenCalled();
            expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.RoomNotFound);
        });

        it('should toggle room lock successfully', async () => {
            roomLockServiceMock.toggleRoomLock.and.resolveTo();

            await component.toggleRoomLock();

            expect(roomLockServiceMock.toggleRoomLock).toHaveBeenCalled();
        });

        it('should check if unlock button is disabled', () => {
            roomLockServiceMock.isUnlockButtonDisabled.and.returnValue(true);

            const result = component.isUnlockButtonDisabled();

            expect(roomLockServiceMock.isUnlockButtonDisabled).toHaveBeenCalled();
            expect(result).toBeTrue();
        });
    });

    describe('Room management', () => {
        it('should handle leaving room when roomId is null', async () => {
            lobbyFacadeMock.roomId.and.returnValue(null);
            const handleErrorSpy = spyOn<any>(component, 'handleError');

            await component.leaveRoom();

            expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.RoomNotFound);
            expect(lobbyFacadeMock.leaveRoom).not.toHaveBeenCalled();
        });

        it('should handle successful room leaving', fakeAsync(() => {
            lobbyFacadeMock.leaveRoom.and.returnValue(of(void 0));

            component.leaveRoom();
            tick();

            expect(lobbyFacadeMock.leaveRoom).toHaveBeenCalledWith(mockRoomId);
            expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);
        }));

        it('should handle errors during room leaving', fakeAsync(() => {
            lobbyFacadeMock.leaveRoom.and.returnValue(throwError(() => new Error('Network error')));

            component.leaveRoom();
            tick();

            expect(notificationServiceMock.showErrorAndNavigate).toHaveBeenCalledWith(
                WAITING_ROOM_NOTIFICATIONS.leaveError.title,
                WAITING_ROOM_NOTIFICATIONS.leaveError.message,
                '',
            );
        }));
    });

    describe('Game start operations', () => {
        it('should handle error when roomId is null during game start', async () => {
            lobbyFacadeMock.roomId.and.returnValue(null);
            const handleErrorSpy = spyOn<any>(component, 'handleError');

            await component.startGame();

            expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.RoomNotFound);
            expect(lobbyFacadeMock.startLiveSession).not.toHaveBeenCalled();
        });

        it('should prevent game start when room is not locked', async () => {
            // Setup room as unlocked
            (roomLockServiceMock.isRoomLocked as any).set(false);
            fixture.detectChanges();

            await component.startGame();

            expect(notificationServiceMock.showWarningAndNavigate).toHaveBeenCalledWith(
                WAITING_ROOM_NOTIFICATIONS.roomNotLocked.title,
                WAITING_ROOM_NOTIFICATIONS.roomNotLocked.message,
                '',
            );
            expect(lobbyFacadeMock.startLiveSession).not.toHaveBeenCalled();
        });

        it('should handle successful game start', fakeAsync(() => {
            // Setup room as locked
            (roomLockServiceMock.isRoomLocked as any).set(true);
            fixture.detectChanges();

            lobbyFacadeMock.startLiveSession.and.returnValue(of(void 0));

            component.startGame();
            tick();

            expect(lobbyFacadeMock.startLiveSession).toHaveBeenCalledWith(mockRoomId);
        }));

        it('should handle errors during game start', fakeAsync(() => {
            // Setup room as locked
            (roomLockServiceMock.isRoomLocked as any).set(true);
            fixture.detectChanges();

            lobbyFacadeMock.startLiveSession.and.returnValue(throwError(() => new Error('Network error')));
            const handleErrorSpy = spyOn<any>(component, 'handleError');

            component.startGame();
            tick();

            expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.StartGameFailed);
        }));
    });

    describe('Event handling', () => {
        it('should handle AdminLeft event', () => {
            const handleRoomEndedSpy = spyOn<any>(component, 'handleRoomEnded');

            roomEventsSubject.next({ type: RoomEventType.AdminLeft });

            expect(handleRoomEndedSpy).toHaveBeenCalledWith(RoomEndReason.HostLeft);
        });

        it('should handle PlayerKicked event', () => {
            const handleErrorSpy = spyOn<any>(component, 'handleError');

            roomEventsSubject.next({ type: RoomEventType.PlayerKicked });

            expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.PlayerKicked);
        });

        it('should handle RoomClosed event', () => {
            const handleErrorSpy = spyOn<any>(component, 'handleError');

            roomEventsSubject.next({ type: RoomEventType.RoomClosed });

            expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.RoomClosed);
        });

        it('should handle GameStarted event', () => {
            roomEventsSubject.next({ type: RoomEventType.GameStarted });

            expect(component.isStartingGame()).toBeTrue();
        });

        it('should handle Error event during game start', () => {
            // Set isStartingGame to true
            (component['pageState'] as any).set({
                isStartingGame: true,
                error: null,
                isLeavingRoom: false,
            });
            fixture.detectChanges();

            const handleErrorSpy = spyOn<any>(component, 'handleError');

            roomEventsSubject.next({ type: RoomEventType.Error });

            expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.StartGameFailed);
        });

        it('should ignore Error event when not starting game', () => {
            // Set isStartingGame to false
            (component['pageState'] as any).set({
                isStartingGame: false,
                error: null,
                isLeavingRoom: false,
            });
            fixture.detectChanges();

            const handleErrorSpy = spyOn<any>(component, 'handleError');

            roomEventsSubject.next({ type: RoomEventType.Error });

            expect(handleErrorSpy).not.toHaveBeenCalled();
        });
    });

    describe('Error handling', () => {
        it('should handle room ended events', () => {
            spyOn(sessionStorage, 'removeItem');

            (component as any).handleRoomEnded(RoomEndReason.HostLeft);

            expect(sessionStorage.removeItem).toHaveBeenCalledWith('waitingRoomRefreshFlag');
            expect(notificationServiceMock.showRoomEndedNotificationAndNavigate).toHaveBeenCalledWith(RoomEndReason.HostLeft, ROUTES.home);
        });

        it('should handle errors and clear session storage', () => {
            spyOn(sessionStorage, 'removeItem');
            spyOn<any>(component, 'showNotificationForError');

            (component as any).handleError(WaitingRoomError.RoomNotFound);

            expect(sessionStorage.removeItem).toHaveBeenCalledWith('waitingRoomRefreshFlag');
            expect((component as any).pageState().error).toBe(WaitingRoomError.RoomNotFound);
        });

        it('should clear lobby error codes when handling errors', () => {
            lobbyFacadeMock.errorCode.and.returnValue('some-error' as RoomFailureReason);
            spyOn<any>(component, 'showNotificationForError');

            (component as any).handleError(WaitingRoomError.RoomNotFound);

            expect(lobbyFacadeMock.clearErrorCode).toHaveBeenCalled();
        });

        it('should show notifications without navigation for player count errors', () => {
            spyOn<any>(component, 'showNotificationForError');

            (component as any).handleError(WaitingRoomError.NotEnoughPlayers);

            expect((component as any).showNotificationForError).toHaveBeenCalledWith(WaitingRoomError.NotEnoughPlayers, false);

            (component as any).showNotificationForError.calls.reset();
            (component as any).handleError(WaitingRoomError.TooManyPlayers);

            expect((component as any).showNotificationForError).toHaveBeenCalledWith(WaitingRoomError.TooManyPlayers, false);
        });

        it('should show notifications with navigation for other errors', () => {
            spyOn<any>(component, 'showNotificationForError');

            (component as any).handleError(WaitingRoomError.RoomNotFound);

            expect((component as any).showNotificationForError).toHaveBeenCalledWith(WaitingRoomError.RoomNotFound, true);
        });

        it('should display appropriate error notifications', () => {
            // Test with navigation
            const errorInfo = WAITING_ROOM_MESSAGES.errors[WaitingRoomError.RoomNotFound];

            (component as any).showNotificationForError(WaitingRoomError.RoomNotFound, true);

            expect(notificationServiceMock.showErrorAndNavigate).toHaveBeenCalledWith(errorInfo.title, errorInfo.message, ROUTES.home);

            // Test without navigation
            notificationServiceMock.showErrorAndNavigate.calls.reset();
            const errorInfo2 = WAITING_ROOM_MESSAGES.errors[WaitingRoomError.NotEnoughPlayers];

            (component as any).showNotificationForError(WaitingRoomError.NotEnoughPlayers, false);

            expect(notificationServiceMock.showErrorAndNavigate).toHaveBeenCalledWith(errorInfo2.title, errorInfo2.message, '');
        });
    });

    describe('Game initialization', () => {
        it('should handle successful game initialization', fakeAsync(() => {
            const mockLiveSession = { worldMap: {}, participants: [] } as unknown as LiveSessionDto;
            const gameInitData = {
                success: true,
                sessionId: 'test-session-id',
                liveSession: mockLiveSession,
            } as GameInitializationResponseDto;

            spyOn(sessionStorage, 'removeItem');
            gameBoardMock.initializeFromGameInit.and.resolveTo(void 0);

            gameInitializedSubject.next(gameInitData);
            tick();

            expect(sessionStorage.removeItem).toHaveBeenCalledWith('waitingRoomRefreshFlag');
            expect(gameBoardMock.initializeFromGameInit).toHaveBeenCalledWith(gameInitData);
            expect(chatServiceMock.markTransitioningToGame).toHaveBeenCalled();
            expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.game]);
        }));

        it('should handle game initialization failure', fakeAsync(() => {
            const mockLiveSession = { worldMap: {}, participants: [] } as unknown as LiveSessionDto;
            const gameInitData = {
                success: true,
                sessionId: 'test-session-id',
                liveSession: mockLiveSession,
            } as GameInitializationResponseDto;

            gameBoardMock.initializeFromGameInit.and.rejectWith(new Error('Initialization error'));
            const handleErrorSpy = spyOn<any>(component, 'handleError');

            gameInitializedSubject.next(gameInitData);
            tick();

            expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.StartGameFailed);
        }));

        it('should handle game initialization observable error', () => {
            const handleErrorSpy = spyOn<any>(component, 'handleError');

            gameInitializedSubject.error(new Error('Observable error'));

            expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.StartGameFailed);
        });
    });

    describe('UI status signals', () => {
        it('should compute isCreator correctly', () => {
            (userRoleServiceMock.isCreator as any).set(true);
            fixture.detectChanges();
            expect(component.isCreator()).toBeTrue();

            (userRoleServiceMock.isCreator as any).set(false);
            fixture.detectChanges();
            expect(component.isCreator()).toBeFalse();
        });

        it('should compute isStartingGame correctly', () => {
            (component['pageState'] as any).set({
                isStartingGame: true,
                error: null,
                isLeavingRoom: false,
            });
            fixture.detectChanges();
            expect(component.isStartingGame()).toBeTrue();

            (component['pageState'] as any).set({
                isStartingGame: false,
                error: null,
                isLeavingRoom: false,
            });
            fixture.detectChanges();
            expect(component.isStartingGame()).toBeFalse();
        });

        it('should compute isLeavingRoom correctly', () => {
            (component['pageState'] as any).set({
                isStartingGame: false,
                error: null,
                isLeavingRoom: true,
            });
            fixture.detectChanges();
            expect(component.isLeavingRoom()).toBeTrue();

            (component['pageState'] as any).set({
                isStartingGame: false,
                error: null,
                isLeavingRoom: false,
            });
            fixture.detectChanges();
            expect(component.isLeavingRoom()).toBeFalse();
        });

        it('should compute gameStartError correctly', () => {
            (component['pageState'] as any).set({
                isStartingGame: false,
                error: WaitingRoomError.RoomNotFound,
                isLeavingRoom: false,
            });
            fixture.detectChanges();

            const expectedErrorMessage = WAITING_ROOM_MESSAGES.errors[WaitingRoomError.RoomNotFound].message;
            expect(component.gameStartError()).toBe(expectedErrorMessage);

            (component['pageState'] as any).set({
                isStartingGame: false,
                error: null,
                isLeavingRoom: false,
            });
            fixture.detectChanges();
            expect(component.gameStartError()).toBeNull();
        });

        it('should compute isLoading correctly', () => {
            // When starting game
            (component['pageState'] as any).set({
                isStartingGame: true,
                error: null,
                isLeavingRoom: false,
            });
            (roomLockServiceMock.isTogglingLock as any).set(false);
            fixture.detectChanges();
            expect(component.isLoading()).toBeTrue();

            // When toggling lock
            (component['pageState'] as any).set({
                isStartingGame: false,
                error: null,
                isLeavingRoom: false,
            });
            (roomLockServiceMock.isTogglingLock as any).set(true);
            fixture.detectChanges();
            expect(component.isLoading()).toBeTrue();

            // When not loading
            (component['pageState'] as any).set({
                isStartingGame: false,
                error: null,
                isLeavingRoom: false,
            });
            (roomLockServiceMock.isTogglingLock as any).set(false);
            fixture.detectChanges();
            expect(component.isLoading()).toBeFalse();
        });

        it('should compute hasOnlyOnePlayer correctly', () => {
            (roomLockServiceMock.playerCount as any).set(1);
            fixture.detectChanges();
            expect(component.hasOnlyOnePlayer()).toBeTrue();

            (roomLockServiceMock.playerCount as any).set(DEFAULT_PLAYER_COUNT);
            fixture.detectChanges();
            expect(component.hasOnlyOnePlayer()).toBeFalse();
        });
    });
});
