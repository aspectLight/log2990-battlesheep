// /* eslint-disable max-lines */
// import { TestBed } from '@angular/core/testing';
// import { RoomEventType } from '@app/enums/connection.enum';
// import { ParticipantDto } from '@app/interfaces/session.interface';
// import { CompleteLobbyParticipant } from '@app/models/participants';
// import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
// import { ParticipantMapperService } from '@app/services/participant-mapper/participant-mapper.service';
// import { WaitingRoomDtoMapperService } from '@app/services/waiting-room-dto-mapper/waiting-room-dto-mapper.service';
// import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
// import {
//     AdminLeftNotificationDto,
//     LobbyPlayersChangedEventDto,
//     PlayerKickedNotificationDto,
//     WaitingRoomPlayerDto,
// } from '@common/dtos/room-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { Subject } from 'rxjs';
// import { LobbyEventsService } from './lobby-events.service';

// describe('LobbyEventsService', () => {
//     let service: LobbyEventsService;
//     let mockLobbyStateService: jasmine.SpyObj<LobbyStateService>;
//     let mockDtoMapper: jasmine.SpyObj<WaitingRoomDtoMapperService>;
//     let mockParticipantMapper: jasmine.SpyObj<ParticipantMapperService>;
//     let mockSocketService: jasmine.SpyObj<WaitingRoomSocketService>;

//     let playersChangedSubject: Subject<LobbyPlayersChangedEventDto>;
//     let playerLeftSubject: Subject<AdminLeftNotificationDto>;
//     let adminLeftSubject: Subject<AdminLeftNotificationDto>;
//     let playerKickedSubject: Subject<PlayerKickedNotificationDto>;

//     beforeEach(() => {
//         mockLobbyStateService = jasmine.createSpyObj('LobbyStateService', ['currentPlayerId', 'hostId', 'updatePlayers', 'resetRoomState']);

//         mockDtoMapper = jasmine.createSpyObj('WaitingRoomDtoMapperService', [
//             'convertLobbyEventToParticipants',
//             'convertWaitingRoomPlayersToParticipants',
//         ]);

//         mockParticipantMapper = jasmine.createSpyObj('ParticipantMapperService', ['mapParticipantsList']);

//         playersChangedSubject = new Subject<LobbyPlayersChangedEventDto>();
//         playerLeftSubject = new Subject<AdminLeftNotificationDto>();
//         adminLeftSubject = new Subject<AdminLeftNotificationDto>();
//         playerKickedSubject = new Subject<PlayerKickedNotificationDto>();

//         mockSocketService = jasmine.createSpyObj('WaitingRoomSocketService', [
//             'onPlayersChanged',
//             'onPlayerLeftNotification',
//             'onAdminLeftNotification',
//             'onPlayerKickedNotification',
//         ]);

//         mockSocketService.onPlayersChanged.and.returnValue(playersChangedSubject.asObservable());
//         mockSocketService.onPlayerLeftNotification.and.returnValue(playerLeftSubject.asObservable());
//         mockSocketService.onAdminLeftNotification.and.returnValue(adminLeftSubject.asObservable());
//         mockSocketService.onPlayerKickedNotification.and.returnValue(playerKickedSubject.asObservable());

//         TestBed.configureTestingModule({
//             providers: [
//                 LobbyEventsService,
//                 { provide: LobbyStateService, useValue: mockLobbyStateService },
//                 { provide: WaitingRoomDtoMapperService, useValue: mockDtoMapper },
//                 { provide: ParticipantMapperService, useValue: mockParticipantMapper },
//                 { provide: WaitingRoomSocketService, useValue: mockSocketService },
//             ],
//         });

//         service = TestBed.inject(LobbyEventsService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('emitRoomEvent', () => {
//         it('should emit the correct event through roomEvents$ observable', () => {
//             const eventType = RoomEventType.PlayerKicked;
//             const eventData = { playerId: 'player-123' };
//             let emittedEvent: unknown = null;

//             service.roomEvents$.subscribe((event) => {
//                 emittedEvent = event;
//             });

//             service.emitRoomEvent(eventType, eventData);

//             expect(emittedEvent).toEqual({
//                 type: eventType,
//                 data: eventData,
//             });
//         });
//     });

//     describe('handlePlayersChangedEvent', () => {
//         it('should update players when valid event is received', () => {
//             const currentPlayerId = 'player-123';
//             mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);

//             const participants = [
//                 {
//                     playerId: 'player-123',
//                     name: 'Player 1',
//                     avatar: Avatar.BlueWarrior,
//                     attributeModifier: Attribute.Health,
//                     attributes: {
//                         [Attribute.Health]: 100,
//                         [Attribute.Speed]: 80,
//                         [Attribute.Attack]: 60,
//                         [Attribute.Defense]: 50,
//                     },
//                 },
//                 {
//                     playerId: 'player-456',
//                     name: 'Player 2',
//                     avatar: Avatar.RedWarrior,
//                     attributeModifier: Attribute.Attack,
//                     attributes: {
//                         [Attribute.Health]: 90,
//                         [Attribute.Speed]: 70,
//                         [Attribute.Attack]: 100,
//                         [Attribute.Defense]: 40,
//                     },
//                 },
//             ];

//             const event: LobbyPlayersChangedEventDto = {
//                 roomId: 'room-123',
//                 participants,
//             };

//             const mappedParticipants: ParticipantDto[] = participants as ParticipantDto[];
//             const mappedPlayers: CompleteLobbyParticipant[] = [
//                 {
//                     id: 'player-123',
//                     name: 'Player 1',
//                     avatar: Avatar.BlueWarrior,
//                     attributeModifier: Attribute.Health,
//                     attributes: {
//                         [Attribute.Health]: 100,
//                         [Attribute.Speed]: 80,
//                         [Attribute.Attack]: 60,
//                         [Attribute.Defense]: 50,
//                     },
//                 },
//                 {
//                     id: 'player-456',
//                     name: 'Player 2',
//                     avatar: Avatar.RedWarrior,
//                     attributeModifier: Attribute.Attack,
//                     attributes: {
//                         [Attribute.Health]: 90,
//                         [Attribute.Speed]: 70,
//                         [Attribute.Attack]: 100,
//                         [Attribute.Defense]: 40,
//                     },
//                 },
//             ];

//             mockDtoMapper.convertLobbyEventToParticipants.and.returnValue(mappedParticipants);
//             mockParticipantMapper.mapParticipantsList.and.returnValue(mappedPlayers);

//             playersChangedSubject.next(event);

//             expect(mockDtoMapper.convertLobbyEventToParticipants).toHaveBeenCalledWith(event);
//             expect(mockParticipantMapper.mapParticipantsList).toHaveBeenCalledWith(mappedParticipants, currentPlayerId);
//             expect(mockLobbyStateService.updatePlayers).toHaveBeenCalledWith(mappedPlayers);
//         });

//         it('should not update players when participants array is empty', () => {
//             const event: LobbyPlayersChangedEventDto = {
//                 roomId: 'room-123',
//                 participants: [],
//             };

//             playersChangedSubject.next(event);

//             expect(mockDtoMapper.convertLobbyEventToParticipants).not.toHaveBeenCalled();
//             expect(mockParticipantMapper.mapParticipantsList).not.toHaveBeenCalled();
//             expect(mockLobbyStateService.updatePlayers).not.toHaveBeenCalled();
//         });

//         it('should not update players when currentPlayerId is null', () => {
//             mockLobbyStateService.currentPlayerId.and.returnValue(null);

//             const event: LobbyPlayersChangedEventDto = {
//                 roomId: 'room-123',
//                 participants: [
//                     {
//                         playerId: 'player-123',
//                         name: 'Player 1',
//                         avatar: Avatar.BlueWarrior,
//                         attributeModifier: Attribute.Health,
//                         attributes: {} as Record<Attribute, number>,
//                     },
//                 ],
//             };

//             playersChangedSubject.next(event);

//             expect(mockDtoMapper.convertLobbyEventToParticipants).not.toHaveBeenCalled();
//             expect(mockParticipantMapper.mapParticipantsList).not.toHaveBeenCalled();
//             expect(mockLobbyStateService.updatePlayers).not.toHaveBeenCalled();
//         });
//     });

//     describe('handlePlayerLeftEvent', () => {
//         it('should reset room state and emit PlayerLeft event when current player left', () => {
//             const currentPlayerId = 'player-123';
//             mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);

//             const event: AdminLeftNotificationDto = {
//                 roomId: 'room-123',
//                 playerId: currentPlayerId,
//             };

//             spyOn(service, 'emitRoomEvent');

//             playerLeftSubject.next(event);

//             expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
//         });

//         it('should update players list when another player left', () => {
//             const currentPlayerId = 'player-123';
//             mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);

//             const playersList: WaitingRoomPlayerDto[] = [
//                 {
//                     id: 'player-456',
//                     name: 'Player 2',
//                     avatar: Avatar.RedWarrior,
//                     attributeModifier: Attribute.Attack,
//                     attributes: {} as Record<Attribute, number>,
//                 },
//             ];

//             const event: AdminLeftNotificationDto & { players: WaitingRoomPlayerDto[] } = {
//                 roomId: 'room-123',
//                 playerId: 'player-789',
//                 players: playersList,
//             };

//             const mappedParticipants: ParticipantDto[] = [
//                 {
//                     playerId: 'player-456',
//                     name: 'Player 2',
//                     avatar: Avatar.RedWarrior,
//                     attributeModifier: Attribute.Attack,
//                     attributes: {} as Record<Attribute, number>,
//                 },
//             ];

//             const mappedPlayers: CompleteLobbyParticipant[] = [
//                 {
//                     id: 'player-456',
//                     name: 'Player 2',
//                     avatar: Avatar.RedWarrior,
//                     attributeModifier: Attribute.Attack,
//                     attributes: {} as Record<Attribute, number>,
//                 },
//             ];

//             mockDtoMapper.convertWaitingRoomPlayersToParticipants.and.returnValue(mappedParticipants);
//             mockParticipantMapper.mapParticipantsList.and.returnValue(mappedPlayers);

//             playerLeftSubject.next(event);

//             expect(mockDtoMapper.convertWaitingRoomPlayersToParticipants).toHaveBeenCalledWith(playersList);
//             expect(mockParticipantMapper.mapParticipantsList).toHaveBeenCalledWith(mappedParticipants, currentPlayerId);
//             expect(mockLobbyStateService.updatePlayers).toHaveBeenCalledWith(mappedPlayers);
//         });

//         it('should do nothing when currentPlayerId is null', () => {
//             mockLobbyStateService.currentPlayerId.and.returnValue(null);

//             const event: AdminLeftNotificationDto = {
//                 roomId: 'room-123',
//                 playerId: 'player-123',
//             };

//             spyOn(service, 'emitRoomEvent');

//             playerLeftSubject.next(event);

//             expect(mockLobbyStateService.resetRoomState).not.toHaveBeenCalled();
//         });
//     });

//     describe('handleAdminLeftEvent', () => {
//         it('should reset room state and emit AdminLeft event', () => {
//             spyOn(service, 'emitRoomEvent');

//             adminLeftSubject.next({} as AdminLeftNotificationDto);

//             expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
//             expect(service.emitRoomEvent).toHaveBeenCalledWith(RoomEventType.AdminLeft);
//         });
//     });

//     describe('handlePlayerKickedEvent', () => {
//         it('should reset room state and emit PlayerKicked event when current player is kicked', () => {
//             const currentPlayerId = 'player-123';
//             const hostId = 'host-123';
//             mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);
//             mockLobbyStateService.hostId.and.returnValue(hostId);

//             const event: PlayerKickedNotificationDto = {
//                 roomId: 'room-123',
//                 playerId: currentPlayerId,
//             };

//             spyOn(service, 'emitRoomEvent');

//             playerKickedSubject.next(event);

//             expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
//             expect(service.emitRoomEvent).toHaveBeenCalledWith(RoomEventType.PlayerKicked);
//         });

//         it('should reset room state and emit RoomClosed event when host is kicked', () => {
//             const currentPlayerId = 'player-123';
//             const hostId = 'host-123';
//             mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);
//             mockLobbyStateService.hostId.and.returnValue(hostId);

//             const event: PlayerKickedNotificationDto = {
//                 roomId: 'room-123',
//                 playerId: hostId,
//             };

//             spyOn(service, 'emitRoomEvent');

//             playerKickedSubject.next(event);

//             expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
//             expect(service.emitRoomEvent).toHaveBeenCalledWith(RoomEventType.RoomClosed);
//         });

//         it('should update players list when another player is kicked', () => {
//             const currentPlayerId = 'player-123';
//             const hostId = 'host-123';
//             mockLobbyStateService.currentPlayerId.and.returnValue(currentPlayerId);
//             mockLobbyStateService.hostId.and.returnValue(hostId);

//             const playersList: WaitingRoomPlayerDto[] = [
//                 {
//                     id: 'host-123',
//                     name: 'Host',
//                     avatar: Avatar.BlueArcher,
//                     attributeModifier: Attribute.Health,
//                     attributes: {} as Record<Attribute, number>,
//                 },
//                 {
//                     id: 'player-123',
//                     name: 'Player 1',
//                     avatar: Avatar.BlueWarrior,
//                     attributeModifier: Attribute.Attack,
//                     attributes: {} as Record<Attribute, number>,
//                 },
//             ];

//             const event: PlayerKickedNotificationDto = {
//                 roomId: 'room-123',
//                 playerId: 'player-456',
//                 players: playersList,
//             };

//             const mappedParticipants: ParticipantDto[] = [
//                 {
//                     playerId: 'host-123',
//                     name: 'Host',
//                     avatar: Avatar.BlueArcher,
//                     attributeModifier: Attribute.Health,
//                     attributes: {} as Record<Attribute, number>,
//                 },
//                 {
//                     playerId: 'player-123',
//                     name: 'Player 1',
//                     avatar: Avatar.BlueWarrior,
//                     attributeModifier: Attribute.Attack,
//                     attributes: {} as Record<Attribute, number>,
//                 },
//             ];

//             const mappedPlayers: CompleteLobbyParticipant[] = [
//                 {
//                     id: 'host-123',
//                     name: 'Host',
//                     avatar: Avatar.BlueArcher,
//                     attributeModifier: Attribute.Health,
//                     attributes: {} as Record<Attribute, number>,
//                 },
//                 {
//                     id: 'player-123',
//                     name: 'Player 1',
//                     avatar: Avatar.BlueWarrior,
//                     attributeModifier: Attribute.Attack,
//                     attributes: {} as Record<Attribute, number>,
//                 },
//             ];

//             mockDtoMapper.convertWaitingRoomPlayersToParticipants.and.returnValue(mappedParticipants);
//             mockParticipantMapper.mapParticipantsList.and.returnValue(mappedPlayers);

//             playerKickedSubject.next(event);

//             expect(mockDtoMapper.convertWaitingRoomPlayersToParticipants).toHaveBeenCalledWith(playersList);
//             expect(mockParticipantMapper.mapParticipantsList).toHaveBeenCalledWith(mappedParticipants, currentPlayerId);
//             expect(mockLobbyStateService.updatePlayers).toHaveBeenCalledWith(mappedPlayers);
//         });

//         it('should do nothing when currentPlayerId is null', () => {
//             mockLobbyStateService.currentPlayerId.and.returnValue(null);
//             mockLobbyStateService.hostId.and.returnValue('host-123');

//             const event: PlayerKickedNotificationDto = {
//                 roomId: 'room-123',
//                 playerId: 'player-123',
//             };

//             spyOn(service, 'emitRoomEvent');

//             playerKickedSubject.next(event);

//             expect(mockLobbyStateService.resetRoomState).not.toHaveBeenCalled();
//             expect(service.emitRoomEvent).not.toHaveBeenCalled();
//         });

//         it('should do nothing when hostId is null', () => {
//             mockLobbyStateService.currentPlayerId.and.returnValue('player-123');
//             mockLobbyStateService.hostId.and.returnValue(null);

//             const event: PlayerKickedNotificationDto = {
//                 roomId: 'room-123',
//                 playerId: 'player-123',
//             };

//             spyOn(service, 'emitRoomEvent');

//             playerKickedSubject.next(event);

//             expect(mockLobbyStateService.resetRoomState).not.toHaveBeenCalled();
//             expect(service.emitRoomEvent).not.toHaveBeenCalled();
//         });
//     });

//     describe('updatePlayersFromEvent', () => {
//         it('should not update players when currentPlayerId is null', () => {
//             mockLobbyStateService.currentPlayerId.and.returnValue(null);

//             const playersList: WaitingRoomPlayerDto[] = [
//                 {
//                     id: 'player-456',
//                     name: 'Player 2',
//                     avatar: Avatar.RedWarrior,
//                     attributeModifier: Attribute.Attack,
//                     attributes: {} as Record<Attribute, number>,
//                 },
//             ];

//             const updatePlayersFromEvent = (service as unknown).updatePlayersFromEvent.bind(service);

//             updatePlayersFromEvent(playersList);

//             expect(mockDtoMapper.convertWaitingRoomPlayersToParticipants).not.toHaveBeenCalled();
//             expect(mockParticipantMapper.mapParticipantsList).not.toHaveBeenCalled();
//             expect(mockLobbyStateService.updatePlayers).not.toHaveBeenCalled();
//         });
//     });
// });
