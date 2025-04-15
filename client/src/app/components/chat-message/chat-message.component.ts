import { CommonModule } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { CHAT_ROOM_TIME_FORMAT_OPTIONS, CHAT_ROOM_TIME_LOCALE } from '@app/constants/chat.constants';
import { isRegularMessage } from '@app/guards/chat.guard';
import { ChatPlayerContextService } from '@app/services/chat-player-context/chat-player-context.service';
import { MessageType } from '@app/types/chat.type';

@Component({
    selector: 'app-chat-message',
    imports: [CommonModule],
    templateUrl: './chat-message.component.html',
    styleUrls: ['./chat-message.component.scss'],
})
export class ChatMessageComponent {
    isCurrentUser = computed(() => {
        const message = this.message();
        return isRegularMessage(message) ? message.senderId === this.chatPlayerContext.getCurrentPlayerId() : false;
    });

    senderName = computed(() => {
        const message = this.message();
        if (!isRegularMessage(message)) return '';
        // Use the static name if available, otherwise fall back to getting it from the context
        return message.senderName ?? this.chatPlayerContext.getPlayerName(message.senderId);
    });

    message = input.required<MessageType>();
    isRegularMessage = isRegularMessage;
    private readonly chatPlayerContext = inject(ChatPlayerContextService);

    formattedTime(date: Date): string {
        return date.toLocaleTimeString(CHAT_ROOM_TIME_LOCALE, CHAT_ROOM_TIME_FORMAT_OPTIONS);
    }
}
