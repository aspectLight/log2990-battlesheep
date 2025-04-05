// import { TestBed } from '@angular/core/testing';
// import { RoomEventType } from '@app/enums/connection.enum';
// import { CharacterCreationParams } from '@app/models/character';
// import { LobbyCreationParams } from '@app/models/lobby';
// import { CompleteLobbyParticipant } from '@app/models/participants';
// import { LobbyEventsService } from '@app/services/lobby-events/lobby-events.service';
// import { LobbyOperationsService } from '@app/services/lobby-operations/lobby-operations.service';
// import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
// import { RoomFailureReason } from '@common/dtos/room-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { Observable, of, Subject } from 'rxjs';
// import { LobbyFacadeService } from './lobby-facade.service';

// describe('LobbyFacadeService', () => {
//     let service: LobbyFacadeService;
//     let mockLobbyStateService: jasmine.SpyObj<LobbyStateService>;
//     let mockLobbyOperationsService: jasmine.SpyObj<LobbyOperationsService>;
//     let mockLobbyEventsService: jasmine.SpyObj<LobbyEventsService>;

//     const playersSignal = () =>
//         [
//             {
//                 id: 'player-123',
//                 name: 'Player 1',
//                 avatar: Avatar.BlueWarrior,
//                 attributeModifier: Attribute.Health,
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 80,
//                     [Attribute.Attack]: 60,
//                     [Attribute.Defense]: 50,
//                 },
//             },
//         ] as CompleteLobbyParticipant[];

//     const currentPlayerIdSignal = () => 'player-123';
//     const hostIdSignal = () => 'host-123';
//     const isHostSignal = () => false;
//     const roomIdSignal = () => 'room-123';
//     const isConnectedSignal = () => true;
//     const accessCodeSignal = () => 'access123';
//     const errorCodeSignal = () => null;

//     const roomEventsSubject = new Subject<{ type: RoomEventType; data?: unknown }>();

//     beforeEach(() => {
//         mockLobbyStateService = jasmine.createSpyObj(
//             'LobbyStateService',
//             ['updateRoomState', 'resetRoomState', 'setErrorCode', 'clearErrorCode', 'updateConnectionStatus', 'updatePlayers'],
//             {
//                 players: playersSignal,
//                 currentPlayerId: currentPlayerIdSignal,
//                 hostId: hostIdSignal,
//                 isHost: isHostSignal,
//                 roomId: roomIdSignal,
//                 isConnected: isConnectedSignal,
//                 accessCode: accessCodeSignal,
//                 errorCode: errorCodeSignal,
//             },
//         );

//         mockLobbyOperationsService = jasmine.createSpyObj('LobbyOperationsService', [
//             'createRoom',
//             'joinRoom',
//             'completeCharacterCreation',
//             'leaveRoom',
//             'kickPlayer',
//             'startLiveSession',
//         ]);

//         mockLobbyEventsService = jasmine.createSpyObj('LobbyEventsService', ['emitRoomEvent'], {
//             roomEvents$: roomEventsSubject.asObservable(),
//         });

//         TestBed.configureTestingModule({
//             providers: [
//                 LobbyFacadeService,
//                 { provide: LobbyStateService, useValue: mockLobbyStateService },
//                 { provide: LobbyOperationsService, useValue: mockLobbyOperationsService },
//                 { provide: LobbyEventsService, useValue: mockLobbyEventsService },
//             ],
//         });

//         service = TestBed.inject(LobbyFacadeService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('Signals and Observables', () => {
//         it('should properly expose signals from LobbyStateService', () => {
//             expect(service.players).toBe(mockLobbyStateService.players);
//             expect(service.currentPlayerId).toBe(mockLobbyStateService.currentPlayerId);
//             expect(service.hostId).toBe(mockLobbyStateService.hostId);
//             expect(service.isHost).toBe(mockLobbyStateService.isHost);
//             expect(service.roomId).toBe(mockLobbyStateService.roomId);
//             expect(service.isConnected).toBe(mockLobbyStateService.isConnected);
//             expect(service.accessCode).toBe(mockLobbyStateService.accessCode);
//             expect(service.errorCode).toBe(mockLobbyStateService.errorCode);
//         });

//         it('should properly expose roomEvents$ from LobbyEventsService', () => {
//             expect(service.roomEvents$).toBe(mockLobbyEventsService.roomEvents$);
//         });

//         it('should properly expose roomEventType enum', () => {
//             expect(service.roomEventType).toBe(RoomEventType);
//         });
//     });

//     describe('Operations Delegations', () => {
//         it('should delegate createRoom to LobbyOperationsService', () => {
//             const participant: CompleteLobbyParticipant = {
//                 id: 'player-123',
//                 name: 'Host',
//                 avatar: Avatar.BlueArcher,
//                 attributeModifier: Attribute.Attack,
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 80,
//                     [Attribute.Attack]: 60,
//                     [Attribute.Defense]: 50,
//                 },
//             };

//             const params: LobbyCreationParams = {
//                 gameTemplateId: 'game-123',
//                 participant,
//             };

//             mockLobbyOperationsService.createRoom.and.returnValue(of(void 0));

//             const result = service.createRoom(params);

//             expect(mockLobbyOperationsService.createRoom).toHaveBeenCalledWith(params);
//             expect(result).toEqual(jasmine.any(Observable));
//         });

//         it('should delegate joinRoom to LobbyOperationsService', () => {
//             const roomId = 'room-123';
//             mockLobbyOperationsService.joinRoom.and.returnValue(of(void 0));

//             const result = service.joinRoom(roomId);

//             expect(mockLobbyOperationsService.joinRoom).toHaveBeenCalledWith(roomId);
//             expect(result).toEqual(jasmine.any(Observable));
//         });

//         it('should delegate completeCharacterCreation to LobbyOperationsService', () => {
//             const params: CharacterCreationParams = {
//                 playerId: 'player-123',
//                 name: 'Player',
//                 avatar: Avatar.BlueWarrior,
//                 attributeModifier: Attribute.Health,
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 80,
//                     [Attribute.Attack]: 60,
//                     [Attribute.Defense]: 50,
//                 },
//             };
//             mockLobbyOperationsService.completeCharacterCreation.and.returnValue(of(void 0));

//             const result = service.completeCharacterCreation(params);

//             expect(mockLobbyOperationsService.completeCharacterCreation).toHaveBeenCalledWith(params);
//             expect(result).toEqual(jasmine.any(Observable));
//         });

//         it('should delegate leaveRoom to LobbyOperationsService', () => {
//             const roomId = 'room-123';
//             mockLobbyOperationsService.leaveRoom.and.returnValue(of(void 0));

//             const result = service.leaveRoom(roomId);

//             expect(mockLobbyOperationsService.leaveRoom).toHaveBeenCalledWith(roomId);
//             expect(result).toEqual(jasmine.any(Observable));
//         });

//         it('should delegate kickPlayer to LobbyOperationsService', () => {
//             const playerId = 'player-123';
//             mockLobbyOperationsService.kickPlayer.and.returnValue(of(void 0));

//             const result = service.kickPlayer(playerId);

//             expect(mockLobbyOperationsService.kickPlayer).toHaveBeenCalledWith(playerId);
//             expect(result).toEqual(jasmine.any(Observable));
//         });

//         it('should delegate startLiveSession to LobbyOperationsService', () => {
//             const roomId = 'room-123';
//             mockLobbyOperationsService.startLiveSession.and.returnValue(of(void 0));

//             const result = service.startLiveSession(roomId);

//             expect(mockLobbyOperationsService.startLiveSession).toHaveBeenCalledWith(roomId);
//             expect(result).toEqual(jasmine.any(Observable));
//         });
//     });

//     describe('State Delegations', () => {
//         it('should delegate updateRoomState to LobbyStateService', () => {
//             const roomId = 'room-123';
//             const playerId = 'player-123';
//             const hostId = 'host-123';

//             service.updateRoomState(roomId, playerId, hostId);

//             expect(mockLobbyStateService.updateRoomState).toHaveBeenCalledWith(roomId, playerId, hostId);
//         });

//         it('should delegate resetRoomState to LobbyStateService', () => {
//             service.resetRoomState();

//             expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
//         });

//         it('should delegate setErrorCode to LobbyStateService', () => {
//             const errorCode = RoomFailureReason.RoomNotFound;

//             service.setErrorCode(errorCode);

//             expect(mockLobbyStateService.setErrorCode).toHaveBeenCalledWith(errorCode);
//         });

//         it('should delegate clearErrorCode to LobbyStateService', () => {
//             service.clearErrorCode();

//             expect(mockLobbyStateService.clearErrorCode).toHaveBeenCalled();
//         });

//         it('should delegate setConnectionStatus to LobbyStateService', () => {
//             const isConnected = true;

//             service.setConnectionStatus(isConnected);

//             expect(mockLobbyStateService.updateConnectionStatus).toHaveBeenCalledWith(isConnected);
//         });

//         it('should delegate updatePlayers to LobbyStateService', () => {
//             const players = [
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
//             ] as CompleteLobbyParticipant[];

//             service.updatePlayers(players);

//             expect(mockLobbyStateService.updatePlayers).toHaveBeenCalledWith(players);
//         });
//     });

//     describe('Events Delegations', () => {
//         it('should delegate emitRoomEvent to LobbyEventsService', () => {
//             const eventType = RoomEventType.PlayerKicked;
//             const eventData = { playerId: 'player-123' };

//             service.emitRoomEvent(eventType, eventData);

//             expect(mockLobbyEventsService.emitRoomEvent).toHaveBeenCalledWith(eventType, eventData);
//         });
//     });

//     describe('getCurrentCharacter', () => {
//         it('should return null when currentPlayerId is null', () => {
//             const testMockLobbyStateService = jasmine.createSpyObj('LobbyStateService', [], {
//                 currentPlayerId: () => null,
//                 players: () => [],
//             });

//             TestBed.resetTestingModule();
//             TestBed.configureTestingModule({
//                 providers: [
//                     LobbyFacadeService,
//                     { provide: LobbyStateService, useValue: testMockLobbyStateService },
//                     { provide: LobbyOperationsService, useValue: mockLobbyOperationsService },
//                     { provide: LobbyEventsService, useValue: mockLobbyEventsService },
//                 ],
//             });

//             const testService = TestBed.inject(LobbyFacadeService);

//             const result = testService.getCurrentCharacter();
//             expect(result).toBeNull();
//         });

//         it('should return the character when player is found', () => {
//             const currentPlayer = {
//                 id: 'player-123',
//                 name: 'Player 1',
//                 avatar: Avatar.BlueWarrior,
//                 attributeModifier: Attribute.Health,
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 80,
//                     [Attribute.Attack]: 60,
//                     [Attribute.Defense]: 50,
//                 },
//             };

//             const testMockLobbyStateService = jasmine.createSpyObj('LobbyStateService', [], {
//                 currentPlayerId: () => 'player-123',
//                 players: () => [currentPlayer],
//             });

//             TestBed.resetTestingModule();
//             TestBed.configureTestingModule({
//                 providers: [
//                     LobbyFacadeService,
//                     { provide: LobbyStateService, useValue: testMockLobbyStateService },
//                     { provide: LobbyOperationsService, useValue: mockLobbyOperationsService },
//                     { provide: LobbyEventsService, useValue: mockLobbyEventsService },
//                 ],
//             });

//             const testService = TestBed.inject(LobbyFacadeService);

//             const result = testService.getCurrentCharacter();
//             expect(result).toEqual(currentPlayer);
//         });

//         it('should return null when player is not found', () => {
//             const testMockLobbyStateService = jasmine.createSpyObj('LobbyStateService', [], {
//                 currentPlayerId: () => 'player-999',
//                 players: () => [
//                     {
//                         id: 'player-888',
//                         name: 'Different Player',
//                         avatar: Avatar.BlueWarrior,
//                         attributeModifier: Attribute.Health,
//                         attributes: {
//                             [Attribute.Health]: 100,
//                             [Attribute.Speed]: 80,
//                             [Attribute.Attack]: 60,
//                             [Attribute.Defense]: 50,
//                         },
//                     },
//                 ],
//             });

//             TestBed.resetTestingModule();
//             TestBed.configureTestingModule({
//                 providers: [
//                     LobbyFacadeService,
//                     { provide: LobbyStateService, useValue: testMockLobbyStateService },
//                     { provide: LobbyOperationsService, useValue: mockLobbyOperationsService },
//                     { provide: LobbyEventsService, useValue: mockLobbyEventsService },
//                 ],
//             });

//             const testService = TestBed.inject(LobbyFacadeService);

//             const result = testService.getCurrentCharacter();
//             expect(result).toBeNull();
//         });
//     });

//     describe('cleanup', () => {
//         it('should call resetRoomState', () => {
//             service.cleanup();

//             expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
//         });
//     });
// });
