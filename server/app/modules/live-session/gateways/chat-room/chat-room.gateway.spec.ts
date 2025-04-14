import { ChatMessageRequestDto, ChatSocketEvent } from '@common/dtos/chat-event.dto';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { ChatRoomGateway } from './chat-room.gateway';

describe('ChatRoomGateway', () => {
    let gateway: ChatRoomGateway;
    let mockServer: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockPlayerId = 'player123';
    const mockChatMessage = {
        id: 'msg123',
        content: 'Hello, world!',
        timestamp: new Date(),
    };
    const mockSocket = {
        id: mockPlayerId,
    } as Socket;

    const mockChatMessageRequest: ChatMessageRequestDto = {
        channelId: mockChannelId,
        chatMessage: mockChatMessage,
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [ChatRoomGateway],
        }).compile();

        gateway = module.get<ChatRoomGateway>(ChatRoomGateway);

        // Mock server
        mockServer = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
        } as unknown as Server;

        // Use reflection to set private property
        Object.defineProperty(gateway, 'server', { value: mockServer });
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('handleChatMessage', () => {
        it('should emit chat message to the channel', () => {
            // Act
            gateway.handleChatMessage(mockSocket, mockChatMessageRequest);

            // Assert
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.to(mockChannelId).emit).toHaveBeenCalledWith(
                ChatSocketEvent.ChatMessageResponse,
                expect.objectContaining({
                    chatMessage: mockChatMessage,
                    senderId: mockPlayerId,
                }),
            );
        });

        it('should use client ID as sender ID', () => {
            // Arrange
            const differentSocketId = 'different-client-id';
            const mockSocketWithDifferentId = {
                id: differentSocketId,
            } as Socket;

            // Act
            gateway.handleChatMessage(mockSocketWithDifferentId, mockChatMessageRequest);

            // Assert
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.to(mockChannelId).emit).toHaveBeenCalledWith(
                ChatSocketEvent.ChatMessageResponse,
                expect.objectContaining({
                    chatMessage: mockChatMessage,
                    senderId: differentSocketId,
                }),
            );
        });

        it('should handle empty content messages', () => {
            // Arrange
            const emptyContentMessage = {
                id: 'empty123',
                content: '',
                timestamp: new Date(),
            };
            const emptyMessageRequest: ChatMessageRequestDto = {
                channelId: mockChannelId,
                chatMessage: emptyContentMessage,
            };

            // Act
            gateway.handleChatMessage(mockSocket, emptyMessageRequest);

            // Assert
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.to(mockChannelId).emit).toHaveBeenCalledWith(
                ChatSocketEvent.ChatMessageResponse,
                expect.objectContaining({
                    chatMessage: emptyContentMessage,
                    senderId: mockPlayerId,
                }),
            );
        });

        it('should handle long content messages', () => {
            // Arrange
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            const longContent = 'A'.repeat(1000);
            const longContentMessage = {
                id: 'long123',
                content: longContent,
                timestamp: new Date(),
            };
            const longMessageRequest: ChatMessageRequestDto = {
                channelId: mockChannelId,
                chatMessage: longContentMessage,
            };

            // Act
            gateway.handleChatMessage(mockSocket, longMessageRequest);

            // Assert
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.to(mockChannelId).emit).toHaveBeenCalledWith(
                ChatSocketEvent.ChatMessageResponse,
                expect.objectContaining({
                    chatMessage: longContentMessage,
                    senderId: mockPlayerId,
                }),
            );
        });

        it('should handle messages with special characters in content', () => {
            // Arrange
            const specialContent = '!@#$%^&*()_+-={}[]|\\:;"\'<>,.?/~`';
            const specialContentMessage = {
                id: 'special123',
                content: specialContent,
                timestamp: new Date(),
            };
            const specialMessageRequest: ChatMessageRequestDto = {
                channelId: mockChannelId,
                chatMessage: specialContentMessage,
            };

            // Act
            gateway.handleChatMessage(mockSocket, specialMessageRequest);

            // Assert
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.to(mockChannelId).emit).toHaveBeenCalledWith(
                ChatSocketEvent.ChatMessageResponse,
                expect.objectContaining({
                    chatMessage: specialContentMessage,
                    senderId: mockPlayerId,
                }),
            );
        });
    });
});
