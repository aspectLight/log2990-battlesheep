import { inject, Injectable, signal } from '@angular/core';
import { MESSAGE_ID_CONFIG } from '@app/constants/chat.constants';
import { DisplayChatMessage } from '@app/interfaces/communication/chat.interface';
import { ChatPlayerContextService } from '@app/services/chat-player-context/chat-player-context.service';
import { ChatRoomSocketService } from '@app/services/chat-room-socket/chat-room-socket.service';
import { MessageType } from '@app/types/chat.type';
import { ChatMessageDto, ChatMessageRequestDto } from '@common/dtos/chat-event.dto';

@Injectable({
    providedIn: 'root',
})
export class ChatRoomService {
    readonly messages = signal<MessageType[]>([]);
    private isTransitioningToGame = false;

    private readonly socketService = inject(ChatRoomSocketService);
    private readonly chatPlayerContext = inject(ChatPlayerContextService);

    constructor() {
        this.setupMessageListener();
    }

    sendMessage(content: string): boolean {
        const messageDto = this.createChatMessageRequestDto(content);
        if (!messageDto) return false;

        this.socketService.sendMessage(messageDto);
        return true;
    }

    markTransitioningToGame(): void {
        this.isTransitioningToGame = true;
    }

    clearMessagesUnlessTransitioning(): void {
        if (this.isTransitioningToGame) {
            this.isTransitioningToGame = false;
            return;
        }

        this.clearMessages();
    }

    clearMessages(): void {
        this.messages.set([]);
    }

    private setupMessageListener(): void {
        this.socketService.onMessageReceived().subscribe((response) => {
            const displayMessage: DisplayChatMessage = this.mapToDisplayMessage(response.chatMessage, response.senderId);
            const playerName = this.chatPlayerContext.getPlayerName(response.senderId);
            const messageWithStaticName: DisplayChatMessage = {
                ...displayMessage,
                senderName: playerName,
            };
            this.messages.update((messages) => [...messages, messageWithStaticName]);
        });
    }

    private mapToDisplayMessage(dto: ChatMessageDto, senderId: string): DisplayChatMessage {
        return {
            id: dto.id,
            content: dto.content,
            timestamp: new Date(dto.timestamp),
            senderId,
        };
    }

    private createChatMessageRequestDto(content: string): ChatMessageRequestDto | null {
        const channelId = this.chatPlayerContext.getChannelId();

        return !channelId
            ? null
            : {
                  channelId,
                  chatMessage: {
                      id: `${Date.now()}-${Math.random().toString(MESSAGE_ID_CONFIG.radix).substring(2, MESSAGE_ID_CONFIG.length)}`,
                      content,
                      timestamp: new Date(),
                  },
              };
    }
}
