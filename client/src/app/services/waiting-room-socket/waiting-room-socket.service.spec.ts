/* eslint-disable max-lines */
/* 
/* 
/* eslint-disable max-lines */
/* import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';

import {
    AdminLeftNotificationDto,
    AvailableCharacterEventDto,
    AvatarClaimCountChangedDto,
    ClaimAvatarRequestDto,
    ClaimAvatarResponseDto,
    CompleteCharacterCreationRequestDto,
    CreateRoomRequestDto,
    GameStartedNotificationDto,
    JoinRoomRequestDto,
    KickPlayerRequestDto,
    LeaveRoomRequestDto,
    LobbyPlayersChangedEventDto,
    PlayerKickedNotificationDto,
    PlayerKickedResponseDto,
    RoomCreatedResponseDto,
    RoomFullEventDto,
    RoomJoinedResponseDto,
    RoomLockStatusChangedDto,
    StartLiveSessionResponseDto,
    ToggleRoomLockResponseDto,
    WaitingRoomEvent,
} from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { WaitingRoomSocketService } from './waiting-room-socket.service';

fdescribe('WaitingRoomSocketService', () => {
    let service: WaitingRoomSocketService;
    let mockSocketClientService: jasmine.SpyObj<SocketClientService>;

    beforeEach(() => {
        mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['on', 'send', 'sendObservable']);

        TestBed.configureTestingModule({
            providers: [WaitingRoomSocketService, { provide: SocketClientService, useValue: mockSocketClientService }],
        });

        service = TestBed.inject(WaitingRoomSocketService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('createRoom', () => {
        it('should send create room request and return response observable', () => {
            const request: CreateRoomRequestDto = {
                gameTemplateId: 'template-123',
                hostName: 'TestHost',
                hostAvatar: Avatar.BlueArcher,
                attributeModifier: Attribute.Attack,
                attributes: {
                    [Attribute.Health]: 100,
                    [Attribute.Speed]: 80,
                    [Attribute.Attack]: 60,
                    [Attribute.Defense]: 40,
                },
            };
            const mockResponse: RoomCreatedResponseDto = {
                roomId: 'room-123',
            };
            const mockResponseObservable = new Observable<RoomCreatedResponseDto>((observer) => {
                observer.next(mockResponse);
                observer.complete();
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            const result = service.createRoom(request);

            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(WaitingRoomEvent.CreateRoom, request, jasmine.any(Object));

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('joinRoom', () => {
        it('should send join room request and return response observable', () => {
            const request: JoinRoomRequestDto = {
                roomId: 'room-123',
                accessCode: 'access-123',
            };
            const mockResponse: RoomJoinedResponseDto = {
                isJoined: true,
                hostId: 'host-123',
                players: [],
            };
            const mockResponseObservable = new Observable<RoomJoinedResponseDto>((observer) => {
                observer.next(mockResponse);
                observer.complete();
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            const result = service.joinRoom(request);

            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(WaitingRoomEvent.JoinRoom, request, jasmine.any(Object));

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('leaveRoom', () => {
        it('should send leave room request without expecting response', () => {
            const request: LeaveRoomRequestDto = {
                roomId: 'room-123',
                playerId: 'player-123',
            };

            service.leaveRoom(request);

            expect(mockSocketClientService.send).toHaveBeenCalledWith(WaitingRoomEvent.LeaveRoom, request);
        });
    });

    describe('kickPlayer', () => {
        it('should send kick player request and return response observable', () => {
            const request: KickPlayerRequestDto = {
                roomId: 'room-123',
                playerId: 'player-123',
            };
            const mockResponse: PlayerKickedResponseDto = {
                success: true,
                playerId: 'player-123',
            };
            const mockResponseObservable = new Observable<PlayerKickedResponseDto>((observer) => {
                observer.next(mockResponse);
                observer.complete();
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            const result = service.kickPlayer(request);

            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(WaitingRoomEvent.KickPlayer, request, jasmine.any(Object));

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('completeCharacterCreation', () => {
        it('should send character creation request and return response observable', () => {
            const request: CompleteCharacterCreationRequestDto = {
                roomId: 'room-123',
                playerName: 'TestPlayer',
                playerAvatar: Avatar.BlueWarrior,
                attributeModifier: Attribute.Defense,
                attributes: {
                    [Attribute.Health]: 100,
                    [Attribute.Speed]: 80,
                    [Attribute.Attack]: 60,
                    [Attribute.Defense]: 40,
                },
            };
            const mockResponse: RoomJoinedResponseDto = {
                isJoined: true,
                hostId: 'host-123',
                players: [],
            };
            const mockResponseObservable = new Observable<RoomJoinedResponseDto>((observer) => {
                observer.next(mockResponse);
                observer.complete();
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            const result = service.completeCharacterCreation(request);

            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(
                WaitingRoomEvent.CompleteCharacterCreation,
                request,
                jasmine.any(Object),
            );

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('startLiveSession', () => {
        it('should send start session request and return response observable', () => {
            const roomId = 'room-123';
            const mockResponse: StartLiveSessionResponseDto = {
                success: true,
            };
            const mockResponseObservable = new Observable<StartLiveSessionResponseDto>((observer) => {
                observer.next(mockResponse);
                observer.complete();
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            const result = service.startLiveSession(roomId);

            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(WaitingRoomEvent.StartLiveSession, { roomId }, jasmine.any(Object));

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('lockRoom', () => {
        it('should send lock room request and return response observable', () => {
            const roomId = 'room-123';
            const mockResponse: ToggleRoomLockResponseDto = {
                success: true,
                isLocked: true,
            };
            const mockResponseObservable = new Observable<ToggleRoomLockResponseDto>((observer) => {
                observer.next(mockResponse);
                observer.complete();
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            const result = service.lockRoom(roomId);

            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(WaitingRoomEvent.LockRoom, { roomId }, jasmine.any(Object));

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('unlockRoom', () => {
        it('should send unlock room request and return response observable', () => {
            const roomId = 'room-123';
            const mockResponse: ToggleRoomLockResponseDto = {
                success: true,
                isLocked: false,
            };
            const mockResponseObservable = new Observable<ToggleRoomLockResponseDto>((observer) => {
                observer.next(mockResponse);
                observer.complete();
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            const result = service.unlockRoom(roomId);

            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(WaitingRoomEvent.UnlockRoom, { roomId }, jasmine.any(Object));

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('onAvailableCharactersChanged', () => {
        it('should return observable that emits when available characters change', () => {
            const mockEventData: AvailableCharacterEventDto = {
                roomId: 'room-123',
                avatars: [Avatar.BlueArcher, Avatar.BlueWarrior, Avatar.RedWarrior],
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === WaitingRoomEvent.AvailableCharactersChanged) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (handler as any)(mockEventData);
                }
            });

            service.onAvailableCharactersChanged().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(WaitingRoomEvent.AvailableCharactersChanged, jasmine.any(Function));
            });
        });
    });

    describe('onPlayersChanged', () => {
        it('should return observable that emits when players change', () => {
            const mockEventData: LobbyPlayersChangedEventDto = {
                roomId: 'room-123',
                participants: [
                    {
                        playerId: 'player-123',
                        name: 'TestPlayer',
                        avatar: Avatar.BlueWarrior,
                        attributeModifier: Attribute.Attack,
                        attributes: {
                            [Attribute.Health]: 100,
                            [Attribute.Speed]: 80,
                            [Attribute.Attack]: 60,
                            [Attribute.Defense]: 40,
                        },
                    },
                ],
                socketIds: { player123: 'socket-123' },
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === WaitingRoomEvent.PlayersChanged) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (handler as any)(mockEventData);
                }
            });

            service.onPlayersChanged().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(WaitingRoomEvent.PlayersChanged, jasmine.any(Function));
            });
        });
    });

    describe('onPlayerLeftNotification', () => {
        it('should return observable that emits when player leaves', () => {
            const mockEventData: AdminLeftNotificationDto = {
                roomId: 'room-123',
                playerId: 'player-123',
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === WaitingRoomEvent.PlayerLeftNotification) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (handler as any)(mockEventData);
                }
            });

            service.onPlayerLeftNotification().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(WaitingRoomEvent.PlayerLeftNotification, jasmine.any(Function));
            });
        });
    });

    describe('onAdminLeftNotification', () => {
        it('should return observable that emits when admin leaves', () => {
            const mockEventData: AdminLeftNotificationDto = {
                roomId: 'room-123',
                playerId: 'admin-123',
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === WaitingRoomEvent.AdminLeftNotification) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (handler as any)(mockEventData);
                }
            });

            service.onAdminLeftNotification().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(WaitingRoomEvent.AdminLeftNotification, jasmine.any(Function));
            });
        });
    });

    describe('onPlayerKickedNotification', () => {
        it('should return observable that emits when player is kicked', () => {
            const mockEventData: PlayerKickedNotificationDto = {
                roomId: 'room-123',
                playerId: 'player-123',
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === WaitingRoomEvent.PlayerKickedNotification) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (handler as any)(mockEventData);
                }
            });

            service.onPlayerKickedNotification().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(WaitingRoomEvent.PlayerKickedNotification, jasmine.any(Function));
            });
        });
    });

    describe('onRoomLockStatusChanged', () => {
        it('should return observable that emits when room lock status changes', () => {
            const mockEventData: RoomLockStatusChangedDto = {
                roomId: 'room-123',
                isLocked: true,
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === WaitingRoomEvent.RoomLockStatusChanged) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (handler as any)(mockEventData);
                }
            });

            service.onRoomLockStatusChanged().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(WaitingRoomEvent.RoomLockStatusChanged, jasmine.any(Function));
            });
        });
    });

    describe('onGameStarted', () => {
        it('should return observable that emits when game starts', () => {
            const mockEventData: GameStartedNotificationDto = {
                roomId: 'room-123',
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === WaitingRoomEvent.GameStartedNotification) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (handler as any)(mockEventData);
                }
            });

            service.onGameStarted().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(WaitingRoomEvent.GameStartedNotification, jasmine.any(Function));
            });
        });
    });

    describe('onRoomFull', () => {
        it('should return observable that emits when room is full', () => {
            const mockEventData: RoomFullEventDto = {
                roomId: 'room-123',
                maxPlayers: 4,
                currentPlayers: 4,
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === WaitingRoomEvent.RoomFull) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (handler as any)(mockEventData);
                }
            });

            service.onRoomFull().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(WaitingRoomEvent.RoomFull, jasmine.any(Function));
            });
        });
    });

    describe('claimAvatar', () => {
        it('should send claim avatar request and return response observable', () => {
            const request: ClaimAvatarRequestDto = {
                roomId: 'room-123',
                playerAvatar: Avatar.BlueArcher,
            };
            const mockResponse: ClaimAvatarResponseDto = {
                success: true,
            };
            const mockResponseObservable = new Observable<ClaimAvatarResponseDto>((observer) => {
                observer.next(mockResponse);
                observer.complete();
            });

            mockSocketClientService.sendObservable.and.returnValue(mockResponseObservable);

            const result = service.claimAvatar(request);

            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(WaitingRoomEvent.ClaimAvatar, request, jasmine.any(Object));

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('onAvatarClaimCountChanged', () => {
        it('should return observable that emits when avatar claim count changes', () => {
            const mockEventData: AvatarClaimCountChangedDto = {
                roomId: 'room-123',
                avatars: [Avatar.BlueArcher, Avatar.BlueWarrior],
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === WaitingRoomEvent.AvatarClaimCountChanged) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (handler as any)(mockEventData);
                }
            });

            service.onAvatarClaimCountChanged().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(WaitingRoomEvent.AvatarClaimCountChanged, jasmine.any(Function));
            });
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy$ subject', () => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn((service as any).destroy$, 'next');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn((service as any).destroy$, 'complete');

            service.ngOnDestroy();

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((service as any).destroy$.next).toHaveBeenCalled();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((service as any).destroy$.complete).toHaveBeenCalled();
        });
    });
});

*/
