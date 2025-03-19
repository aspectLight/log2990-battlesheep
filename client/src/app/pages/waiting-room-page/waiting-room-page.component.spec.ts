// import { CommonModule } from '@angular/common';
// import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
// import { Router } from '@angular/router';
// import { WaitingRoomError } from '@app/constants/game-session.constants';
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
// import { GameInitializationResponseDto } from '@common/dtos/game-event.dto';
// import { RoomLockStatusChangedDto } from '@common/dtos/room-event.dto';
// import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
// import { WaitingRoomPageComponent } from './waiting-room-page.component';

// describe('WaitingRoomPageComponent - Core Tests', () => {
//     let component: WaitingRoomPageComponent;
//     let fixture: ComponentFixture<WaitingRoomPageComponent>;
//     let lobbyFacadeMock: jasmine.SpyObj<LobbyFacadeService>;
//     let routerMock: jasmine.SpyObj<Router>;
//     let notificationServiceMock: jasmine.SpyObj<NotificationNavigationService>;
//     let socketClientMock: jasmine.SpyObj<SocketClientService>;
//     let waitingRoomSocketMock: jasmine.SpyObj<WaitingRoomSocketService>;
//     let gameInitSocketMock: jasmine.SpyObj<GameInitializationSocketService>;
//     let mockRoomId: string;

//     beforeEach(async () => {
//         mockRoomId = 'test-room-id';
//         const roomEventsSubject = new Subject<{ type: RoomEventType }>();
//         const socketIdSubject = new BehaviorSubject<string | null>(null);
//         const roomLockStatusSubject = new Subject<RoomLockStatusChangedDto>();
//         const gameInitSubject = new Subject<GameInitializationResponseDto>();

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
//         const gameBoardMock = jasmine.createSpyObj('GameBoardService', ['initializeFromGameInit']);
//         socketClientMock = jasmine.createSpyObj('SocketClientService', ['joinRoom', 'getSocketId$', 'registerPlayerWithRoom']);
//         waitingRoomSocketMock = jasmine.createSpyObj('WaitingRoomSocketService', ['lockRoom', 'unlockRoom', 'onRoomLockStatusChanged']);

//         // Configure mock return values
//         lobbyFacadeMock.roomId.and.returnValue(mockRoomId);
//         lobbyFacadeMock.errorCode.and.returnValue(null);
//         userRoleServiceMock.isCreator.and.returnValue(true);
//         socketClientMock.getSocketId$.and.returnValue(socketIdSubject.asObservable());
//         waitingRoomSocketMock.onRoomLockStatusChanged.and.returnValue(roomLockStatusSubject.asObservable());
//         gameInitSocketMock.onGameInitialized.and.returnValue(gameInitSubject.asObservable());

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

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     describe('Lifecycle methods', () => {
//         it('should check for refresh and setup room joining on init', () => {
//             const checkForRefreshSpy = jasmine.createSpy('checkForRefresh');
//             const setupRoomJoiningSpy = jasmine.createSpy('setupRoomJoining');
//             component['checkForRefresh'] = checkForRefreshSpy;
//             component['setupRoomJoining'] = setupRoomJoiningSpy;
//             component.ngOnInit();
//             expect(checkForRefreshSpy).toHaveBeenCalled();
//             expect(setupRoomJoiningSpy).toHaveBeenCalled();
//         });

//         it('should handle refresh flag correctly', () => {
//             // Test with refresh flag present
//             spyOn(sessionStorage, 'getItem').and.returnValue('true');
//             spyOn(sessionStorage, 'removeItem');
//             const redirectSpy = jasmine.createSpy('redirectToHomeOnRefresh');
//             component['redirectToHomeOnRefresh'] = redirectSpy;
//             component['checkForRefresh']();
//             expect(sessionStorage.getItem).toHaveBeenCalledWith('waitingRoomRefreshFlag');
//             expect(sessionStorage.removeItem).toHaveBeenCalledWith('waitingRoomRefreshFlag');
//             expect(redirectSpy).toHaveBeenCalled();

//             // Test with no refresh flag
//             (sessionStorage.getItem as jasmine.Spy).and.returnValue(null);
//             redirectSpy.calls.reset();
//             component['checkForRefresh']();
//             expect(redirectSpy).not.toHaveBeenCalled();
//         });

//         it('should call cleanup on destroy', () => {
//             component.ngOnDestroy();
//             expect(lobbyFacadeMock.cleanup).toHaveBeenCalled();
//         });

//         it('should set refresh flag on beforeunload', () => {
//             spyOn(sessionStorage, 'setItem');
//             component.onBeforeUnload();
//             expect(sessionStorage.setItem).toHaveBeenCalledWith('waitingRoomRefreshFlag', 'true');
//         });
//     });

//     describe('Room lock operations', () => {
//         it('should handle error when roomId is null during toggle', async () => {
//             lobbyFacadeMock.roomId.and.returnValue(null);
//             const handleErrorSpy = jasmine.createSpy('handleError');
//             component['handleError'] = handleErrorSpy;
//             await component.toggleRoomLock();
//             expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.RoomNotFound);
//         });

//         it('should lock and unlock room correctly', fakeAsync(() => {
//             // Test locking
//             component['pageState'].set({
//                 isStartingGame: false,
//                 error: null,
//                 isRoomLocked: false,
//                 isToggling: false,
//                 isLeavingRoom: false,
//             });
//             waitingRoomSocketMock.lockRoom.and.returnValue(of({ success: true, isLocked: true }));
//             component.toggleRoomLock();
//             tick();
//             expect(waitingRoomSocketMock.lockRoom).toHaveBeenCalledWith(mockRoomId);
//             expect(component['pageState']().isToggling).toBeFalse();

//             // Test unlocking
//             component['pageState'].set({
//                 isStartingGame: false,
//                 error: null,
//                 isRoomLocked: true,
//                 isToggling: false,
//                 isLeavingRoom: false,
//             });
//             waitingRoomSocketMock.unlockRoom.and.returnValue(of({ success: true, isLocked: false }));
//             component.toggleRoomLock();
//             tick();
//             expect(waitingRoomSocketMock.unlockRoom).toHaveBeenCalledWith(mockRoomId);
//             expect(component['pageState']().isToggling).toBeFalse();
//         }));

//         it('should handle lock operation failures', fakeAsync(() => {
//             // Test failure response
//             component['pageState'].set({
//                 isStartingGame: false,
//                 error: null,
//                 isRoomLocked: false,
//                 isToggling: false,
//                 isLeavingRoom: false,
//             });
//             waitingRoomSocketMock.lockRoom.and.returnValue(of({ success: false, isLocked: false }));
//             component.toggleRoomLock();
//             tick();
//             expect(notificationServiceMock.showErrorAndNavigate).toHaveBeenCalledWith(
//                 'Failed to lock room',
//                 'The operation could not be completed',
//                 '',
//             );

//             // Test exception
//             waitingRoomSocketMock.lockRoom.and.returnValue(throwError(() => new Error('Network error')));
//             component.toggleRoomLock();
//             tick();
//             expect(notificationServiceMock.showErrorAndNavigate).toHaveBeenCalledWith('Error', 'Failed to toggle room lock status', '');
//             expect(component['pageState']().isToggling).toBeFalse();
//         }));
//     });

//     describe('Room management', () => {
//         it('should handle leaving room', fakeAsync(() => {
//             // Test with null roomId
//             lobbyFacadeMock.roomId.and.returnValue(null);
//             const handleErrorSpy = jasmine.createSpy('handleError');
//             component['handleError'] = handleErrorSpy;
//             component.leaveRoom();
//             expect(handleErrorSpy).toHaveBeenCalledWith(WaitingRoomError.RoomNotFound);

//             // Test successful leave
//             lobbyFacadeMock.roomId.and.returnValue(mockRoomId);
//             lobbyFacadeMock.leaveRoom.and.returnValue(of(void 0));
//             component.leaveRoom();
//             tick();
//             expect(lobbyFacadeMock.leaveRoom).toHaveBeenCalledWith(mockRoomId);
//             expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);
//             expect(component['pageState']().isLeavingRoom).toBeFalse();

//             // Test error during leave
//             lobbyFacadeMock.leaveRoom.and.returnValue(throwError(() => new Error('Network error')));
//             component.leaveRoom();
//             tick();
//             expect(notificationServiceMock.showErrorAndNavigate).toHaveBeenCalledWith('Error', 'Failed to leave the room', '');
//         }));
//     });
// });
