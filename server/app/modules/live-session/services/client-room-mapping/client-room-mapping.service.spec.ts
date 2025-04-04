import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ClientRoomMappingService } from './client-room-mapping.service';

describe('ClientRoomMappingService', () => {
    let service: ClientRoomMappingService;
    let loggerMock: jest.SpyInstance;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [ClientRoomMappingService],
        }).compile();

        service = module.get<ClientRoomMappingService>(ClientRoomMappingService);
        loggerMock = jest.spyOn(Logger.prototype, 'debug').mockImplementation(jest.fn());
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('client room mapping', () => {
        const clientId = 'test-client-id';
        const roomId = 'test-room-id';

        it('should register a client-room mapping', () => {
            // Arrange
            // Act
            service.registerClientRoomMapping(clientId, roomId);

            // Assert
            expect(service.getClientRoom(clientId)).toBe(roomId);
            expect(loggerMock).toHaveBeenCalledWith(expect.stringContaining('Registered client'));
        });

        it('should remove a client-room mapping', () => {
            // Arrange
            service.registerClientRoomMapping(clientId, roomId);

            // Act
            service.removeClientRoomMapping(clientId);

            // Assert
            expect(service.getClientRoom(clientId)).toBeUndefined();
            expect(loggerMock).toHaveBeenCalledWith(expect.stringContaining('Removed client'));
        });

        it('should get the client socket ID if it exists', () => {
            // Arrange
            service.registerClientRoomMapping(clientId, roomId);

            // Act
            const result = service.getClientSocketId(clientId);

            // Assert
            expect(result).toBe(clientId);
        });

        it('should return undefined for non-existent client socket ID', () => {
            // Arrange
            // Act
            const result = service.getClientSocketId('non-existent-id');

            // Assert
            expect(result).toBeUndefined();
        });
    });

    describe('intentional disconnect handling', () => {
        const clientId = 'test-client-id';

        it('should mark a client as intentionally disconnecting', () => {
            // Arrange
            // Act
            service.markIntentionalDisconnect(clientId);

            // Assert
            expect(service.isIntentionalDisconnect(clientId)).toBe(true);
            expect(loggerMock).toHaveBeenCalledWith(expect.stringContaining('Marked client'));
        });

        it('should remove a client from intentional disconnects after checking', () => {
            // Arrange
            service.markIntentionalDisconnect(clientId);

            // Act
            const firstCheck = service.isIntentionalDisconnect(clientId);
            const secondCheck = service.isIntentionalDisconnect(clientId);

            // Assert
            expect(firstCheck).toBe(true);
            expect(secondCheck).toBe(false);
        });

        it('should return false for client not marked as intentionally disconnecting', () => {
            // Arrange
            // Act
            const result = service.isIntentionalDisconnect('non-existent-id');

            // Assert
            expect(result).toBe(false);
        });
    });
});
