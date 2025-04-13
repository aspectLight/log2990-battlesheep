import { DisplayChatMessage, SystemMessage } from '@app/interfaces/communication/chat.interface';
import { MessageType } from '@app/types/chat.type';
import { isRegularMessage, isSystemMessage } from './chat.guard';

fdescribe('Chat Guards', () => {
    describe('isRegularMessage', () => {
        it('should return true for a valid DisplayChatMessage', () => {
            // Arrange
            const message: DisplayChatMessage = {
                id: 'msg-123',
                content: 'Hello world',
                timestamp: new Date(),
                senderId: 'user-456',
            };

            // Act
            const result = isRegularMessage(message);

            // Assert
            expect(result).toBeTruthy();
        });

        it('should return false for a SystemMessage', () => {
            // Arrange
            const message: SystemMessage = {
                id: 'system-123',
                content: 'Player joined the game',
                timestamp: new Date(),
                isSystem: true,
            };

            // Act
            const result = isRegularMessage(message);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for undefined message', () => {
            // Arrange
            const message: MessageType = undefined as unknown as MessageType;

            // Act
            const result = isRegularMessage(message);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for null message', () => {
            // Arrange
            const message: MessageType = null as unknown as MessageType;

            // Act
            const result = isRegularMessage(message);

            // Assert
            expect(result).toBeFalsy();
        });
    });

    describe('isSystemMessage', () => {
        it('should return true for a valid SystemMessage', () => {
            // Arrange
            const message: SystemMessage = {
                id: 'system-123',
                content: 'Player joined the game',
                timestamp: new Date(),
                isSystem: true,
            };

            // Act
            const result = isSystemMessage(message);

            // Assert
            expect(result).toBeTruthy();
        });

        it('should return false for a DisplayChatMessage', () => {
            // Arrange
            const message: DisplayChatMessage = {
                id: 'msg-123',
                content: 'Hello world',
                timestamp: new Date(),
                senderId: 'user-456',
            };

            // Act
            const result = isSystemMessage(message);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for undefined message', () => {
            // Arrange
            const message: MessageType = undefined as unknown as MessageType;

            // Act
            const result = isSystemMessage(message);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for null message', () => {
            // Arrange
            const message: MessageType = null as unknown as MessageType;

            // Act
            const result = isSystemMessage(message);

            // Assert
            expect(result).toBeFalsy();
        });
    });
});
