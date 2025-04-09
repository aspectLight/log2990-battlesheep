// /* eslint-disable max-lines */
// import { TestBed } from '@angular/core/testing';
// import { CharacterCreationParams } from '@app/models/character';
// import { LobbyCreationParams } from '@app/models/lobby';
// import { CompleteLobbyParticipant } from '@app/models/participants';
// import { CharacterSessionMapperService } from '@app/services/character-session-mapper.service';
// import { UserRoleService } from '@app/services/user-role.service';
// import { RoomFailureReason, StartGameFailureReason } from '@common/dtos/room-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { firstValueFrom, Observable, of, throwError } from 'rxjs';
// import { LobbyErrorHandlerService } from './lobby-error-handler.service';
// import { LobbyOperationsService } from './lobby-operations.service';
// import { LobbyStateService } from './lobby-state.service';
// import { SocketClientService } from './socket-client.service';
// import { WaitingRoomSocketService } from './waiting-room-socket.service';

// describe('LobbyOperationsService', () => {
//     let service: LobbyOperationsService;
//     let mockSocketClientService: jasmine.SpyObj<SocketClientService>;
//     let mockLobbyStateService: jasmine.SpyObj<LobbyStateService>;
//     let mockErrorHandlerService: jasmine.SpyObj<LobbyErrorHandlerService>;
//     let mockUserRoleService: jasmine.SpyObj<UserRoleService>;
//     let mockCharacterMapper: jasmine.SpyObj<CharacterSessionMapperService>;
//     let mockSocketService: jasmine.SpyObj<WaitingRoomSocketService>;

//     beforeEach(() => {
//         mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['getSocketId', 'registerPlayerWithRoom']);
//         mockLobbyStateService = jasmine.createSpyObj('LobbyStateService', [
//             'clearErrorCode',
//             'updateHostId',
//             'updateRoomState',
//             'resetRoomState',
//             'updateConnectionStatus',
//         ]);
//         mockErrorHandlerService = jasmine.createSpyObj('LobbyErrorHandlerService', [
//             'validateSocketId',
//             'validateRoomId',
//             'validateIsCreator',
//             'handleError',
//             'handleOperationError',
//         ]);
//         mockUserRoleService = jasmine.createSpyObj('UserRoleService', ['isParticipant', 'isCreator', 'setParticipant', 'setCreator']);
//         mockCharacterMapper = jasmine.createSpyObj('CharacterSessionMapperService', ['mapLobbyParamsToCreateRoomRequest']);
//         mockSocketService = jasmine.createSpyObj('WaitingRoomSocketService', [
//             'createRoom',
//             'joinRoom',
//             'leaveRoom',
//             'kickPlayer',
//             'completeCharacterCreation',
//             'startLiveSession',
//         ]);

//         TestBed.configureTestingModule({
//             providers: [
//                 LobbyOperationsService,
//                 { provide: SocketClientService, useValue: mockSocketClientService },
//                 { provide: LobbyStateService, useValue: mockLobbyStateService },
//                 { provide: LobbyErrorHandlerService, useValue: mockErrorHandlerService },
//                 { provide: UserRoleService, useValue: mockUserRoleService },
//                 { provide: CharacterSessionMapperService, useValue: mockCharacterMapper },
//                 { provide: WaitingRoomSocketService, useValue: mockSocketService },
//             ],
//         });

//         service = TestBed.inject(LobbyOperationsService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('createRoom', () => {
//         it('should successfully create a room and update state', async () => {
//             const socketId = 'socket-123';
//             mockErrorHandlerService.validateSocketId.and.returnValue([socketId, null]);

//             const participant: CompleteLobbyParticipant = {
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

//             const params: LobbyCreationParams = {
//                 gameTemplateId: 'game-123',
//                 participant,
//             };

//             const mockRequest = {
//                 gameTemplateId: 'game-123',
//                 hostName: 'Player 1',
//                 hostAvatar: Avatar.BlueWarrior,
//                 attributeModifier: Attribute.Health,
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 80,
//                     [Attribute.Attack]: 60,
//                     [Attribute.Defense]: 50,
//                 },
//             };

//             const mockResponse = {
//                 roomId: 'room-123',
//             };

//             mockCharacterMapper.mapLobbyParamsToCreateRoomRequest.and.returnValue(mockRequest);
//             mockSocketService.createRoom.and.returnValue(of(mockResponse));

//             const result = service.createRoom(params);
//             await firstValueFrom(result);

//             expect(mockLobbyStateService.clearErrorCode).toHaveBeenCalled();
//             expect(mockErrorHandlerService.validateSocketId).toHaveBeenCalled();
//             expect(mockLobbyStateService.updateHostId).toHaveBeenCalledWith(socketId);
//             expect(mockCharacterMapper.mapLobbyParamsToCreateRoomRequest).toHaveBeenCalledWith(params);
//             expect(mockSocketService.createRoom).toHaveBeenCalledWith(mockRequest);
//             expect(mockSocketClientService.registerPlayerWithRoom).toHaveBeenCalledWith('room-123', socketId);
//             expect(mockLobbyStateService.updateRoomState).toHaveBeenCalledWith('room-123', socketId, socketId);
//         });

//         it('should return error observable when socket validation fails', () => {
//             const mockError = new Observable<never>();
//             mockErrorHandlerService.validateSocketId.and.returnValue(['', mockError]);

//             const params: LobbyCreationParams = {
//                 gameTemplateId: 'game-123',
//                 participant: {} as CompleteLobbyParticipant,
//             };

//             const result = service.createRoom(params);

//             expect(result).toBe(mockError);
//             expect(mockSocketService.createRoom).not.toHaveBeenCalled();
//         });

//         it('should handle error when socket response has no roomId', () => {
//             const socketId = 'socket-123';
//             mockErrorHandlerService.validateSocketId.and.returnValue([socketId, null]);

//             const params: LobbyCreationParams = {
//                 gameTemplateId: 'game-123',
//                 participant: {} as CompleteLobbyParticipant,
//             };

//             const mockRequest = {
//                 gameTemplateId: 'game-123',
//                 hostName: 'Host',
//                 hostAvatar: Avatar.BlueArcher,
//                 attributeModifier: Attribute.Health,
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 80,
//                     [Attribute.Attack]: 60,
//                     [Attribute.Defense]: 50,
//                 },
//             };

//             const mockResponse = {
//                 roomId: '',
//             };

//             mockCharacterMapper.mapLobbyParamsToCreateRoomRequest.and.returnValue(mockRequest);
//             mockSocketService.createRoom.and.returnValue(of(mockResponse));
//             mockErrorHandlerService.handleOperationError.and.returnValue(throwError(() => new Error('Test error')));

//             let errorCaught = false;
//             service.createRoom(params).subscribe({
//                 error: () => {
//                     errorCaught = true;
//                 },
//             });

//             expect(errorCaught).toBeTrue();
//             expect(mockErrorHandlerService.handleOperationError).toHaveBeenCalled();
//         });

//         it('should handle socket service errors', () => {
//             const socketId = 'socket-123';
//             mockErrorHandlerService.validateSocketId.and.returnValue([socketId, null]);

//             const params: LobbyCreationParams = {
//                 gameTemplateId: 'game-123',
//                 participant: {} as CompleteLobbyParticipant,
//             };

//             const mockRequest = {
//                 gameTemplateId: 'game-123',
//                 hostName: 'Test Host',
//                 hostAvatar: Avatar.BlueWarrior,
//                 attributeModifier: Attribute.Health,
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 80,
//                     [Attribute.Attack]: 60,
//                     [Attribute.Defense]: 50,
//                 },
//             };

//             mockCharacterMapper.mapLobbyParamsToCreateRoomRequest.and.returnValue(mockRequest);
//             mockSocketService.createRoom.and.returnValue(throwError(() => new Error('Socket error')));
//             mockErrorHandlerService.handleOperationError.and.returnValue(throwError(() => new Error('Handled error')));

//             let errorCaught = false;
//             service.createRoom(params).subscribe({
//                 error: () => {
//                     errorCaught = true;
//                 },
//             });

//             expect(errorCaught).toBeTrue();
//             expect(mockErrorHandlerService.handleOperationError).toHaveBeenCalled();
//         });
//     });

//     describe('joinRoom', () => {
//         it('should successfully join a room and update state', async () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             const socketId = 'socket-123';
//             mockErrorHandlerService.validateSocketId.and.returnValue([socketId, null]);

//             const roomId = 'room-123';
//             const mockResponse = {
//                 isJoined: true,
//                 hostId: 'host-123',
//             };

//             mockSocketService.joinRoom.and.returnValue(of(mockResponse));

//             const result = service.joinRoom(roomId);
//             await firstValueFrom(result);

//             expect(mockUserRoleService.isParticipant).toHaveBeenCalled();
//             expect(mockUserRoleService.setParticipant).toHaveBeenCalled();
//             expect(mockLobbyStateService.clearErrorCode).toHaveBeenCalled();
//             expect(mockErrorHandlerService.validateSocketId).toHaveBeenCalled();
//             expect(mockSocketService.joinRoom).toHaveBeenCalledWith({ roomId, accessCode: roomId });
//             expect(mockSocketClientService.registerPlayerWithRoom).toHaveBeenCalledWith(roomId, socketId);
//             expect(mockLobbyStateService.updateRoomState).toHaveBeenCalledWith(roomId, socketId, 'host-123');
//         });

//         it('should update room state with empty hostId if response.hostId is undefined', async () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             const socketId = 'socket-999';
//             mockErrorHandlerService.validateSocketId.and.returnValue([socketId, null]);

//             const roomId = 'room-999';
//             const mockResponse = {
//                 isJoined: true,
//                 hostId: undefined,
//             };

//             mockSocketService.joinRoom.and.returnValue(of(mockResponse));
//             const result = service.joinRoom(roomId);
//             await firstValueFrom(result);

//             expect(mockLobbyStateService.updateRoomState).toHaveBeenCalledWith(roomId, socketId, '');
//         });

//         it('should return error observable when user is not a participant', () => {
//             mockUserRoleService.isParticipant.and.returnValue(false);
//             const mockError = new Observable<never>();
//             mockErrorHandlerService.handleError.and.returnValue(mockError);

//             const result = service.joinRoom('room-123');

//             expect(result).toBe(mockError);
//             expect(mockErrorHandlerService.handleError).toHaveBeenCalledWith(RoomFailureReason.PlayerAlreadyInRoom);
//             expect(mockSocketService.joinRoom).not.toHaveBeenCalled();
//         });

//         it('should return error observable when socket validation fails', () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             const mockError = new Observable<never>();
//             mockErrorHandlerService.validateSocketId.and.returnValue(['', mockError]);

//             const result = service.joinRoom('room-123');

//             expect(result).toBe(mockError);
//             expect(mockSocketService.joinRoom).not.toHaveBeenCalled();
//         });

//         it('should handle error when socket response indicates join failed', () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             const socketId = 'socket-123';
//             mockErrorHandlerService.validateSocketId.and.returnValue([socketId, null]);

//             const roomId = 'room-123';
//             const mockResponse = {
//                 isJoined: false,
//                 reason: RoomFailureReason.RoomNotFound,
//             };

//             mockSocketService.joinRoom.and.returnValue(of(mockResponse));
//             mockErrorHandlerService.handleOperationError.and.returnValue(throwError(() => new Error('Handled error')));

//             let errorCaught = false;
//             service.joinRoom(roomId).subscribe({
//                 error: () => {
//                     errorCaught = true;
//                 },
//             });

//             expect(errorCaught).toBeTrue();
//             expect(mockErrorHandlerService.handleOperationError).toHaveBeenCalled();
//         });

//         it('should handle socket service errors', () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             const socketId = 'socket-123';
//             mockErrorHandlerService.validateSocketId.and.returnValue([socketId, null]);

//             const roomId = 'room-123';
//             mockSocketService.joinRoom.and.returnValue(throwError(() => new Error('Socket error')));
//             mockErrorHandlerService.handleOperationError.and.returnValue(throwError(() => new Error('Handled error')));

//             let errorCaught = false;
//             service.joinRoom(roomId).subscribe({
//                 error: () => {
//                     errorCaught = true;
//                 },
//             });

//             expect(errorCaught).toBeTrue();
//             expect(mockErrorHandlerService.handleOperationError).toHaveBeenCalled();
//         });

//         it('should throw error with ServerError if response.isJoined is false and no reason is provided in joinRoom', () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             const socketId = 'socket-456';
//             mockErrorHandlerService.validateSocketId.and.returnValue([socketId, null]);

//             const roomId = 'room-222';
//             const mockResponse = {
//                 isJoined: false,
//                 // no reason provided
//             };

//             mockSocketService.joinRoom.and.returnValue(of(mockResponse));
//             mockErrorHandlerService.handleOperationError.and.callFake((error: Error) => throwError(() => error));

//             let errorMessage: string | undefined;
//             service.joinRoom(roomId).subscribe({
//                 error: (err) => {
//                     errorMessage = err.message;
//                 },
//             });

//             expect(errorMessage).toBe(RoomFailureReason.ServerError);
//         });

//         it('should attach the provided reason to error in joinRoom', () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             const socketId = 'socket-456';
//             mockErrorHandlerService.validateSocketId.and.returnValue([socketId, null]);

//             const roomId = 'room-333';
//             const reason = RoomFailureReason.RoomNotFound;
//             const mockResponse = {
//                 isJoined: false,
//                 reason,
//             };

//             mockSocketService.joinRoom.and.returnValue(of(mockResponse));
//             mockErrorHandlerService.handleOperationError.and.callFake((error: Error) => throwError(() => error));

//             let errorMessage: string | undefined;
//             service.joinRoom(roomId).subscribe({
//                 error: (err) => {
//                     errorMessage = err.message;
//                 },
//             });

//             expect(errorMessage).toBe(reason);
//         });
//     });

//     describe('leaveRoom', () => {
//         it('should successfully leave a room and reset state', async () => {
//             const socketId = 'socket-123';
//             mockErrorHandlerService.validateSocketId.and.returnValue([socketId, null]);
//             const roomId = 'room-123';

//             mockSocketService.leaveRoom.and.stub();

//             const result = service.leaveRoom(roomId);
//             await firstValueFrom(result);

//             expect(mockLobbyStateService.clearErrorCode).toHaveBeenCalled();
//             expect(mockErrorHandlerService.validateSocketId).toHaveBeenCalled();
//             expect(mockSocketService.leaveRoom).toHaveBeenCalledWith({ roomId, playerId: socketId });
//             expect(mockLobbyStateService.resetRoomState).toHaveBeenCalled();
//         });

//         it('should return error observable when socket validation fails', () => {
//             const mockError = new Observable<never>();
//             mockErrorHandlerService.validateSocketId.and.returnValue(['', mockError]);

//             const result = service.leaveRoom('room-123');

//             expect(result).toBe(mockError);
//             expect(mockSocketService.leaveRoom).not.toHaveBeenCalled();
//         });

//         it('should handle exceptions from socket service', () => {
//             const socketId = 'socket-123';
//             mockErrorHandlerService.validateSocketId.and.returnValue([socketId, null]);
//             const roomId = 'room-123';

//             mockSocketService.leaveRoom.and.throwError('Socket error');
//             mockErrorHandlerService.handleOperationError.and.returnValue(throwError(() => new Error('Handled error')));

//             let errorCaught = false;
//             service.leaveRoom(roomId).subscribe({
//                 error: () => {
//                     errorCaught = true;
//                 },
//             });

//             expect(errorCaught).toBeTrue();
//             expect(mockErrorHandlerService.handleOperationError).toHaveBeenCalled();
//         });
//     });

//     describe('kickPlayer', () => {
//         it('should successfully kick a player', () => {
//             mockErrorHandlerService.validateIsCreator.and.returnValue(null);
//             const roomId = 'room-123';
//             mockErrorHandlerService.validateRoomId.and.returnValue([roomId, null]);
//             mockErrorHandlerService.validateSocketId.and.returnValue(['socket-123', null]);
//             const playerId = 'player-123';

//             const mockResponse = {
//                 success: true,
//                 playerId,
//             };

//             mockSocketService.kickPlayer.and.returnValue(of(mockResponse));

//             const result = service.kickPlayer(playerId);

//             expect(mockErrorHandlerService.validateIsCreator).toHaveBeenCalled();
//             expect(mockLobbyStateService.clearErrorCode).toHaveBeenCalled();
//             expect(mockErrorHandlerService.validateRoomId).toHaveBeenCalled();
//             expect(mockErrorHandlerService.validateSocketId).toHaveBeenCalled();
//             expect(mockSocketService.kickPlayer).toHaveBeenCalledWith({ roomId, playerId });

//             let completed = false;
//             result.subscribe({
//                 next: () => {
//                     completed = true;
//                 },
//             });
//             expect(completed).toBeTrue();
//         });

//         it('should return error observable when creator role validation fails', () => {
//             const mockError = new Observable<never>();
//             mockErrorHandlerService.validateIsCreator.and.returnValue(mockError);

//             const result = service.kickPlayer('player-123');

//             expect(result).toBe(mockError);
//             expect(mockSocketService.kickPlayer).not.toHaveBeenCalled();
//         });

//         it('should return error observable when room validation fails', () => {
//             mockErrorHandlerService.validateIsCreator.and.returnValue(null);
//             const mockError = new Observable<never>();
//             mockErrorHandlerService.validateRoomId.and.returnValue(['', mockError]);

//             const result = service.kickPlayer('player-123');

//             expect(result).toBe(mockError);
//             expect(mockSocketService.kickPlayer).not.toHaveBeenCalled();
//         });

//         it('should return error observable when socket validation fails', () => {
//             mockErrorHandlerService.validateIsCreator.and.returnValue(null);
//             mockErrorHandlerService.validateRoomId.and.returnValue(['room-123', null]);
//             const mockError = new Observable<never>();
//             mockErrorHandlerService.validateSocketId.and.returnValue(['', mockError]);

//             const result = service.kickPlayer('player-123');

//             expect(result).toBe(mockError);
//             expect(mockSocketService.kickPlayer).not.toHaveBeenCalled();
//         });

//         it('should handle error when socket response indicates failure', () => {
//             mockErrorHandlerService.validateIsCreator.and.returnValue(null);
//             const roomId = 'room-123';
//             mockErrorHandlerService.validateRoomId.and.returnValue([roomId, null]);
//             mockErrorHandlerService.validateSocketId.and.returnValue(['socket-123', null]);
//             const playerId = 'player-123';

//             const mockResponse = {
//                 success: false,
//                 playerId,
//             };

//             mockSocketService.kickPlayer.and.returnValue(of(mockResponse));
//             mockErrorHandlerService.handleOperationError.and.returnValue(throwError(() => new Error('Handled error')));

//             let errorCaught = false;
//             service.kickPlayer(playerId).subscribe({
//                 error: () => {
//                     errorCaught = true;
//                 },
//             });

//             expect(errorCaught).toBeTrue();
//             expect(mockErrorHandlerService.handleOperationError).toHaveBeenCalled();
//         });

//         it('should handle socket service errors', () => {
//             mockErrorHandlerService.validateIsCreator.and.returnValue(null);
//             const roomId = 'room-123';
//             mockErrorHandlerService.validateRoomId.and.returnValue([roomId, null]);
//             mockErrorHandlerService.validateSocketId.and.returnValue(['socket-123', null]);
//             const playerId = 'player-123';

//             mockSocketService.kickPlayer.and.returnValue(throwError(() => new Error('Socket error')));
//             mockErrorHandlerService.handleOperationError.and.returnValue(throwError(() => new Error('Handled error')));

//             let errorCaught = false;
//             service.kickPlayer(playerId).subscribe({
//                 error: () => {
//                     errorCaught = true;
//                 },
//             });

//             expect(errorCaught).toBeTrue();
//             expect(mockErrorHandlerService.handleOperationError).toHaveBeenCalled();
//         });
//     });

//     describe('completeCharacterCreation', () => {
//         it('should successfully complete character creation and update state', async () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             mockUserRoleService.isCreator.and.returnValue(false);
//             const roomId = 'room-123';
//             mockErrorHandlerService.validateRoomId.and.returnValue([roomId, null]);

//             const params: CharacterCreationParams = {
//                 playerId: 'player-123',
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

//             const socketId = 'socket-123';
//             mockSocketClientService.getSocketId.and.returnValue(socketId);

//             const mockResponse = {
//                 isJoined: true,
//                 hostId: 'host-123',
//             };

//             mockSocketService.completeCharacterCreation.and.returnValue(of(mockResponse));

//             const result = service.completeCharacterCreation(params);
//             await firstValueFrom(result);

//             expect(mockLobbyStateService.clearErrorCode).toHaveBeenCalled();
//             expect(mockErrorHandlerService.validateRoomId).toHaveBeenCalled();
//             expect(mockSocketService.completeCharacterCreation).toHaveBeenCalledWith({
//                 roomId,
//                 playerName: params.name,
//                 playerAvatar: params.avatar,
//                 attributeModifier: params.attributeModifier,
//                 attributes: params.attributes,
//             });
//             expect(mockLobbyStateService.updateHostId).toHaveBeenCalledWith('host-123');
//             expect(mockLobbyStateService.updateConnectionStatus).toHaveBeenCalledWith(true);
//             expect(mockUserRoleService.setCreator).not.toHaveBeenCalled();
//         });

//         it('should set creator role if socket ID matches host ID', async () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             mockUserRoleService.isCreator.and.returnValue(false);
//             const roomId = 'room-123';
//             mockErrorHandlerService.validateRoomId.and.returnValue([roomId, null]);

//             const params: CharacterCreationParams = {
//                 playerId: 'player-123',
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

//             const socketId = 'socket-123';
//             mockSocketClientService.getSocketId.and.returnValue(socketId);

//             const mockResponse = {
//                 isJoined: true,
//                 hostId: socketId,
//             };

//             mockSocketService.completeCharacterCreation.and.returnValue(of(mockResponse));

//             const result = service.completeCharacterCreation(params);
//             await firstValueFrom(result);

//             expect(mockUserRoleService.setCreator).toHaveBeenCalled();
//         });

//         it('should return error when user has neither participant nor creator role', () => {
//             mockUserRoleService.isParticipant.and.returnValue(false);
//             mockUserRoleService.isCreator.and.returnValue(false);
//             const mockError = new Observable<never>();
//             mockErrorHandlerService.handleError.and.returnValue(mockError);

//             const params: CharacterCreationParams = {
//                 playerId: 'player-123',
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

//             const result = service.completeCharacterCreation(params);

//             expect(result).toBe(mockError);
//             expect(mockErrorHandlerService.handleError).toHaveBeenCalledWith(RoomFailureReason.PlayerAlreadyInRoom);
//             expect(mockSocketService.completeCharacterCreation).not.toHaveBeenCalled();
//         });

//         it('should return error observable when room validation fails', () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             mockUserRoleService.isCreator.and.returnValue(false);
//             const mockError = new Observable<never>();
//             mockErrorHandlerService.validateRoomId.and.returnValue(['', mockError]);

//             const params: CharacterCreationParams = {
//                 playerId: 'player-123',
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

//             const result = service.completeCharacterCreation(params);

//             expect(result).toBe(mockError);
//             expect(mockSocketService.completeCharacterCreation).not.toHaveBeenCalled();
//         });

//         it('should update hostId with empty string if response.hostId is undefined in completeCharacterCreation', async () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             mockUserRoleService.isCreator.and.returnValue(false);
//             const roomId = 'room-888';
//             mockErrorHandlerService.validateRoomId.and.returnValue([roomId, null]);

//             const params: CharacterCreationParams = {
//                 playerId: 'player-888',
//                 name: 'Player Test',
//                 avatar: Avatar.BlueWarrior,
//                 attributeModifier: Attribute.Health,
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 80,
//                     [Attribute.Attack]: 60,
//                     [Attribute.Defense]: 50,
//                 },
//             };

//             const socketId = 'socket-888';
//             mockSocketClientService.getSocketId.and.returnValue(socketId);

//             const mockResponse = {
//                 isJoined: true,
//                 hostId: undefined,
//             };

//             mockSocketService.completeCharacterCreation.and.returnValue(of(mockResponse));

//             const result = service.completeCharacterCreation(params);
//             await firstValueFrom(result);

//             expect(mockLobbyStateService.updateHostId).toHaveBeenCalledWith('');
//         });

//         // New tests for completeCharacterCreation error reasons
//         it('should throw error with ServerError if response.isJoined is false and no reason is provided in completeCharacterCreation', () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             mockUserRoleService.isCreator.and.returnValue(false);
//             const roomId = 'room-444';
//             mockErrorHandlerService.validateRoomId.and.returnValue([roomId, null]);

//             const params: CharacterCreationParams = {
//                 playerId: 'player-123',
//                 name: 'Player Test',
//                 avatar: Avatar.BlueWarrior,
//                 attributeModifier: Attribute.Health,
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 80,
//                     [Attribute.Attack]: 60,
//                     [Attribute.Defense]: 50,
//                 },
//             };

//             const mockResponse = {
//                 isJoined: false,
//                 // no reason provided
//             };

//             mockSocketService.completeCharacterCreation.and.returnValue(of(mockResponse));
//             mockErrorHandlerService.handleOperationError.and.callFake((error: Error) => throwError(() => error));

//             let errorMessage: string | undefined;
//             service.completeCharacterCreation(params).subscribe({
//                 error: (err) => {
//                     errorMessage = err.message;
//                 },
//             });

//             expect(errorMessage).toBe(RoomFailureReason.ServerError);
//         });

//         it('should attach the provided reason to error in completeCharacterCreation', () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             mockUserRoleService.isCreator.and.returnValue(false);
//             const roomId = 'room-555';
//             mockErrorHandlerService.validateRoomId.and.returnValue([roomId, null]);

//             const params: CharacterCreationParams = {
//                 playerId: 'player-123',
//                 name: 'Player Test',
//                 avatar: Avatar.BlueWarrior,
//                 attributeModifier: Attribute.Health,
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 80,
//                     [Attribute.Attack]: 60,
//                     [Attribute.Defense]: 50,
//                 },
//             };

//             const reason = RoomFailureReason.RoomNotFound;
//             const mockResponse = {
//                 isJoined: false,
//                 reason,
//             };

//             mockSocketService.completeCharacterCreation.and.returnValue(of(mockResponse));
//             mockErrorHandlerService.handleOperationError.and.callFake((error: Error) => throwError(() => error));

//             let errorMessage: string | undefined;
//             service.completeCharacterCreation(params).subscribe({
//                 error: (err) => {
//                     errorMessage = err.message;
//                 },
//             });

//             expect(errorMessage).toBe(reason);
//         });

//         it('should handle error when socket response indicates join failed', () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             mockUserRoleService.isCreator.and.returnValue(false);
//             const roomId = 'room-123';
//             mockErrorHandlerService.validateRoomId.and.returnValue([roomId, null]);

//             const params: CharacterCreationParams = {
//                 playerId: 'player-123',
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

//             const mockResponse = {
//                 isJoined: false,
//                 reason: RoomFailureReason.RoomNotFound,
//             };

//             mockSocketService.completeCharacterCreation.and.returnValue(of(mockResponse));
//             mockErrorHandlerService.handleOperationError.and.returnValue(throwError(() => new Error('Handled error')));

//             let errorCaught = false;
//             service.completeCharacterCreation(params).subscribe({
//                 error: () => {
//                     errorCaught = true;
//                 },
//             });

//             expect(errorCaught).toBeTrue();
//             expect(mockErrorHandlerService.handleOperationError).toHaveBeenCalled();
//         });

//         it('should handle error when socket ID is not available', () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             mockUserRoleService.isCreator.and.returnValue(false);
//             const roomId = 'room-123';
//             mockErrorHandlerService.validateRoomId.and.returnValue([roomId, null]);

//             const params: CharacterCreationParams = {
//                 playerId: 'player-123',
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

//             const mockResponse = {
//                 isJoined: true,
//                 hostId: 'host-123',
//             };

//             mockSocketClientService.getSocketId.and.returnValue(undefined);
//             mockSocketService.completeCharacterCreation.and.returnValue(of(mockResponse));
//             mockErrorHandlerService.handleOperationError.and.returnValue(throwError(() => new Error('Handled error')));

//             let errorCaught = false;
//             service.completeCharacterCreation(params).subscribe({
//                 error: () => {
//                     errorCaught = true;
//                 },
//             });

//             expect(errorCaught).toBeTrue();
//             expect(mockErrorHandlerService.handleOperationError).toHaveBeenCalled();
//         });

//         it('should handle socket service errors', () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);
//             mockUserRoleService.isCreator.and.returnValue(false);
//             const roomId = 'room-123';
//             mockErrorHandlerService.validateRoomId.and.returnValue([roomId, null]);

//             const params: CharacterCreationParams = {
//                 playerId: 'player-123',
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

//             mockSocketService.completeCharacterCreation.and.returnValue(throwError(() => new Error('Socket error')));
//             mockErrorHandlerService.handleOperationError.and.returnValue(throwError(() => new Error('Handled error')));

//             let errorCaught = false;
//             service.completeCharacterCreation(params).subscribe({
//                 error: () => {
//                     errorCaught = true;
//                 },
//             });

//             expect(errorCaught).toBeTrue();
//             expect(mockErrorHandlerService.handleOperationError).toHaveBeenCalled();
//         });
//     });

//     describe('startLiveSession', () => {
//         it('should successfully start a live session', () => {
//             mockErrorHandlerService.validateIsCreator.and.returnValue(null);
//             mockLobbyStateService.clearErrorCode.and.stub();
//             const roomId = 'room-123';

//             const mockResponse = {
//                 success: true,
//             };

//             mockSocketService.startLiveSession.and.returnValue(of(mockResponse));

//             const result = service.startLiveSession(roomId);

//             expect(mockLobbyStateService.clearErrorCode).toHaveBeenCalled();
//             expect(mockErrorHandlerService.validateIsCreator).toHaveBeenCalled();
//             expect(mockSocketService.startLiveSession).toHaveBeenCalledWith(roomId);

//             let completed = false;
//             result.subscribe({
//                 next: () => {
//                     completed = true;
//                 },
//             });
//             expect(completed).toBeTrue();
//         });

//         it('should return error observable when creator role validation fails', () => {
//             const mockError = new Observable<never>();
//             mockErrorHandlerService.validateIsCreator.and.returnValue(mockError);

//             const result = service.startLiveSession('room-123');

//             expect(result).toBe(mockError);
//             expect(mockSocketService.startLiveSession).not.toHaveBeenCalled();
//         });

//         it('should throw error with ServerError if response.success is false and no reason is provided in startLiveSession', () => {
//             mockErrorHandlerService.validateIsCreator.and.returnValue(null);
//             const roomId = 'room-666';

//             const mockResponse = {
//                 success: false,
//                 // no reason provided
//             };

//             mockSocketService.startLiveSession.and.returnValue(of(mockResponse));
//             mockErrorHandlerService.handleOperationError.and.callFake((error: Error) => throwError(() => error));

//             let errorMessage: string | undefined;
//             service.startLiveSession(roomId).subscribe({
//                 error: (err) => {
//                     errorMessage = err.message;
//                 },
//             });

//             expect(errorMessage).toBe(RoomFailureReason.ServerError);
//         });

//         it('should attach the provided reason to error in startLiveSession', () => {
//             mockErrorHandlerService.validateIsCreator.and.returnValue(null);
//             const roomId = 'room-777';
//             const reason = StartGameFailureReason.NotEnoughPlayers;
//             const mockResponse = {
//                 success: false,
//                 reason,
//             };

//             mockSocketService.startLiveSession.and.returnValue(of(mockResponse));
//             mockErrorHandlerService.handleOperationError.and.callFake((error: Error & { reason?: string }) => throwError(() => error));

//             let errorObj: (Error & { reason?: string }) | undefined;
//             service.startLiveSession(roomId).subscribe({
//                 error: (err) => {
//                     errorObj = err;
//                 },
//             });

//             expect(errorObj?.message).toBe(reason);
//             expect(errorObj?.reason).toBe(reason);
//         });

//         it('should handle socket service errors', () => {
//             mockErrorHandlerService.validateIsCreator.and.returnValue(null);
//             const roomId = 'room-123';

//             mockSocketService.startLiveSession.and.returnValue(throwError(() => new Error('Socket error')));
//             mockErrorHandlerService.handleOperationError.and.returnValue(throwError(() => new Error('Handled error')));

//             let errorCaught = false;
//             service.startLiveSession(roomId).subscribe({
//                 error: () => {
//                     errorCaught = true;
//                 },
//             });

//             expect(errorCaught).toBeTrue();
//             expect(mockErrorHandlerService.handleOperationError).toHaveBeenCalled();
//         });
//     });

//     describe('validateCreatorRole', () => {
//         it('should return null when user is creator', () => {
//             mockErrorHandlerService.validateIsCreator.and.returnValue(null);

//             const result = (service as unknown).validateCreatorRole();

//             expect(result).toBeNull();
//             expect(mockErrorHandlerService.validateIsCreator).toHaveBeenCalled();
//         });

//         it('should return error observable when user is not creator', () => {
//             const mockError = new Observable<never>();
//             mockErrorHandlerService.validateIsCreator.and.returnValue(mockError);

//             const result = (service as unknown).validateCreatorRole();

//             expect(result).toBe(mockError);
//         });
//     });

//     describe('validateParticipantRole', () => {
//         it('should return null when user is participant', () => {
//             mockUserRoleService.isParticipant.and.returnValue(true);

//             const result = (service as unknown).validateParticipantRole();

//             expect(result).toBeNull();
//             expect(mockUserRoleService.isParticipant).toHaveBeenCalled();
//         });

//         it('should return error observable when user is not participant', () => {
//             mockUserRoleService.isParticipant.and.returnValue(false);
//             const mockError = new Observable<never>();
//             mockErrorHandlerService.handleError.and.returnValue(mockError);

//             const result = (service as unknown).validateParticipantRole();

//             expect(result).toBe(mockError);
//             expect(mockErrorHandlerService.handleError).toHaveBeenCalledWith(RoomFailureReason.PlayerAlreadyInRoom);
//         });
//     });
// });
