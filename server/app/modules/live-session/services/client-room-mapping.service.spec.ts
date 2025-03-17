import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ClientRoomMappingService } from './client-room-mapping.service';

describe('ClientRoomMappingService', () => {
    let service: ClientRoomMappingService;
    let loggerSpy: jest.SpyInstance;

    // Test constants
    const TEST_CLIENT_ID = 'test-client-id';
    const TEST_ROOM_ID = 'test-room-id';
    const TEST_CLIENT_ID_2 = 'test-client-id-2';
    const TEST_ROOM_ID_2 = 'test-room-id-2';

    beforeEach(async () => {
        // Spy on the logger methods
        loggerSpy = jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);

        // Create a testing module
        const module: TestingModule = await Test.createTestingModule({
            providers: [ClientRoomMappingService],
        }).compile();

        service = module.get<ClientRoomMappingService>(ClientRoomMappingService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('registerClientRoomMapping', () => {
        it('should register a client to a room', () => {
            service.registerClientRoomMapping(TEST_CLIENT_ID, TEST_ROOM_ID);

            // Check the room is correctly mapped
            expect(service.getClientRoom(TEST_CLIENT_ID)).toBe(TEST_ROOM_ID);

            // Check the log message
            expect(loggerSpy).toHaveBeenCalledWith(`Registered client ${TEST_CLIENT_ID} to room ${TEST_ROOM_ID}`);
        });

        it('should update the mapping if client already registered', () => {
            // Register client to first room
            service.registerClientRoomMapping(TEST_CLIENT_ID, TEST_ROOM_ID);

            // Then register to a different room
            service.registerClientRoomMapping(TEST_CLIENT_ID, TEST_ROOM_ID_2);

            // Check the mapping was updated
            expect(service.getClientRoom(TEST_CLIENT_ID)).toBe(TEST_ROOM_ID_2);
        });
    });

    describe('removeClientRoomMapping', () => {
        it('should remove a client mapping', () => {
            // First register the client
            service.registerClientRoomMapping(TEST_CLIENT_ID, TEST_ROOM_ID);

            // Then remove it
            service.removeClientRoomMapping(TEST_CLIENT_ID);

            // Check the mapping is gone
            expect(service.getClientRoom(TEST_CLIENT_ID)).toBeUndefined();

            // Check the log message
            expect(loggerSpy).toHaveBeenCalledWith(`Removed client ${TEST_CLIENT_ID} from room ${TEST_ROOM_ID}`);
        });

        it('should handle removing a non-existent client mapping', () => {
            // Remove a client that was never registered
            service.removeClientRoomMapping('non-existent-client');

            // Check a log message was generated with 'unknown' room
            expect(loggerSpy).toHaveBeenCalledWith('Removed client non-existent-client from room unknown');
        });
    });

    describe('getClientRoom', () => {
        it('should return the room ID for a registered client', () => {
            // Register a client
            service.registerClientRoomMapping(TEST_CLIENT_ID, TEST_ROOM_ID);

            // Get the room
            const room = service.getClientRoom(TEST_CLIENT_ID);

            // Check the result
            expect(room).toBe(TEST_ROOM_ID);
        });

        it('should return undefined for an unregistered client', () => {
            // Get room for unregistered client
            const room = service.getClientRoom('unregistered-client');

            // Check the result
            expect(room).toBeUndefined();
        });
    });

    describe('markIntentionalDisconnect', () => {
        it('should mark a client as intentionally disconnecting', () => {
            // Mark the client
            service.markIntentionalDisconnect(TEST_CLIENT_ID);

            // Check the client is marked
            expect(service.isIntentionalDisconnect(TEST_CLIENT_ID)).toBe(true);

            // Check the log message
            expect(loggerSpy).toHaveBeenCalledWith(`Marked client ${TEST_CLIENT_ID} as intentionally disconnecting`);
        });
    });

    describe('isIntentionalDisconnect', () => {
        it('should return true for a client marked as intentionally disconnecting', () => {
            // Mark the client
            service.markIntentionalDisconnect(TEST_CLIENT_ID);

            // Check the result
            const result = service.isIntentionalDisconnect(TEST_CLIENT_ID);

            // Should be true
            expect(result).toBe(true);

            // Should remove the client from the set
            expect(service.isIntentionalDisconnect(TEST_CLIENT_ID)).toBe(false);
        });

        it('should return false for a client not marked as intentionally disconnecting', () => {
            // Check for a client that was never marked
            const result = service.isIntentionalDisconnect('unmarked-client');

            // Should be false
            expect(result).toBe(false);
        });

        it('should remove the client from the set after checking', () => {
            // Mark the client
            service.markIntentionalDisconnect(TEST_CLIENT_ID);

            // First check should return true
            expect(service.isIntentionalDisconnect(TEST_CLIENT_ID)).toBe(true);

            // Second check should return false as it should have been removed
            expect(service.isIntentionalDisconnect(TEST_CLIENT_ID)).toBe(false);
        });
    });
});
