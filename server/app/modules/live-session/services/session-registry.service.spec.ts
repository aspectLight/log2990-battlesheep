// import { GameLobby } from '@app/modules/live-session/models/lobby';
// import { BasicLobbyParticipant } from '@app/modules/live-session/models/participants';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { SessionRegistryService } from './session-registry.service';

// describe('SessionRegistryService', () => {
//     let service: SessionRegistryService;
//     let logSpy: jest.SpyInstance;

//     // Test constants
//     const TEST_CHANNEL_ID = 'test-channel-id';
//     const TEST_CHANNEL_ID_2 = 'test-channel-id-2';
//     const NON_EXISTENT_CHANNEL_ID = 'non-existent-channel';
//     const MAX_PLAYERS_DEFAULT = 4;
//     const MAX_PLAYERS_UPDATED = 6;

//     // Create a mock GameLobby for testing
//     const createMockLobby = (channelId: string): GameLobby => ({
//         channelId,
//         gameTemplateId: 'game-template-1',
//         hostId: 'host-1',
//         players: [{ id: 'player-1' } as BasicLobbyParticipant],
//         maxPlayers: MAX_PLAYERS_DEFAULT,
//     });

//     beforeEach(async () => {
//         // Mock Logger methods
//         logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
//         jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
//         jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
//         jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

//         // Create a test module with the service
//         const module: TestingModule = await Test.createTestingModule({
//             providers: [SessionRegistryService],
//         }).compile();

//         service = module.get<SessionRegistryService>(SessionRegistryService);
//     });

//     afterEach(() => {
//         jest.clearAllMocks();
//     });

//     it('should be defined', () => {
//         expect(service).toBeDefined();
//     });

//     describe('registerSession', () => {
//         it('should register a new lobby', () => {
//             // Create a mock lobby
//             const mockLobby = createMockLobby(TEST_CHANNEL_ID);

//             // Register the lobby
//             service.registerSession(TEST_CHANNEL_ID, mockLobby);

//             // Verify that the lobby was registered
//             expect(service.sessionExists(TEST_CHANNEL_ID)).toBe(true);
//             expect(service.getSession(TEST_CHANNEL_ID)).toBe(mockLobby);
//             expect(logSpy).toHaveBeenCalledWith(`Registering lobby ${TEST_CHANNEL_ID}`);
//         });

//         it('should override an existing lobby with the same ID', () => {
//             // Create two different lobbies with the same ID
//             const originalLobby = createMockLobby(TEST_CHANNEL_ID);
//             const newLobby = {
//                 ...createMockLobby(TEST_CHANNEL_ID),
//                 maxPlayers: MAX_PLAYERS_UPDATED,
//                 hostId: 'host-2',
//             };

//             // Register the original lobby
//             service.registerSession(TEST_CHANNEL_ID, originalLobby);

//             // Register the new lobby with the same ID
//             service.registerSession(TEST_CHANNEL_ID, newLobby);

//             // Verify that the new lobby replaced the original
//             const retrievedLobby = service.getSession(TEST_CHANNEL_ID);
//             expect(retrievedLobby).toBe(newLobby);
//             expect(retrievedLobby).not.toBe(originalLobby);
//             expect(retrievedLobby?.maxPlayers).toBe(MAX_PLAYERS_UPDATED);
//             expect(retrievedLobby?.hostId).toBe('host-2');
//         });
//     });

//     describe('getSession', () => {
//         it('should return the registered lobby', () => {
//             // Create and register a mock lobby
//             const mockLobby = createMockLobby(TEST_CHANNEL_ID);
//             service.registerSession(TEST_CHANNEL_ID, mockLobby);

//             // Retrieve the lobby
//             const retrievedLobby = service.getSession(TEST_CHANNEL_ID);

//             // Verify the lobby is the same one we registered
//             expect(retrievedLobby).toBe(mockLobby);
//         });

//         it('should return undefined for a non-existent lobby', () => {
//             // Try to retrieve a lobby that hasn't been registered
//             const retrievedLobby = service.getSession(NON_EXISTENT_CHANNEL_ID);

//             // Verify the result is undefined
//             expect(retrievedLobby).toBeUndefined();
//         });
//     });

//     describe('deleteSession', () => {
//         it('should delete a registered lobby and return true', () => {
//             // Create and register a mock lobby
//             const mockLobby = createMockLobby(TEST_CHANNEL_ID);
//             service.registerSession(TEST_CHANNEL_ID, mockLobby);

//             // Delete the lobby
//             const result = service.deleteSession(TEST_CHANNEL_ID);

//             // Verify the lobby was deleted and the method returned true
//             expect(result).toBe(true);
//             expect(service.sessionExists(TEST_CHANNEL_ID)).toBe(false);
//             expect(service.getSession(TEST_CHANNEL_ID)).toBeUndefined();
//             expect(logSpy).toHaveBeenCalledWith(`Deleting lobby ${TEST_CHANNEL_ID}`);
//         });

//         it('should return false when trying to delete a non-existent lobby', () => {
//             // Try to delete a lobby that hasn't been registered
//             const result = service.deleteSession(NON_EXISTENT_CHANNEL_ID);

//             // Verify the method returned false
//             expect(result).toBe(false);
//             expect(logSpy).toHaveBeenCalledWith(`Deleting lobby ${NON_EXISTENT_CHANNEL_ID}`);
//         });
//     });

//     describe('sessionExists', () => {
//         it('should return true for an existing lobby', () => {
//             // Create and register a mock lobby
//             const mockLobby = createMockLobby(TEST_CHANNEL_ID);
//             service.registerSession(TEST_CHANNEL_ID, mockLobby);

//             // Check if the lobby exists
//             const exists = service.sessionExists(TEST_CHANNEL_ID);

//             // Verify the result is true
//             expect(exists).toBe(true);
//         });

//         it('should return false for a non-existent lobby', () => {
//             // Check if a non-existent lobby exists
//             const exists = service.sessionExists(NON_EXISTENT_CHANNEL_ID);

//             // Verify the result is false
//             expect(exists).toBe(false);
//         });
//     });

//     describe('getAllSessions', () => {
//         it('should return an empty array when no lobbies are registered', () => {
//             // Get all lobbies when none have been registered
//             const lobbies = service.getAllSessions();

//             // Verify an empty array is returned
//             expect(lobbies).toEqual([]);
//             expect(lobbies.length).toBe(0);
//         });

//         it('should return all registered lobbies', () => {
//             // Create and register multiple mock lobbies
//             const mockLobby1 = createMockLobby(TEST_CHANNEL_ID);
//             const mockLobby2 = createMockLobby(TEST_CHANNEL_ID_2);

//             service.registerSession(TEST_CHANNEL_ID, mockLobby1);
//             service.registerSession(TEST_CHANNEL_ID_2, mockLobby2);

//             // Get all lobbies
//             const lobbies = service.getAllSessions();

//             // Verify all registered lobbies are returned
//             expect(lobbies.length).toBe(2);
//             expect(lobbies).toContain(mockLobby1);
//             expect(lobbies).toContain(mockLobby2);
//         });

//         it('should return a new array of lobbies', () => {
//             // Create and register a mock lobby
//             const mockLobby = createMockLobby(TEST_CHANNEL_ID);
//             service.registerSession(TEST_CHANNEL_ID, mockLobby);

//             // Get all lobbies
//             const lobbies = service.getAllSessions();

//             // Verify we got a new array (not a reference to the internal map)
//             expect(Array.isArray(lobbies)).toBe(true);

//             // Verify that modifying the returned array doesn't affect the service
//             const lobbyCount = lobbies.length;
//             lobbies.pop(); // Remove an item from the returned array

//             // Get all lobbies again and verify the count is still the same
//             const lobbiesAfterModification = service.getAllSessions();
//             expect(lobbiesAfterModification.length).toBe(lobbyCount);
//         });
//     });
// });
