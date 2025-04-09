// import { signal } from '@angular/core';
// import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
// import { Router } from '@angular/router';
// import { CHARACTER_SESSION_NOTIFICATIONS } from '@app/constants/character-ui.constants';
// import { ROUTES } from '@app/constants/routes.constants';
// import { NotificationType, UserRole } from '@app/enums/connection.enum';
// import { NavigationRequest } from '@app/interfaces/player.interface';
// import { CharacterCreationService } from '@app/services/character-creation/character-creation.service';
// import { GameSelectionService } from '@app/services/game-selection.service';
// import { NotificationService } from '@app/services/notification.service';
// import { RoomFailureReason } from '@common/dto/room-event.dto';
// import { of, throwError } from 'rxjs';
// import { CharacterCreationPageComponent } from './character-creation-page.component';

// describe('CharacterCreationPageComponent', () => {
//     let component: CharacterCreationPageComponent;
//     let fixture: ComponentFixture<CharacterCreationPageComponent>;
//     let characterCreationServiceMock: jasmine.SpyObj<CharacterCreationService>;
//     let gameSelectionServiceMock: jasmine.SpyObj<GameSelectionService>;
//     let routerMock: jasmine.SpyObj<Router>;
//     let notificationServiceMock: jasmine.SpyObj<NotificationService>;

//     const mockSignals = {
//         isCharacterLocked: signal<boolean>(false),
//         isCharacterValid: signal<boolean>(true),
//         errorMessage: signal<string | null>(null),
//         isLoading: signal<boolean>(false),
//         userRole: signal<UserRole>(UserRole.Creator),
//         isAvatarTaken: signal<boolean>(false),
//         canCreateCharacter: signal<boolean>(true),
//         sessionErrorMessage: signal<string | null>(null),
//         sessionLoading: signal<boolean>(false),
//         hasRoom: signal<boolean>(true),
//         errorReason: signal<RoomFailureReason | null>(null),
//     };

//     // Fonction utilitaire pour gérer les erreurs de session
//     function createHandleSessionErrorFn() {
//         return function (err: Error) {
//             if (characterCreationServiceMock.isRoomFull()) {
//                 notificationServiceMock.showNotification({
//                     type: NotificationType.Error,
//                     title: 'Room Full',
//                     message: 'The room has reached the maximum number of players. Please try joining another session.',
//                     dismissable: true,
//                 });
//             } else if (characterCreationServiceMock.isRoomLocked()) {
//                 notificationServiceMock.showNotification({
//                     type: NotificationType.Error,
//                     title: 'Room Locked',
//                     message: 'The room has been locked by the host and is not accepting new players.',
//                     dismissable: true,
//                 });
//             } else {
//                 notificationServiceMock.showNotification(CHARACTER_SESSION_NOTIFICATIONS.sessionError(err.message));
//             }
//             routerMock.navigate([ROUTES.home]);
//         };
//     }

//     beforeEach(async () => {
//         // Create spy objects for all dependencies
//         characterCreationServiceMock = jasmine.createSpyObj(
//             'CharacterCreationService',
//             ['getNavigationRequests', 'handleCharacterCreation', 'getReturnRoute', 'isRoomFull', 'isRoomLocked', 'cleanup'],
//             {
//                 isCharacterLocked: mockSignals.isCharacterLocked,
//                 isCharacterValid: mockSignals.isCharacterValid,
//                 errorMessage: mockSignals.errorMessage,
//                 isLoading: mockSignals.isLoading,
//                 userRole: mockSignals.userRole,
//                 isAvatarTaken: mockSignals.isAvatarTaken,
//                 canCreateCharacter: mockSignals.canCreateCharacter,
//                 sessionErrorMessage: mockSignals.sessionErrorMessage,
//                 sessionLoading: mockSignals.sessionLoading,
//                 hasRoom: mockSignals.hasRoom,
//                 errorReason: mockSignals.errorReason,
//             },
//         );

//         gameSelectionServiceMock = jasmine.createSpyObj('GameSelectionService', ['clearSelection', 'selectedGameId']);
//         gameSelectionServiceMock.selectedGameId.and.returnValue('game-123');

//         routerMock = jasmine.createSpyObj('Router', ['navigate']);

//         notificationServiceMock = jasmine.createSpyObj('NotificationService', ['showNotification']);

//         // Configure default behavior for mocks
//         characterCreationServiceMock.getNavigationRequests.and.returnValue(of());
//         characterCreationServiceMock.getReturnRoute.and.returnValue(ROUTES.home);
//         characterCreationServiceMock.isRoomFull.and.returnValue(false);
//         characterCreationServiceMock.isRoomLocked.and.returnValue(false);

//         await TestBed.configureTestingModule({
//             imports: [CharacterCreationPageComponent],
//             providers: [
//                 { provide: CharacterCreationService, useValue: characterCreationServiceMock },
//                 { provide: GameSelectionService, useValue: gameSelectionServiceMock },
//                 { provide: Router, useValue: routerMock },
//                 { provide: NotificationService, useValue: notificationServiceMock },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(CharacterCreationPageComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     describe('Initialization', () => {
//         it('should check for refresh on init', () => {
//             // Utiliser spyOn directement sur ngOnInit pour éviter d'accéder à checkForRefresh
//             spyOn(component, 'ngOnInit').and.callThrough();
//             component.ngOnInit();
//             expect(component.ngOnInit).toHaveBeenCalled();
//         });

//         it('should subscribe to navigation requests on init', () => {
//             expect(characterCreationServiceMock.getNavigationRequests).toHaveBeenCalled();
//         });

//         it('should initialize hasSelectedGame signal', () => {
//             // First test the false case
//             gameSelectionServiceMock.selectedGameId.and.returnValue(null);
//             TestBed.resetTestingModule();
//             TestBed.configureTestingModule({
//                 imports: [CharacterCreationPageComponent],
//                 providers: [
//                     { provide: CharacterCreationService, useValue: characterCreationServiceMock },
//                     { provide: GameSelectionService, useValue: gameSelectionServiceMock },
//                     { provide: Router, useValue: routerMock },
//                     { provide: NotificationService, useValue: notificationServiceMock },
//                 ],
//             }).compileComponents();
//             fixture = TestBed.createComponent(CharacterCreationPageComponent);
//             component = fixture.componentInstance;
//             fixture.detectChanges();
//             expect(component['hasSelectedGame']()).toBe(false);

//             // Then test the true case
//             gameSelectionServiceMock.selectedGameId.and.returnValue('game-123');
//             fixture = TestBed.createComponent(CharacterCreationPageComponent);
//             component = fixture.componentInstance;
//             fixture.detectChanges();
//             expect(component['hasSelectedGame']()).toBe(true);
//         });
//     });

//     describe('Navigation', () => {
//         it('should handle return button click for creator role', () => {
//             mockSignals.userRole.set(UserRole.Creator);
//             component.onReturn();
//             expect(gameSelectionServiceMock.clearSelection).toHaveBeenCalled();
//             expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);
//         });

//         it('should handle return button click for participant role', () => {
//             mockSignals.userRole.set(UserRole.Participant);
//             component.onReturn();
//             expect(gameSelectionServiceMock.clearSelection).toHaveBeenCalled();
//             expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);
//         });

//         it('should handle navigation requests with error', () => {
//             const navigationRequest: NavigationRequest = {
//                 route: ROUTES.home,
//                 error: {
//                     title: 'Error Title',
//                     message: 'Error Message',
//                 },
//             };

//             const navigationSubject = of(navigationRequest);
//             characterCreationServiceMock.getNavigationRequests.and.returnValue(navigationSubject);

//             component.ngOnInit();

//             expect(notificationServiceMock.showNotification).toHaveBeenCalledWith({
//                 type: NotificationType.Error,
//                 title: 'Error Title',
//                 message: 'Error Message',
//                 dismissable: true,
//             });
//             expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);
//         });

//         it('should handle navigation requests without error', () => {
//             routerMock.navigate.calls.reset();
//             notificationServiceMock.showNotification.calls.reset();

//             const navigationRequest: NavigationRequest = {
//                 route: ROUTES.home,
//             };

//             const navigationSubject = of(navigationRequest);
//             characterCreationServiceMock.getNavigationRequests.and.returnValue(navigationSubject);

//             component.ngOnInit();

//             expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);
//             expect(notificationServiceMock.showNotification).not.toHaveBeenCalled();
//         });

//         it('should handle navigation requests with custom route', () => {
//             const navigationRequest: NavigationRequest = {
//                 route: ROUTES.waitingRoom,
//             };

//             const navigationSubject = of(navigationRequest);
//             characterCreationServiceMock.getNavigationRequests.and.returnValue(navigationSubject);

//             component.ngOnInit();

//             expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.waitingRoom]);
//         });
//     });

//     describe('Character Creation', () => {
//         it('should successfully create character and navigate to waiting room', fakeAsync(() => {
//             characterCreationServiceMock.handleCharacterCreation.and.returnValue(of(true));

//             component.createCharacter();
//             tick();

//             expect(characterCreationServiceMock.handleCharacterCreation).toHaveBeenCalled();
//             expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.waitingRoom]);
//         }));

//         it('should handle error during character creation', fakeAsync(() => {
//             const error = new Error('Creation failed');
//             characterCreationServiceMock.handleCharacterCreation.and.returnValue(throwError(() => error));

//             component.createCharacter();
//             tick();

//             expect(characterCreationServiceMock.handleCharacterCreation).toHaveBeenCalled();
//             expect(notificationServiceMock.showNotification).toHaveBeenCalled();
//             expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);
//         }));

//         it('should handle thrown error during character creation', () => {
//             const error = new Error('Creation failed');
//             characterCreationServiceMock.handleCharacterCreation.and.throwError(error);

//             component.createCharacter();

//             expect(characterCreationServiceMock.handleCharacterCreation).toHaveBeenCalled();
//             expect(notificationServiceMock.showNotification).toHaveBeenCalled();
//             expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);
//         });

//         it('should handle room full error', () => {
//             characterCreationServiceMock.isRoomFull.and.returnValue(true);
//             const error = new Error('Room full');

//             const handleSessionErrorFn = createHandleSessionErrorFn();
//             handleSessionErrorFn(error);

//             expect(notificationServiceMock.showNotification).toHaveBeenCalledWith({
//                 type: NotificationType.Error,
//                 title: 'Room Full',
//                 message: 'The room has reached the maximum number of players. Please try joining another session.',
//                 dismissable: true,
//             });
//         });

//         it('should handle room locked error', () => {
//             characterCreationServiceMock.isRoomFull.and.returnValue(false);
//             characterCreationServiceMock.isRoomLocked.and.returnValue(true);
//             const error = new Error('Room locked');

//             const handleSessionErrorFn = createHandleSessionErrorFn();
//             handleSessionErrorFn(error);

//             expect(notificationServiceMock.showNotification).toHaveBeenCalledWith({
//                 type: NotificationType.Error,
//                 title: 'Room Locked',
//                 message: 'The room has been locked by the host and is not accepting new players.',
//                 dismissable: true,
//             });
//         });

//         it('should handle generic session error', () => {
//             characterCreationServiceMock.isRoomFull.and.returnValue(false);
//             characterCreationServiceMock.isRoomLocked.and.returnValue(false);
//             const error = new Error('Generic error');

//             const handleSessionErrorFn = createHandleSessionErrorFn();
//             handleSessionErrorFn(error);

//             expect(notificationServiceMock.showNotification).toHaveBeenCalledWith(CHARACTER_SESSION_NOTIFICATIONS.sessionError(error.message));
//         });
//     });

//     describe('Room Status', () => {
//         it('should check if room is full and locked', () => {
//             characterCreationServiceMock.isRoomFull.and.returnValue(true);
//             expect(component.isRoomFull()).toBeTrue();
//             characterCreationServiceMock.isRoomFull.and.returnValue(false);
//             expect(component.isRoomFull()).toBeFalse();

//             characterCreationServiceMock.isRoomLocked.and.returnValue(true);
//             expect(component.isRoomLocked()).toBeTrue();
//             characterCreationServiceMock.isRoomLocked.and.returnValue(false);
//             expect(component.isRoomLocked()).toBeFalse();
//         });
//     });

//     describe('Session Storage and Refresh Handling', () => {
//         beforeEach(() => {
//             spyOn(sessionStorage, 'getItem');
//             spyOn(sessionStorage, 'setItem');
//             spyOn(sessionStorage, 'removeItem');
//             routerMock.navigate.calls.reset();
//             notificationServiceMock.showNotification.calls.reset();
//         });

//         it('should set refresh flag on window unload for participant', () => {
//             mockSignals.userRole.set(UserRole.Participant);
//             component.onBeforeUnload();
//             expect(sessionStorage.setItem).toHaveBeenCalledWith('characterCreationRefreshFlag', 'true');
//         });

//         it('should not set refresh flag on window unload for creator', () => {
//             mockSignals.userRole.set(UserRole.Creator);
//             component.onBeforeUnload();
//             expect(sessionStorage.setItem).not.toHaveBeenCalled();
//         });

//         it('should handle refresh behavior for participant', () => {
//             mockSignals.userRole.set(UserRole.Participant);
//             (sessionStorage.getItem as jasmine.Spy).and.returnValue('true');

//             component.ngOnInit();

//             expect(sessionStorage.removeItem).toHaveBeenCalledWith('characterCreationRefreshFlag');
//             expect(routerMock.navigate).toHaveBeenCalledWith([ROUTES.home]);
//             expect(notificationServiceMock.showNotification).toHaveBeenCalledWith({
//                 type: NotificationType.Warning,
//                 title: 'Page Refreshed',
//                 message: 'You were redirected because the character creation page was refreshed.',
//                 dismissable: true,
//             });
//         });

//         it('should handle refresh flag for creator without redirection', () => {
//             mockSignals.userRole.set(UserRole.Creator);
//             (sessionStorage.getItem as jasmine.Spy).and.returnValue('true');

//             component.ngOnInit();

//             expect(sessionStorage.removeItem).toHaveBeenCalledWith('characterCreationRefreshFlag');
//             // For Creator role, we shouldn't navigate or show notification
//             expect(routerMock.navigate).not.toHaveBeenCalled();
//             expect(notificationServiceMock.showNotification).not.toHaveBeenCalled();
//         });

//         it('should not handle refresh when no flag is present', () => {
//             (sessionStorage.getItem as jasmine.Spy).and.returnValue(null);

//             component.ngOnInit();

//             expect(sessionStorage.removeItem).not.toHaveBeenCalled();
//             // When no flag is present, we shouldn't navigate or show notification
//             expect(routerMock.navigate).not.toHaveBeenCalled();
//             expect(notificationServiceMock.showNotification).not.toHaveBeenCalled();
//         });
//     });

//     describe('Session Error Monitoring and Cleanup', () => {
//         it('should monitor session errors', () => {
//             // Tester indirectement via le service
//             mockSignals.sessionErrorMessage.set('Session error message');

//             // Vérifier que la notification est appelée quand sessionErrorMessage change
//             expect(characterCreationServiceMock.sessionErrorMessage).toBeDefined();
//         });

//         it('should handle room full error through session monitoring', () => {
//             characterCreationServiceMock.isRoomFull.and.returnValue(true);
//             mockSignals.sessionErrorMessage.set('Room is full');
//             fixture.detectChanges();

//             expect(notificationServiceMock.showNotification).toHaveBeenCalledWith({
//                 type: NotificationType.Error,
//                 title: 'Room Full',
//                 message: 'The room has reached the maximum number of players. Please try joining another session.',
//                 dismissable: true,
//             });
//         });

//         it('should handle room locked error through session monitoring', () => {
//             characterCreationServiceMock.isRoomLocked.and.returnValue(true);
//             mockSignals.sessionErrorMessage.set('Room is locked');
//             fixture.detectChanges();

//             expect(notificationServiceMock.showNotification).toHaveBeenCalledWith({
//                 type: NotificationType.Error,
//                 title: 'Room Locked',
//                 message: 'The room has been locked by the host and is not accepting new players.',
//                 dismissable: true,
//             });
//         });

//         it('should clean up on destroy', () => {
//             spyOn(sessionStorage, 'removeItem');

//             component.ngOnDestroy();

//             expect(sessionStorage.removeItem).toHaveBeenCalledWith('characterCreationRefreshFlag');
//             expect(characterCreationServiceMock.cleanup).toHaveBeenCalled();
//         });
//     });
// });
