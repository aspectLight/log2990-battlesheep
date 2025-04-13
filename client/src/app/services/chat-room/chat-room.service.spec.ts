/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { CHAT_ROOM_MESSAGES } from '@app/constants/chat.constants';
import { DisplayChatMessage, SystemMessage } from '@app/interfaces/communication/chat.interface';
import { ChatPlayerContextService } from '@app/services/chat-player-context/chat-player-context.service';
import { ChatRoomSocketService } from '@app/services/chat-room-socket/chat-room-socket.service';
import { MessageType } from '@app/types/chat.type';
import { ChatMessageDto, ChatMessageResponseDto } from '@common/dtos/chat-event.dto';
import { of } from 'rxjs';
import { ChatRoomService } from './chat-room.service';

fdescribe('ChatRoomService', () => {
    let service: ChatRoomService;
    let chatPlayerContextMock: jasmine.SpyObj<ChatPlayerContextService>;
    let chatRoomSocketMock: jasmine.SpyObj<ChatRoomSocketService>;

    // Mock data
    const mockChannelId = 'test-channel';
    const mockPlayerId = 'player-123';
    const mockMessageContent = 'Hello, world!';
    const mockTimestamp = new Date();

    beforeEach(() => {
        // Create mock services
        chatPlayerContextMock = jasmine.createSpyObj('ChatPlayerContextService', ['isUserAlone', 'getChannelId', 'getCurrentPlayerId']);
        chatRoomSocketMock = jasmine.createSpyObj('ChatRoomSocketService', ['sendMessage', 'onMessageReceived']);

        // Set up default spy behaviors
        chatPlayerContextMock.isUserAlone.and.returnValue(false);
        chatPlayerContextMock.getChannelId.and.returnValue(mockChannelId);
        chatPlayerContextMock.getCurrentPlayerId.and.returnValue(mockPlayerId);

        chatRoomSocketMock.onMessageReceived.and.returnValue(of());

        TestBed.configureTestingModule({
            providers: [
                ChatRoomService,
                { provide: ChatPlayerContextService, useValue: chatPlayerContextMock },
                { provide: ChatRoomSocketService, useValue: chatRoomSocketMock },
            ],
        });

        service = TestBed.inject(ChatRoomService);

        // Reset the messages signal to empty array before each test
        service.messages.set([]);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('sendMessage', () => {
        it('should add system message when user is alone', () => {
            // Arrange
            chatPlayerContextMock.isUserAlone.and.returnValue(true);
            const messagesBefore = service.messages();

            // Act
            const result = service.sendMessage(mockMessageContent);
            const messagesAfter = service.messages();

            // Assert
            expect(result).toBeTrue();
            expect(messagesBefore.length).toBe(0);
            expect(messagesAfter.length).toBe(1);

            const systemMessage = messagesAfter[0] as SystemMessage;
            expect(systemMessage.isSystem).toBeTrue();
            expect(systemMessage.content).toBe(CHAT_ROOM_MESSAGES.userAlone);
            expect(chatRoomSocketMock.sendMessage).not.toHaveBeenCalled();
        });

        it('should send message through socket service when channel ID is available', () => {
            // Act
            const result = service.sendMessage(mockMessageContent);

            // Assert
            expect(result).toBeTrue();
            expect(chatRoomSocketMock.sendMessage).toHaveBeenCalledWith(
                jasmine.objectContaining({
                    channelId: mockChannelId,
                    chatMessage: jasmine.objectContaining({
                        content: mockMessageContent,
                    }),
                }),
            );
        });

        it('should return false when channel ID is not available', () => {
            // Arrange
            chatPlayerContextMock.getChannelId.and.returnValue(null);

            // Act
            const result = service.sendMessage(mockMessageContent);

            // Assert
            expect(result).toBeFalse();
            expect(chatRoomSocketMock.sendMessage).not.toHaveBeenCalled();
        });
    });

    describe('markTransitioningToGame', () => {
        it('should set isTransitioningToGame to true', () => {
            // Act
            service.markTransitioningToGame();

            // Assert - use private property access to verify state change
            expect((service as any).isTransitioningToGame).toBeTrue();
        });
    });

    describe('clearMessagesUnlessTransitioning', () => {
        it('should not clear messages when transitioning to game', () => {
            // Arrange
            const mockMessage: DisplayChatMessage = {
                id: '1',
                content: 'Test message',
                timestamp: new Date(),
                senderId: 'test-sender',
            };
            service.messages.set([mockMessage]);
            service.markTransitioningToGame();

            // Act
            service.clearMessagesUnlessTransitioning();

            // Assert
            expect(service.messages().length).toBe(1);
            expect((service as any).isTransitioningToGame).toBeFalse(); // Should reset flag
        });

        it('should clear messages when not transitioning to game', () => {
            // Arrange
            const mockMessage: DisplayChatMessage = {
                id: '1',
                content: 'Test message',
                timestamp: new Date(),
                senderId: 'test-sender',
            };
            service.messages.set([mockMessage]);

            // Act
            service.clearMessagesUnlessTransitioning();

            // Assert
            expect(service.messages().length).toBe(0);
        });
    });

    describe('clearMessages', () => {
        it('should clear all messages', () => {
            // Arrange
            const mockMessages: MessageType[] = [
                {
                    id: '1',
                    content: 'Test message 1',
                    timestamp: new Date(),
                    senderId: 'test-sender',
                } as DisplayChatMessage,
                {
                    id: '2',
                    content: 'Test message 2',
                    timestamp: new Date(),
                    isSystem: true,
                } as SystemMessage,
            ];
            service.messages.set(mockMessages);

            // Act
            service.clearMessages();

            // Assert
            expect(service.messages().length).toBe(0);
        });
    });

    describe('message reception', () => {
        it('should add received messages to the messages array', () => {
            // Arrange
            const mockChatMessage: ChatMessageDto = {
                id: 'msg-123',
                content: 'Hello from server',
                timestamp: mockTimestamp,
            };

            const mockResponse: ChatMessageResponseDto = {
                chatMessage: mockChatMessage,
                senderId: 'sender-456',
            };

            // Reset TestBed and reconfigure with our message response
            TestBed.resetTestingModule();
            chatRoomSocketMock = jasmine.createSpyObj('ChatRoomSocketService', ['sendMessage', 'onMessageReceived']);
            chatPlayerContextMock = jasmine.createSpyObj('ChatPlayerContextService', ['isUserAlone', 'getChannelId', 'getCurrentPlayerId']);

            // Configure mocks with the specific response we want to test
            chatRoomSocketMock.onMessageReceived.and.returnValue(of(mockResponse));

            TestBed.configureTestingModule({
                providers: [
                    ChatRoomService,
                    { provide: ChatPlayerContextService, useValue: chatPlayerContextMock },
                    { provide: ChatRoomSocketService, useValue: chatRoomSocketMock },
                ],
            });

            // Get the service through TestBed instead of 'new'
            service = TestBed.inject(ChatRoomService);

            // Assert
            expect(service.messages().length).toBe(1);

            const receivedMessage = service.messages()[0] as DisplayChatMessage;
            expect(receivedMessage.id).toBe(mockChatMessage.id);
            expect(receivedMessage.content).toBe(mockChatMessage.content);
            expect(receivedMessage.senderId).toBe(mockResponse.senderId);
        });
    });

    describe('addSystemMessage', () => {
        it('should add a system message to the messages array', () => {
            // Arrange
            const systemMessage = 'System notification';

            // Act
            (service as any).addSystemMessage(systemMessage);

            // Assert
            expect(service.messages().length).toBe(1);

            const message = service.messages()[0] as SystemMessage;
            expect(message.isSystem).toBeTrue();
            expect(message.content).toBe(systemMessage);
        });
    });
});
