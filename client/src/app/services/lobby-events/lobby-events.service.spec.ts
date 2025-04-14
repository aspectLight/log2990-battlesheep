/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { NOTIFICATION_TEXT } from '@app/constants/notification.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { NotificationContextType } from '@app/enums/notification.enum';
import { CompleteLobbyParticipant, ParticipantDto } from '@app/interfaces/player/participant.interface';
import { RoomEvent } from '@app/interfaces/session/room.interface';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { NotificationNavigationService } from '@app/services/notification-navigation/notification-navigation.service';
import { ParticipantMapperService } from '@app/services/participant-mapper/participant-mapper.service';
import { WaitingRoomDtoMapperService } from '@app/services/waiting-room-dto-mapper/waiting-room-dto-mapper.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import {
    AdminLeftNotificationDto,
    LobbyPlayersChangedEventDto,
    PlayerKickedNotificationDto,
    WaitingRoomPlayerDto,
} from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Subject } from 'rxjs';
import { LobbyEventsService } from './lobby-events.service';

const PLAYER_KICKED_NOTIFICATION = {
    title: 'Expulsé de la salle',
    message: NOTIFICATION_TEXT.removedByAdmin,
    route: ROUTES.home,
    contextType: NotificationContextType.Admin,
};

fdescribe('LobbyEventsService', () => {
    let service: LobbyEventsService;
    let mockLobbyStateService: jasmine.SpyObj<LobbyStateService>;
    let mockDtoMapper: jasmine.SpyObj<WaitingRoomDtoMapperService>;
    let mockParticipantMapper: jasmine.SpyObj<ParticipantMapperService>;
    let mockSocketService: jasmine.SpyObj<WaitingRoomSocketService>;
    let mockNotificationNavigation: jasmine.SpyObj<NotificationNavigationService>;

    let playersChangedSubject: Subject<LobbyPlayersChangedEventDto>;
    let playerLeftSubject: Subject<AdminLeftNotificationDto>;
    let adminLeftSubject: Subject<AdminLeftNotificationDto>;
    let playerKickedSubject: Subject<PlayerKickedNotificationDto>;

    beforeEach(() => {
        mockLobbyStateService = jasmine.createSpyObj('LobbyStateService', ['currentPlayerId', 'hostId', 'updatePlayers', 'resetRoomState']);

        mockDtoMapper = jasmine.createSpyObj('WaitingRoomDtoMapperService', [
            'convertLobbyEventToParticipants',
            'convertWaitingRoomPlayersToParticipants',
        ]);

        mockParticipantMapper = jasmine.createSpyObj('ParticipantMapperService', ['mapParticipantsList']);

        mockNotificationNavigation = jasmine.createSpyObj('NotificationNavigationService', ['showWarningAndNavigate']);

        playersChangedSubject = new Subject<LobbyPlayersChangedEventDto>();
        playerLeftSubject = new Subject<AdminLeftNotificationDto>();
        adminLeftSubject = new Subject<AdminLeftNotificationDto>();
        playerKickedSubject = new Subject<PlayerKickedNotificationDto>();

        mockSocketService = jasmine.createSpyObj('WaitingRoomSocketService', [
            'onPlayersChanged',
            'onPlayerLeftNotification',
            'onAdminLeftNotification',
            'onPlayerKickedNotification',
        ]);

        mockSocketService.onPlayersChanged.and.returnValue(playersChangedSubject.asObservable());
        mockSocketService.onPlayerLeftNotification.and.returnValue(playerLeftSubject.asObservable());
        mockSocketService.onAdminLeftNotification.and.returnValue(adminLeftSubject.asObservable());
        mockSocketService.onPlayerKickedNotification.and.returnValue(playerKickedSubject.asObservable());

        TestBed.configureTestingModule({
            providers: [
                provideZoneChangeDetection({ eventCoalescing: false }),
                LobbyEventsService,
                { provide: LobbyStateService, useValue: mockLobbyStateService },
                { provide: WaitingRoomDtoMapperService, useValue: mockDtoMapper },
                { provide: ParticipantMapperService, useValue: mockParticipantMapper },
                { provide: WaitingRoomSocketService, useValue: mockSocketService },
                { provide: NotificationNavigationService, useValue: mockNotificationNavigation },
            ],
        });

        service = TestBed.inject(LobbyEventsService);
        (service as any).roomEventsSubject = new Subject<RoomEvent>();
        (service as any).roomEvents$ = (service as any).roomEventsSubject.asObservable();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('handlePlayersChangedEvent', () => {
        it('should update players when valid event is received', () => {
            const currentPlayerId = 'player-123';
            mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);

            const participantsDto = [
                {
                    playerId: 'player-123',
                    name: 'Player 1',
                    avatar: Avatar.BlueWarrior,
                    attributeModifier: Attribute.Health,
                    attributes: {
                        [Attribute.Health]: 100,
                        [Attribute.Speed]: 80,
                        [Attribute.Attack]: 60,
                        [Attribute.Defense]: 50,
                    },
                },
                {
                    playerId: 'player-456',
                    name: 'Player 2',
                    avatar: Avatar.RedWarrior,
                    attributeModifier: Attribute.Attack,
                    attributes: {
                        [Attribute.Health]: 90,
                        [Attribute.Speed]: 70,
                        [Attribute.Attack]: 100,
                        [Attribute.Defense]: 40,
                    },
                },
            ];

            const event: LobbyPlayersChangedEventDto = {
                roomId: 'room-123',
                participants: participantsDto,
            };

            const mappedParticipants: ParticipantDto[] = [
                {
                    id: 'player-123',
                    name: 'Player 1',
                    avatar: Avatar.BlueWarrior,
                    attributeModifier: Attribute.Health,
                    attributes: {
                        [Attribute.Health]: 100,
                        [Attribute.Speed]: 80,
                        [Attribute.Attack]: 60,
                        [Attribute.Defense]: 50,
                    },
                },
                {
                    id: 'player-456',
                    name: 'Player 2',
                    avatar: Avatar.RedWarrior,
                    attributeModifier: Attribute.Attack,
                    attributes: {
                        [Attribute.Health]: 90,
                        [Attribute.Speed]: 70,
                        [Attribute.Attack]: 100,
                        [Attribute.Defense]: 40,
                    },
                },
            ];

            const mappedPlayers: CompleteLobbyParticipant[] = [
                {
                    id: 'player-123',
                    name: 'Player 1',
                    avatar: Avatar.BlueWarrior,
                    attributeModifier: Attribute.Health,
                    attributes: {
                        [Attribute.Health]: 100,
                        [Attribute.Speed]: 80,
                        [Attribute.Attack]: 60,
                        [Attribute.Defense]: 50,
                    },
                },
                {
                    id: 'player-456',
                    name: 'Player 2',
                    avatar: Avatar.RedWarrior,
                    attributeModifier: Attribute.Attack,
                    attributes: {
                        [Attribute.Health]: 90,
                        [Attribute.Speed]: 70,
                        [Attribute.Attack]: 100,
                        [Attribute.Defense]: 40,
                    },
                },
            ];

            mockDtoMapper.convertLobbyEventToParticipants.and.returnValue(mappedParticipants);
            mockParticipantMapper.mapParticipantsList.and.returnValue(mappedPlayers);

            playersChangedSubject.next(event);

            expect(mockDtoMapper.convertLobbyEventToParticipants).toHaveBeenCalledWith(event);
            expect(mockParticipantMapper.mapParticipantsList).toHaveBeenCalledWith(mappedParticipants, currentPlayerId);
            expect(mockLobbyStateService.updatePlayers).toHaveBeenCalledWith(mappedPlayers);
        });

        it('should not update players when participants array is empty', () => {
            const event: LobbyPlayersChangedEventDto = {
                roomId: 'room-123',
                participants: [],
            };

            playersChangedSubject.next(event);

            expect(mockDtoMapper.convertLobbyEventToParticipants).not.toHaveBeenCalled();
            expect(mockParticipantMapper.mapParticipantsList).not.toHaveBeenCalled();
            expect(mockLobbyStateService.updatePlayers).not.toHaveBeenCalled();
        });

        it('should not update players when currentPlayerId is null', () => {
            mockLobbyStateService.currentPlayerId.and.returnValue(null);

            const event: LobbyPlayersChangedEventDto = {
                roomId: 'room-123',
                participants: [
                    {
                        playerId: 'player-123',
                        name: 'Player 1',
                        avatar: Avatar.BlueWarrior,
                        attributeModifier: Attribute.Health,
                        attributes: {} as Record<Attribute, number>,
                    },
                ],
            };

            playersChangedSubject.next(event);

            expect(mockDtoMapper.convertLobbyEventToParticipants).not.toHaveBeenCalled();
            expect(mockParticipantMapper.mapParticipantsList).not.toHaveBeenCalled();
            expect(mockLobbyStateService.updatePlayers).not.toHaveBeenCalled();
        });
    });

    describe('handlePlayerLeftEvent', () => {
        it('should reset room state when current player left', () => {
            const currentPlayerId = 'player-123';
            mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);

            const event: AdminLeftNotificationDto = {
                roomId: 'room-123',
                playerId: currentPlayerId,
            };

            playerLeftSubject.next(event);

            expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
            expect(mockLobbyStateService.updatePlayers).not.toHaveBeenCalled();
        });

        it('should update players list when another player left', () => {
            const currentPlayerId = 'player-123';
            mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);

            const playersList: WaitingRoomPlayerDto[] = [
                {
                    id: 'player-456',
                    name: 'Player 2',
                    avatar: Avatar.RedWarrior,
                    attributeModifier: Attribute.Attack,
                    attributes: {} as Record<Attribute, number>,
                },
            ];

            const event: AdminLeftNotificationDto & { players: WaitingRoomPlayerDto[] } = {
                roomId: 'room-123',
                playerId: 'player-789',
                players: playersList,
            };

            const mappedParticipants: ParticipantDto[] = [
                {
                    id: 'player-456',
                    name: 'Player 2',
                    avatar: Avatar.RedWarrior,
                    attributeModifier: Attribute.Attack,
                    attributes: {} as Record<Attribute, number>,
                },
            ];

            const mappedPlayers: CompleteLobbyParticipant[] = [
                {
                    id: 'player-456',
                    name: 'Player 2',
                    avatar: Avatar.RedWarrior,
                    attributeModifier: Attribute.Attack,
                    attributes: {} as Record<Attribute, number>,
                },
            ];

            mockDtoMapper.convertWaitingRoomPlayersToParticipants.and.returnValue(mappedParticipants);
            mockParticipantMapper.mapParticipantsList.and.returnValue(mappedPlayers);

            playerLeftSubject.next(event);

            expect(mockDtoMapper.convertWaitingRoomPlayersToParticipants).toHaveBeenCalledWith(playersList);
            expect(mockParticipantMapper.mapParticipantsList).toHaveBeenCalledWith(mappedParticipants, currentPlayerId);
            expect(mockLobbyStateService.updatePlayers).toHaveBeenCalledWith(mappedPlayers);
            expect(mockLobbyStateService.resetRoomState).not.toHaveBeenCalled();
        });

        it('should do nothing when currentPlayerId is null', () => {
            mockLobbyStateService.currentPlayerId.and.returnValue(null);

            const event: AdminLeftNotificationDto = {
                roomId: 'room-123',
                playerId: 'player-123',
            };

            playerLeftSubject.next(event);

            expect(mockLobbyStateService.resetRoomState).not.toHaveBeenCalled();
            expect(mockLobbyStateService.updatePlayers).not.toHaveBeenCalled();
        });
    });

    describe('handleAdminLeftEvent', () => {
        it('should reset room state', () => {
            const event: AdminLeftNotificationDto = { roomId: 'room-123', playerId: 'admin-id' };

            adminLeftSubject.next(event);

            expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
        });
    });

    describe('handlePlayerKickedEvent', () => {
        it('should reset room state and show notification when current player is kicked', () => {
            const currentPlayerId = 'player-123';
            const hostId = 'host-123';
            mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);
            mockLobbyStateService.hostId.and.returnValue(hostId);

            const event: PlayerKickedNotificationDto = {
                roomId: 'room-123',
                playerId: currentPlayerId,
            };

            playerKickedSubject.next(event);

            expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
            expect(mockNotificationNavigation.showWarningAndNavigate).toHaveBeenCalledWith(
                PLAYER_KICKED_NOTIFICATION.title,
                PLAYER_KICKED_NOTIFICATION.message,
                PLAYER_KICKED_NOTIFICATION.route,
                PLAYER_KICKED_NOTIFICATION.contextType,
            );
            expect(mockLobbyStateService.updatePlayers).not.toHaveBeenCalled();
        });

        it('should reset room state when host is kicked', () => {
            const currentPlayerId = 'player-123';
            const hostId = 'host-123';
            mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);
            mockLobbyStateService.hostId.and.returnValue(hostId);

            const event: PlayerKickedNotificationDto = {
                roomId: 'room-123',
                playerId: hostId,
            };

            playerKickedSubject.next(event);

            expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
            expect(mockLobbyStateService.updatePlayers).not.toHaveBeenCalled();
            expect(mockNotificationNavigation.showWarningAndNavigate).not.toHaveBeenCalled();
        });

        it('should update players list when another player is kicked', () => {
            const currentPlayerId = 'player-123';
            const hostId = 'host-123';
            mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);
            mockLobbyStateService.hostId.and.returnValue(hostId);

            const playersList: WaitingRoomPlayerDto[] = [
                {
                    id: 'host-123',
                    name: 'Host',
                    avatar: Avatar.BlueArcher,
                    attributeModifier: Attribute.Health,
                    attributes: {} as Record<Attribute, number>,
                },
                {
                    id: 'player-123',
                    name: 'Player 1',
                    avatar: Avatar.BlueWarrior,
                    attributeModifier: Attribute.Attack,
                    attributes: {} as Record<Attribute, number>,
                },
            ];

            const event: PlayerKickedNotificationDto = {
                roomId: 'room-123',
                playerId: 'player-456',
                players: playersList,
            };

            const mappedParticipants: ParticipantDto[] = [
                {
                    id: 'host-123',
                    name: 'Host',
                    avatar: Avatar.BlueArcher,
                    attributeModifier: Attribute.Health,
                    attributes: {} as Record<Attribute, number>,
                },
                {
                    id: 'player-123',
                    name: 'Player 1',
                    avatar: Avatar.BlueWarrior,
                    attributeModifier: Attribute.Attack,
                    attributes: {} as Record<Attribute, number>,
                },
            ];

            const mappedPlayers: CompleteLobbyParticipant[] = [
                {
                    id: 'host-123',
                    name: 'Host',
                    avatar: Avatar.BlueArcher,
                    attributeModifier: Attribute.Health,
                    attributes: {} as Record<Attribute, number>,
                },
                {
                    id: 'player-123',
                    name: 'Player 1',
                    avatar: Avatar.BlueWarrior,
                    attributeModifier: Attribute.Attack,
                    attributes: {} as Record<Attribute, number>,
                },
            ];

            mockDtoMapper.convertWaitingRoomPlayersToParticipants.and.returnValue(mappedParticipants);
            mockParticipantMapper.mapParticipantsList.and.returnValue(mappedPlayers);

            playerKickedSubject.next(event);

            expect(mockDtoMapper.convertWaitingRoomPlayersToParticipants).toHaveBeenCalledWith(playersList);
            expect(mockParticipantMapper.mapParticipantsList).toHaveBeenCalledWith(mappedParticipants, currentPlayerId);
            expect(mockLobbyStateService.updatePlayers).toHaveBeenCalledWith(mappedPlayers);
            expect(mockLobbyStateService.resetRoomState).not.toHaveBeenCalled();
            expect(mockNotificationNavigation.showWarningAndNavigate).not.toHaveBeenCalled();
        });

        it('should do nothing when currentPlayerId is null', () => {
            mockLobbyStateService.currentPlayerId.and.returnValue(null);
            mockLobbyStateService.hostId.and.returnValue('host-123');

            const event: PlayerKickedNotificationDto = {
                roomId: 'room-123',
                playerId: 'player-123',
            };

            playerKickedSubject.next(event);

            expect(mockLobbyStateService.resetRoomState).not.toHaveBeenCalled();
            expect(mockLobbyStateService.updatePlayers).not.toHaveBeenCalled();
            expect(mockNotificationNavigation.showWarningAndNavigate).not.toHaveBeenCalled();
        });

        it('should do nothing when hostId is null', () => {
            mockLobbyStateService.currentPlayerId.and.returnValue('player-123');
            mockLobbyStateService.hostId.and.returnValue(null);

            const event: PlayerKickedNotificationDto = {
                roomId: 'room-123',
                playerId: 'player-123',
            };

            playerKickedSubject.next(event);

            expect(mockLobbyStateService.resetRoomState).not.toHaveBeenCalled();
            expect(mockLobbyStateService.updatePlayers).not.toHaveBeenCalled();
            expect(mockNotificationNavigation.showWarningAndNavigate).not.toHaveBeenCalled();
        });
    });

    describe('updatePlayersFromEvent (private method access)', () => {
        it('should call mappers and update state service when currentPlayerId is valid', () => {
            const currentPlayerId = 'player-current';
            mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);
            const playersList: WaitingRoomPlayerDto[] = [{ id: 'p1', name: 'Player1' } as WaitingRoomPlayerDto];
            const mappedParticipants: ParticipantDto[] = [{ id: 'p1', name: 'Player1' } as ParticipantDto];
            const mappedPlayers: CompleteLobbyParticipant[] = [{ id: 'p1', name: 'Player1' } as CompleteLobbyParticipant];

            mockDtoMapper.convertWaitingRoomPlayersToParticipants.and.returnValue(mappedParticipants);
            mockParticipantMapper.mapParticipantsList.and.returnValue(mappedPlayers);

            const updatePlayersFromEvent = (service as any).updatePlayersFromEvent;

            updatePlayersFromEvent.call(service, playersList);

            expect(mockDtoMapper.convertWaitingRoomPlayersToParticipants).toHaveBeenCalledWith(playersList);
            expect(mockParticipantMapper.mapParticipantsList).toHaveBeenCalledWith(mappedParticipants, currentPlayerId);
            expect(mockLobbyStateService.updatePlayers).toHaveBeenCalledWith(mappedPlayers);
        });

        it('should not update players when currentPlayerId is null', () => {
            mockLobbyStateService.currentPlayerId.and.returnValue(null);
            const playersList: WaitingRoomPlayerDto[] = [{ id: 'p1', name: 'Player1' } as WaitingRoomPlayerDto];
            const updatePlayersFromEvent = (service as any).updatePlayersFromEvent;

            updatePlayersFromEvent.call(service, playersList);

            expect(mockDtoMapper.convertWaitingRoomPlayersToParticipants).not.toHaveBeenCalled();
            expect(mockParticipantMapper.mapParticipantsList).not.toHaveBeenCalled();
            expect(mockLobbyStateService.updatePlayers).not.toHaveBeenCalled();
        });
    });

    describe('Private handler helpers (access via any)', () => {
        it('isCurrentPlayerKicked should return true if event playerId matches currentId', () => {
            const isCurrentPlayerKicked = (service as any).isCurrentPlayerKicked;
            const event = { playerId: 'player-1' } as PlayerKickedNotificationDto;
            expect(isCurrentPlayerKicked.call(service, event, 'player-1')).toBeTrue();
        });

        it('isCurrentPlayerKicked should return false if event playerId does not match currentId', () => {
            const isCurrentPlayerKicked = (service as any).isCurrentPlayerKicked;
            const event = { playerId: 'player-2' } as PlayerKickedNotificationDto;
            expect(isCurrentPlayerKicked.call(service, event, 'player-1')).toBeFalse();
        });

        it('isHostKicked should return true if event playerId matches hostId', () => {
            const isHostKicked = (service as any).isHostKicked;
            const event = { playerId: 'host-1' } as PlayerKickedNotificationDto;
            expect(isHostKicked.call(service, event, 'host-1')).toBeTrue();
        });

        it('isHostKicked should return false if event playerId does not match hostId', () => {
            const isHostKicked = (service as any).isHostKicked;
            const event = { playerId: 'player-2' } as PlayerKickedNotificationDto;
            expect(isHostKicked.call(service, event, 'host-1')).toBeFalse();
        });

        it('handleCurrentPlayerKicked should reset state and show notification', () => {
            const handleCurrentPlayerKicked = (service as any).handleCurrentPlayerKicked;
            handleCurrentPlayerKicked.call(service);
            expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
            expect(mockNotificationNavigation.showWarningAndNavigate).toHaveBeenCalledWith(
                PLAYER_KICKED_NOTIFICATION.title,
                PLAYER_KICKED_NOTIFICATION.message,
                PLAYER_KICKED_NOTIFICATION.route,
                PLAYER_KICKED_NOTIFICATION.contextType,
            );
        });

        it('handleHostKicked should reset state', () => {
            const handleHostKicked = (service as any).handleHostKicked;
            handleHostKicked.call(service);
            expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
        });

        it('handleOtherPlayerKicked should call updatePlayersFromEvent if players list exists', () => {
            const handleOtherPlayerKicked = (service as any).handleOtherPlayerKicked;
            const updatePlayersSpy = spyOn<any>(service, 'updatePlayersFromEvent');
            const eventWithPlayers = { playerId: 'p2', players: [{ id: 'p1' }] } as PlayerKickedNotificationDto;
            handleOtherPlayerKicked.call(service, eventWithPlayers);
            expect(updatePlayersSpy).toHaveBeenCalledWith(eventWithPlayers.players);
        });

        it('handleOtherPlayerKicked should not call updatePlayersFromEvent if players list is missing', () => {
            const handleOtherPlayerKicked = (service as any).handleOtherPlayerKicked;
            const updatePlayersSpy = spyOn<any>(service, 'updatePlayersFromEvent');
            const eventWithoutPlayers = { playerId: 'p2' } as PlayerKickedNotificationDto;
            handleOtherPlayerKicked.call(service, eventWithoutPlayers);
            expect(updatePlayersSpy).not.toHaveBeenCalled();
        });
    });
});
