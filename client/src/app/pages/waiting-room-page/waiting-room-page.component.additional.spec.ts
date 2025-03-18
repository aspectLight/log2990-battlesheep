// import { CommonModule } from '@angular/common';
// import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
// import { Router } from '@angular/router';
// import { WAITING_ROOM_MESSAGES, WaitingRoomError } from '@app/constants/game-session.constants';
// import { ROUTES } from '@app/constants/routes.constants';
// import { AccessCodeDisplayComponent } from '@app/directives/components/access-code-display/access-code-display.component';
// import { ChatRoomComponent } from '@app/directives/components/chat-room/chat-room.component';
// import { NotificationDialogComponent } from '@app/directives/components/notification-dialog/notification-dialog.component';
// import { WaitingRoomPlayerListComponent } from '@app/directives/components/waiting-room-player-list/waiting-room-player-list.component';
// import { HasRoleDirective } from '@app/directives/structural/has-role.directive';
// import { RoomEventType } from '@app/enums/connection.enum';
// import { GameBoardService } from '@app/services/game-board.service';
// import { LobbyFacadeService } from '@app/services/lobby/lobby-facade.service';
// import { NotificationNavigationService } from '@app/services/notification.service';
// import { UserRoleService } from '@app/services/user-role.service';
// import { GameInitializationSocketService } from '@app/services/websockets/game-initialization-socket.service';
// import { SocketClientService } from '@app/services/websockets/socket-client.service';
// import { WaitingRoomSocketService } from '@app/services/websockets/waiting-room-socket.service';
// import { GameInitializationResponseDto, LiveSessionDto } from '@common/dto/game-event.dto';
// import { RoomEndReason, RoomFailureReason, RoomLockStatusChangedDto } from '@common/dto/room-event.dto';
// import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
// import { WaitingRoomPageComponent } from './waiting-room-page.component';

// describe('WaitingRoomPageComponent - Additional Tests', () => {
//     let component: WaitingRoomPageComponent;
//     let fixture: ComponentFixture<WaitingRoomPageComponent>;
//     let lobbyFacadeMock: jasmine.SpyObj<LobbyFacadeService>;
//     let routerMock: jasmine.SpyObj<Router>;
//     let notificationServiceMock: jasmine.SpyObj<NotificationNavigationService>;
//     let gameInitSocketMock: jasmine.SpyObj<GameInitializationSocketService>;
//     let gameBoardMock: jasmine.SpyObj<GameBoardService>;
//     let socketClientMock: jasmine.SpyObj<SocketClientService>;
//     let waitingRoomSocketMock: jasmine.SpyObj<WaitingRoomSocketService>;

//     let roomEventsSubject: Subject<{ type: RoomEventType }>;
//     let socketIdSubject: BehaviorSubject<string | null>;
//     let roomLockStatusSubject: Subject<RoomLockStatusChangedDto>;
//     let gameInitializedSubject: Subject<GameInitializationResponseDto>;

//     const mockRoomId = 'test-room-id';

//     beforeEach(async () => {
//         roomEventsSubject = new Subject<{ type: RoomEventType }>();
//         socketIdSubject = new BehaviorSubject<string | null>(null);
//         roomLockStatusSubject = new Subject<RoomLockStatusChangedDto>();
//         gameInitializedSubject = new Subject<GameInitializationResponseDto>();

//         // Create spy objects for all dependencies
//         lobbyFacadeMock = jasmine.createSpyObj(
//             'LobbyFacadeService',
//             ['roomId', 'leaveRoom', 'startLiveSession', 'errorCode', 'clearErrorCode', 'cleanup'],
//             { roomEvents$: roomEventsSubject.asObservable() },
//         );
//         const userRoleServiceMock = jasmine.createSpyObj('UserRoleService', ['isCreator']);
//         routerMock = jasmine.createSpyObj('Router', ['navigate']);
//         notificationServiceMock = jasmine.createSpyObj('NotificationNavigationService', [
//             'showErrorAndNavigate',
//             'showWarningAndNavigate',
//             'showRoomEndedNotificationAndNavigate',
//         ]);
//         gameInitSocketMock = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized']);
//         gameBoardMock = jasmine.createSpyObj('GameBoardService', ['initializeFromGameInit']);
//         socketClientMock = jasmine.createSpyObj('SocketClientService', ['joinRoom', 'getSocketId$', 'registerPlayerWithRoom']);
//         waitingRoomSocketMock = jasmine.createSpyObj('WaitingRoomSocketService', ['lockRoom', 'unlockRoom', 'onRoomLockStatusChanged']);

//         // Configure mock return values
//         lobbyFacadeMock.roomId.and.returnValue(mockRoomId);
//         lobbyFacadeMock.errorCode.and.returnValue(null);
//         userRoleServiceMock.isCreator.and.returnValue(true);
//         socketClientMock.getSocketId$.and.returnValue(socketIdSubject.asObservable());
//         waitingRoomSocketMock.onRoomLockStatusChanged.and.returnValue(roomLockStatusSubject.asObservable());
//         gameInitSocketMock.onGameInitialized.and.returnValue(gameInitializedSubject.asObservable());

//         await TestBed.configureTestingModule({
//             imports: [CommonModule, WaitingRoomPageComponent],
//             providers: [
//                 { provide: LobbyFacadeService, useValue: lobbyFacadeMock },
//                 { provide: UserRoleService, useValue: userRoleServiceMock },
//                 { provide: Router, useValue: routerMock },
//                 { provide: NotificationNavigationService, useValue: notificationServiceMock },
//                 { provide: GameInitializationSocketService, useValue: gameInitSocketMock },
//                 { provide: GameBoardService, useValue: gameBoardMock },
//                 { provide: SocketClientService, useValue: socketClientMock },
//                 { provide: WaitingRoomSocketService, useValue: waitingRoomSocketMock },
//             ],
//         })
//             .overrideComponent(WaitingRoomPageComponent, {
//                 remove: {
//                     imports: [
//                         WaitingRoomPlayerListComponent,
//                         AccessCodeDisplayComponent,
//                         HasRoleDirective,
//                         NotificationDialogComponent,
//                         ChatRoomComponent,
//                     ],
//                 },
//                 add: { imports: [CommonModule] },
//             })
//             .compileComponents();

//         fixture = TestBed.createComponent(WaitingRoomPageComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     describe('Game start operations', () => {
//         it('should handle game start scenarios', fakeAsync(() => {
//             // Test with null roomId
//             lobbyFacadeMock.roomId.and.returnValue(null);
//             const handleErrorSpy = jasmine.createSpy('handleError');
//             component['handleError'] = handleErrorSpy;
//             component.startGame();
//             expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.RoomNotFound);

//             // Test with unlocked room
//             lobbyFacadeMock.roomId.and.returnValue(mockRoomId);
//             component['pageState'].set({
//                 isStartingGame: false,
//                 error: null,
//                 isRoomLocked: false,
//                 isToggling: false,
//                 isLeavingRoom: false,
//             });
//             component.startGame();
//             expect(notificationServiceMock.showWarningAndNavigate).toHaveBeenCalledWith(
//                 'Room Not Locked',
//                 'Please lock the room before starting the game',
//                 '',
//             );

//             // Test successful start
//             component['pageState'].set({
//                 isStartingGame: false,
//                 error: null,
//                 isRoomLocked: true,
//                 isToggling: false,
//                 isLeavingRoom: false,
//             });
//             lobbyFacadeMock.startLiveSession.and.returnValue(of(void 0));
//             component.startGame();
//             tick();
//             expect(lobbyFacadeMock.startLiveSession).toHaveBeenCalledWith(mockRoomId);
//             expect(component['pageState']().isStartingGame).toBeTrue();

//             // Test error during start
//             component['pageState'].set({
//                 isStartingGame: false,
//                 error: null,
//                 isRoomLocked: true,
//                 isToggling: false,
//                 isLeavingRoom: false,
//             });
//             lobbyFacadeMock.startLiveSession.and.returnValue(throwError(() => new Error('Network error')));
//             handleErrorSpy.calls.reset();
//             component.startGame();
//             tick();
//             expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.StartGameFailed);
//             expect(component['pageState']().isStartingGame).toBeFalse();
//         }));
//     });

//     describe('Event handling', () => {
//         it('should update room lock status on events', () => {
//             roomLockStatusSubject.next({ roomId: mockRoomId, isLocked: true });
//             expect(component['pageState']().isRoomLocked).toBeTrue();
//             roomLockStatusSubject.next({ roomId: mockRoomId, isLocked: false });
//             expect(component['pageState']().isRoomLocked).toBeFalse();
//         });

//         it('should handle room joining correctly', () => {
//             const mockSocketId = 'test-socket-id';
//             socketIdSubject.next(mockSocketId);
//             expect(socketClientMock.joinRoom).toHaveBeenCalledWith(mockRoomId);
//             expect(socketClientMock.registerPlayerWithRoom).toHaveBeenCalledWith(mockRoomId, mockSocketId);

//             socketClientMock.joinRoom.calls.reset();
//             socketClientMock.registerPlayerWithRoom.calls.reset();
//             socketIdSubject.next(null);
//             expect(socketClientMock.joinRoom).toHaveBeenCalledWith(mockRoomId);
//             expect(socketClientMock.registerPlayerWithRoom).not.toHaveBeenCalled();
//         });

//         it('should handle various room events', () => {
//             // Test AdminLeft event
//             const handleRoomEndedSpy = jasmine.createSpy('handleRoomEnded');
//             component['handleRoomEnded'] = handleRoomEndedSpy;
//             roomEventsSubject.next({ type: RoomEventType.AdminLeft });
//             expect(handleRoomEndedSpy).toHaveBeenCalledWith(RoomEndReason.HostLeft);

//             // Test PlayerKicked event
//             const handleErrorSpy = jasmine.createSpy('handleError');
//             component['handleError'] = handleErrorSpy;
//             roomEventsSubject.next({ type: RoomEventType.PlayerKicked });
//             expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.PlayerKicked);

//             // Test RoomClosed event
//             handleErrorSpy.calls.reset();
//             roomEventsSubject.next({ type: RoomEventType.RoomClosed });
//             expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.RoomClosed);

//             // Test GameStarted event
//             component['pageState'].set({
//                 isStartingGame: false,
//                 error: null,
//                 isRoomLocked: true,
//                 isToggling: false,
//                 isLeavingRoom: false,
//             });
//             roomEventsSubject.next({ type: RoomEventType.GameStarted });
//             expect(component['pageState']().isStartingGame).toBeTrue();

//             // Test Error event when starting game
//             handleErrorSpy.calls.reset();
//             component['pageState'].set({
//                 isStartingGame: true,
//                 error: null,
//                 isRoomLocked: true,
//                 isToggling: false,
//                 isLeavingRoom: false,
//             });
//             roomEventsSubject.next({ type: RoomEventType.Error });
//             expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.StartGameFailed);

//             // Test Error event when not starting game
//             handleErrorSpy.calls.reset();
//             component['pageState'].set({
//                 isStartingGame: false,
//                 error: null,
//                 isRoomLocked: true,
//                 isToggling: false,
//                 isLeavingRoom: false,
//             });
//             roomEventsSubject.next({ type: RoomEventType.Error });
//             expect(handleErrorSpy).not.toHaveBeenCalled();
//         });
//     });

//     describe('Error and notification handling', () => {
//         it('should handle room ended events', () => {
//             spyOn(sessionStorage, 'removeItem');
//             component['handleRoomEnded'](RoomEndReason.HostLeft);
//             expect(sessionStorage.removeItem).toHaveBeenCalledWith('waitingRoomRefreshFlag');
//             expect(notificationServiceMock.showRoomEndedNotificationAndNavigate).toHaveBeenCalledWith(RoomEndReason.HostLeft, ROUTES.home);
//         });

//         it('should handle errors appropriately', () => {
//             // Test basic error handling
//             spyOn(sessionStorage, 'removeItem');
//             const showNotificationSpy = jasmine.createSpy('showNotificationForError');
//             component['showNotificationForError'] = showNotificationSpy;
//             component['handleError'](WaitingRoomError.RoomNotFound);
//             expect(sessionStorage.removeItem).toHaveBeenCalledWith('waitingRoomRefreshFlag');
//             expect(component['pageState']().error).toBe(WaitingRoomError.RoomNotFound);

//             // Test clearing lobby error code
//             lobbyFacadeMock.errorCode.and.returnValue('some-error' as RoomFailureReason);
//             component['handleError'](WaitingRoomError.RoomNotFound);
//             expect(lobbyFacadeMock.clearErrorCode).toHaveBeenCalled();

//             // Test player count errors (no navigation)
//             showNotificationSpy.calls.reset();
//             component['handleError'](WaitingRoomError.NotEnoughPlayers);
//             expect(showNotificationSpy).toHaveBeenCalledWith(WaitingRoomError.NotEnoughPlayers, false);
//             showNotificationSpy.calls.reset();
//             component['handleError'](WaitingRoomError.TooManyPlayers);
//             expect(showNotificationSpy).toHaveBeenCalledWith(WaitingRoomError.TooManyPlayers, false);

//             // Test other errors (with navigation)
//             showNotificationSpy.calls.reset();
//             component['handleError'](WaitingRoomError.RoomNotFound);
//             expect(showNotificationSpy).toHaveBeenCalledWith(WaitingRoomError.RoomNotFound, true);
//         });

//         it('should show appropriate notifications for errors', () => {
//             // Test with navigation
//             const errorInfo = WAITING_ROOM_MESSAGES.errors[WaitingRoomError.RoomNotFound];
//             component['showNotificationForError'](WaitingRoomError.RoomNotFound, true);
//             expect(notificationServiceMock.showErrorAndNavigate).toHaveBeenCalledWith(errorInfo.title, errorInfo.message, ROUTES.home);

//             // Test without navigation
//             const errorInfo2 = WAITING_ROOM_MESSAGES.errors[WaitingRoomError.NotEnoughPlayers];
//             component['showNotificationForError'](WaitingRoomError.NotEnoughPlayers, false);
//             expect(notificationServiceMock.showErrorAndNavigate).toHaveBeenCalledWith(errorInfo2.title, errorInfo2.message, '');
//         });
//     });

//     describe('Game initialization', () => {
//         it('should handle game initialization scenarios', fakeAsync(() => {
//             // Test successful initialization
//             const mockLiveSession = { worldMap: {}, participants: [] } as unknown as LiveSessionDto;
//             const gameInitData = {
//                 success: true,
//                 sessionId: 'test-session-id',
//                 liveSession: mockLiveSession,
//             } as GameInitializationResponseDto;

//             spyOn(sessionStorage, 'removeItem');
//             gameBoardMock.initializeFromGameInit.and.resolveTo(void 0);

//             gameInitializedSubject.next(gameInitData);
//             tick();

//             expect(sessionStorage.removeItem).toHaveBeenCalledWith('waitingRoomRefreshFlag');
//             expect(gameBoardMock.initializeFromGameInit).toHaveBeenCalledWith(gameInitData);
//             expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.game]);

//             // Test initialization failure
//             const handleErrorSpy = jasmine.createSpy('handleError');
//             component['handleError'] = handleErrorSpy;

//             gameBoardMock.initializeFromGameInit.and.rejectWith(new Error('Initialization error'));

//             gameInitializedSubject.next(gameInitData);
//             tick();

//             expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.StartGameFailed);

//             // Test observable error
//             handleErrorSpy.calls.reset();
//             gameInitializedSubject.error(new Error('Observable error'));
//             expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.StartGameFailed);
//         }));
//     });
// });
