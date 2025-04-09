// import { TestBed } from '@angular/core/testing';
// import { Subject } from 'rxjs';

// import { CompleteLobbyParticipant } from '@app/models/participants';
// import { SocketClientService } from '@app/services/socket-client.service';
// import { RoomFailureReason } from '@common/dtos/room-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { LobbyStateService } from './lobby-state.service';

// describe('LobbyStateService', () => {
//     let service: LobbyStateService;
//     let mockSocketClientService: jasmine.SpyObj<SocketClientService>;
//     let socketIdSubject: Subject<string | null>;

//     const mockPlayers: CompleteLobbyParticipant[] = [
//         {
//             id: 'player-1',
//             name: 'Player 1',
//             avatar: Avatar.BlueWarrior,
//             attributeModifier: Attribute.Health,
//             attributes: {
//                 [Attribute.Health]: 100,
//                 [Attribute.Speed]: 80,
//                 [Attribute.Attack]: 60,
//                 [Attribute.Defense]: 50,
//             },
//         },
//         {
//             id: 'player-2',
//             name: 'Player 2',
//             avatar: Avatar.RedWarrior,
//             attributeModifier: Attribute.Attack,
//             attributes: {
//                 [Attribute.Health]: 90,
//                 [Attribute.Speed]: 70,
//                 [Attribute.Attack]: 85,
//                 [Attribute.Defense]: 45,
//             },
//         },
//     ];

//     beforeEach(() => {
//         socketIdSubject = new Subject<string | null>();
//         mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['getSocketId$']);
//         mockSocketClientService.getSocketId$.and.returnValue(socketIdSubject.asObservable());

//         TestBed.configureTestingModule({
//             providers: [LobbyStateService, { provide: SocketClientService, useValue: mockSocketClientService }],
//         });

//         service = TestBed.inject(LobbyStateService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('initial state', () => {
//         it('should have empty initial state', () => {
//             const state = service.getState();
//             expect(state.players).toEqual([]);
//             expect(state.currentPlayerId).toBeNull();
//             expect(state.hostId).toBeNull();
//             expect(state.roomId).toBeNull();
//             expect(state.isConnected).toBeFalse();
//             expect(state.accessCode).toBeNull();
//             expect(state.errorCode).toBeNull();
//         });

//         it('should have initial computed values matching initial state', () => {
//             expect(service.players()).toEqual([]);
//             expect(service.currentPlayerId()).toBeNull();
//             expect(service.hostId()).toBeNull();
//             expect(service.roomId()).toBeNull();
//             expect(service.isConnected()).toBeFalse();

//             expect(service.isHost()).toBeFalse();

//             expect(service.accessCode()).toBeNull();
//             expect(service.errorCode()).toBeNull();
//         });
//     });

//     describe('socketId subscription', () => {
//         it('should update currentPlayerId when socket ID is received', () => {
//             const testSocketId = 'socket-123';

//             socketIdSubject.next(testSocketId);

//             expect(service.currentPlayerId()).toBe(testSocketId);
//         });

//         it('should not update currentPlayerId when socket ID is null', () => {
//             service.updateCurrentPlayerId('initial-id');
//             expect(service.currentPlayerId()).toBe('initial-id');

//             socketIdSubject.next(null);

//             expect(service.currentPlayerId()).toBe('initial-id');
//         });
//     });

//     describe('updatePlayers', () => {
//         it('should update players in state', () => {
//             service.updatePlayers(mockPlayers);

//             expect(service.players()).toEqual(mockPlayers);
//             expect(service.getState().players).toEqual(mockPlayers);
//         });
//     });

//     describe('updateCurrentPlayerId', () => {
//         it('should update currentPlayerId in state', () => {
//             const playerId = 'player-123';

//             service.updateCurrentPlayerId(playerId);

//             expect(service.currentPlayerId()).toBe(playerId);
//             expect(service.getState().currentPlayerId).toBe(playerId);
//         });
//     });

//     describe('updateHostId', () => {
//         it('should update hostId in state', () => {
//             const hostId = 'host-123';

//             service.updateHostId(hostId);

//             expect(service.hostId()).toBe(hostId);
//             expect(service.getState().hostId).toBe(hostId);
//         });
//     });

//     describe('updateRoomId', () => {
//         it('should update roomId with same accessCode when accessCode is not provided', () => {
//             const roomId = 'room-123';

//             service.updateRoomId(roomId);

//             expect(service.roomId()).toBe(roomId);
//             expect(service.accessCode()).toBe(roomId);
//             expect(service.getState().roomId).toBe(roomId);
//             expect(service.getState().accessCode).toBe(roomId);
//         });

//         it('should update roomId with specified accessCode when provided', () => {
//             const roomId = 'room-123';
//             const accessCode = 'ABC123';

//             service.updateRoomId(roomId, accessCode);

//             expect(service.roomId()).toBe(roomId);
//             expect(service.accessCode()).toBe(accessCode);
//             expect(service.getState().roomId).toBe(roomId);
//             expect(service.getState().accessCode).toBe(accessCode);
//         });
//     });

//     describe('updateConnectionStatus', () => {
//         it('should update isConnected to true in state', () => {
//             service.updateConnectionStatus(true);

//             expect(service.isConnected()).toBeTrue();
//             expect(service.getState().isConnected).toBeTrue();
//         });

//         it('should update isConnected to false in state', () => {
//             service.updateConnectionStatus(true);
//             expect(service.isConnected()).toBeTrue();

//             service.updateConnectionStatus(false);

//             expect(service.isConnected()).toBeFalse();
//             expect(service.getState().isConnected).toBeFalse();
//         });
//     });

//     describe('setErrorCode and clearErrorCode', () => {
//         it('should set error code in state', () => {
//             const errorCode = RoomFailureReason.RoomNotFound;

//             service.setErrorCode(errorCode);

//             expect(service.errorCode()).toBe(errorCode);
//             expect(service.getState().errorCode).toBe(errorCode);
//         });

//         it('should clear error code in state', () => {
//             service.setErrorCode(RoomFailureReason.RoomNotFound);
//             expect(service.errorCode()).toBe(RoomFailureReason.RoomNotFound);

//             service.clearErrorCode();

//             expect(service.errorCode()).toBeNull();
//             expect(service.getState().errorCode).toBeNull();
//         });
//     });

//     describe('updateRoomState', () => {
//         it('should update multiple state properties at once', () => {
//             const roomId = 'room-123';
//             const playerId = 'player-123';
//             const hostId = 'host-123';

//             service.updateRoomState(roomId, playerId, hostId);

//             expect(service.roomId()).toBe(roomId);
//             expect(service.currentPlayerId()).toBe(playerId);
//             expect(service.hostId()).toBe(hostId);
//             expect(service.isConnected()).toBeTrue();
//             expect(service.accessCode()).toBe(roomId);
//         });
//     });

//     describe('resetRoomState', () => {
//         it('should reset all state properties to initial values', () => {
//             service.updatePlayers(mockPlayers);
//             service.updateCurrentPlayerId('player-123');
//             service.updateHostId('host-123');
//             service.updateRoomId('room-123');
//             service.updateConnectionStatus(true);
//             service.setErrorCode(RoomFailureReason.RoomNotFound);

//             service.resetRoomState();

//             expect(service.players()).toEqual([]);
//             expect(service.currentPlayerId()).toBeNull();
//             expect(service.hostId()).toBeNull();
//             expect(service.roomId()).toBeNull();
//             expect(service.isConnected()).toBeFalse();
//             expect(service.accessCode()).toBeNull();
//             expect(service.errorCode()).toBeNull();
//         });
//     });

//     describe('isHost', () => {
//         it('should return true when currentPlayerId equals hostId', () => {
//             const playerId = 'player-123';

//             service.updateCurrentPlayerId(playerId);
//             service.updateHostId(playerId);

//             expect(service.isHost()).toBeTrue();
//         });

//         it('should return false when currentPlayerId differs from hostId', () => {
//             service.updateCurrentPlayerId('player-123');
//             service.updateHostId('host-456');

//             expect(service.isHost()).toBeFalse();
//         });

//         it('should return false when currentPlayerId is null', () => {
//             service.updateHostId('host-123');

//             expect(service.isHost()).toBeFalse();
//         });

//         it('should return false when hostId is null', () => {
//             service.updateCurrentPlayerId('player-123');

//             expect(service.isHost()).toBeFalse();
//         });
//     });

//     describe('getState', () => {
//         it('should return the current state', () => {
//             service.updatePlayers(mockPlayers);
//             service.updateCurrentPlayerId('player-123');
//             service.updateHostId('host-123');
//             service.updateRoomId('room-123');
//             service.updateConnectionStatus(true);
//             service.setErrorCode(RoomFailureReason.RoomNotFound);

//             const state = service.getState();

//             expect(state.players).toEqual(mockPlayers);
//             expect(state.currentPlayerId).toBe('player-123');
//             expect(state.hostId).toBe('host-123');
//             expect(state.roomId).toBe('room-123');
//             expect(state.isConnected).toBeTrue();
//             expect(state.accessCode).toBe('room-123');
//             expect(state.errorCode).toBe(RoomFailureReason.RoomNotFound);
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should complete the destroy$ subject', () => {
//             const completeSpy = jasmine.createSpy('complete');

//             (service as unknown).destroy$.subscribe({
//                 complete: completeSpy,
//             });

//             service.ngOnDestroy();

//             expect(completeSpy).toHaveBeenCalled();
//         });
//     });
// });
