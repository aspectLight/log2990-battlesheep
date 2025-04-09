// import { TestBed } from '@angular/core/testing';
// import { CompleteLobbyParticipant } from '@app/models/participants';
// import { SocketClientService } from '@app/services/socket-client.service';
// import { RoomFailureReason } from '@common/dtos/room-event.dto';
// import { Observable } from 'rxjs';
// import { LobbyErrorHandlerService } from './lobby-error-handler.service';
// import { LobbyStateService } from './lobby-state.service';

// describe('LobbyErrorHandlerService', () => {
//     let service: LobbyErrorHandlerService;
//     let mockLobbyStateService: jasmine.SpyObj<LobbyStateService>;
//     let mockSocketClientService: jasmine.SpyObj<SocketClientService>;

//     beforeEach(() => {
//         mockLobbyStateService = jasmine.createSpyObj('LobbyStateService', ['setErrorCode', 'roomId', 'isHost', 'currentPlayerId', 'players']);

//         mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['getSocketId']);

//         TestBed.configureTestingModule({
//             providers: [
//                 LobbyErrorHandlerService,
//                 { provide: LobbyStateService, useValue: mockLobbyStateService },
//                 { provide: SocketClientService, useValue: mockSocketClientService },
//             ],
//         });

//         service = TestBed.inject(LobbyErrorHandlerService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('handleError', () => {
//         it('should set error code in lobby state and return observable with error', () => {
//             const errorCode = RoomFailureReason.RoomNotFound;
//             mockLobbyStateService.setErrorCode.and.returnValue();

//             const result = service.handleError(errorCode);

//             expect(mockLobbyStateService.setErrorCode).toHaveBeenCalledWith(errorCode);

//             let error: unknown = null;
//             result.subscribe({
//                 error: (err) => {
//                     error = err;
//                 },
//             });

//             expect(error).toBeTruthy();
//             expect((error as Error).message).toBe(errorCode);
//         });
//     });

//     describe('handleOperationError', () => {
//         it('should handle error when error is an Error object containing a RoomFailureReason', () => {
//             const errorReason = RoomFailureReason.RoomNotFound;
//             const error = new Error(errorReason);

//             const result = service.handleOperationError(error);

//             expect(mockLobbyStateService.setErrorCode).toHaveBeenCalledWith(errorReason);

//             let resultError: unknown = null;
//             result.subscribe({
//                 error: (err) => {
//                     resultError = err;
//                 },
//             });

//             expect(resultError).toBeTruthy();
//             expect((resultError as Error).message).toBe(errorReason);
//         });

//         it('should use default error when error message does not contain a RoomFailureReason', () => {
//             const error = new Error('Some unknown error');
//             const defaultError = RoomFailureReason.ServerError;

//             const result = service.handleOperationError(error, defaultError);

//             expect(mockLobbyStateService.setErrorCode).toHaveBeenCalledWith(defaultError);

//             let resultError: unknown = null;
//             result.subscribe({
//                 error: (err) => {
//                     resultError = err;
//                 },
//             });

//             expect(resultError).toBeTruthy();
//             expect((resultError as Error).message).toBe(defaultError);
//         });

//         it('should handle error when error is not an Error object', () => {
//             const errorObject = { message: 'Error object' };
//             const defaultError = RoomFailureReason.ServerError;

//             const result = service.handleOperationError(errorObject, defaultError);

//             expect(mockLobbyStateService.setErrorCode).toHaveBeenCalledWith(defaultError);

//             let resultError: unknown = null;
//             result.subscribe({
//                 error: (err) => {
//                     resultError = err;
//                 },
//             });

//             expect(resultError).toBeTruthy();
//             expect((resultError as Error).message).toBe(defaultError);
//         });

//         it('should use provided default error when specified', () => {
//             const error = new Error('Some unknown error');
//             const customDefaultError = RoomFailureReason.NotAdmin;

//             const result = service.handleOperationError(error, customDefaultError);

//             expect(mockLobbyStateService.setErrorCode).toHaveBeenCalledWith(customDefaultError);

//             let resultError: unknown = null;
//             result.subscribe({
//                 error: (err) => {
//                     resultError = err;
//                 },
//             });

//             expect(resultError).toBeTruthy();
//             expect((resultError as Error).message).toBe(customDefaultError);
//         });
//     });

//     describe('validateSocketId', () => {
//         it('should return socket id when it exists', () => {
//             const socketId = 'socket-123';
//             mockSocketClientService.getSocketId.and.returnValue(socketId);

//             const [result, error] = service.validateSocketId();

//             expect(result).toBe(socketId);
//             expect(error).toBeNull();
//             expect(mockSocketClientService.getSocketId).toHaveBeenCalled();
//         });

//         it('should return error when socket id does not exist', () => {
//             mockSocketClientService.getSocketId.and.returnValue(undefined);
//             spyOn(service, 'handleError').and.returnValue(new Observable());

//             const [result, error] = service.validateSocketId();

//             expect(result).toBe('');
//             expect(error).toBeTruthy();
//             expect(service.handleError).toHaveBeenCalledWith(RoomFailureReason.ServerError);
//         });
//     });

//     describe('validateRoomId', () => {
//         it('should return room id when it exists', () => {
//             const roomId = 'room-123';
//             mockLobbyStateService.roomId.and.returnValue(roomId);

//             const [result, error] = service.validateRoomId();

//             expect(result).toBe(roomId);
//             expect(error).toBeNull();
//         });

//         it('should return error when room id does not exist', () => {
//             mockLobbyStateService.roomId.and.returnValue(null);
//             spyOn(service, 'handleError').and.returnValue(new Observable());

//             const [result, error] = service.validateRoomId();

//             expect(result).toBe('');
//             expect(error).toBeTruthy();
//             expect(service.handleError).toHaveBeenCalledWith(RoomFailureReason.RoomNotFound);
//         });
//     });

//     describe('validateIsCreator', () => {
//         it('should return null when user is host', () => {
//             mockLobbyStateService.isHost.and.returnValue(true);

//             const result = service.validateIsCreator();

//             expect(result).toBeNull();
//         });

//         it('should return error observable when user is not host', () => {
//             mockLobbyStateService.isHost.and.returnValue(false);
//             spyOn(service, 'handleError').and.returnValue(new Observable());

//             const result = service.validateIsCreator();

//             expect(result).toBeTruthy();
//             expect(service.handleError).toHaveBeenCalledWith(RoomFailureReason.NotAdmin);
//         });
//     });

//     describe('validateIsParticipant', () => {
//         it('should return null when user is a participant', () => {
//             const playerId = 'player-123';
//             const mockPlayers: CompleteLobbyParticipant[] = [
//                 {
//                     id: playerId,
//                     name: 'Test Player',
//                     avatar: 'blue-warrior' as unknown,
//                     attributeModifier: 'health' as unknown,
//                     attributes: {} as unknown,
//                 },
//             ];

//             mockLobbyStateService.currentPlayerId.and.returnValue(playerId);
//             mockLobbyStateService.players.and.returnValue(mockPlayers);

//             const result = service.validateIsParticipant();

//             expect(result).toBeNull();
//         });

//         it('should return error observable when user is not a participant', () => {
//             const playerId = 'player-123';
//             const mockPlayers: CompleteLobbyParticipant[] = [
//                 {
//                     id: 'other-player',
//                     name: 'Other Player',
//                     avatar: 'blue-warrior' as unknown,
//                     attributeModifier: 'health' as unknown,
//                     attributes: {} as unknown,
//                 },
//             ];

//             mockLobbyStateService.currentPlayerId.and.returnValue(playerId);
//             mockLobbyStateService.players.and.returnValue(mockPlayers);
//             spyOn(service, 'handleError').and.returnValue(new Observable());

//             const result = service.validateIsParticipant();

//             expect(result).toBeTruthy();
//             expect(service.handleError).toHaveBeenCalledWith(RoomFailureReason.PlayerAlreadyInRoom);
//         });
//     });
// });
