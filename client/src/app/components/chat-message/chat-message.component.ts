import { CommonModule } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { CHAT_ROOM_TIME_FORMAT_OPTIONS, CHAT_ROOM_TIME_LOCALE } from '@app/constants/chat.constants';
import { isRegularMessage } from '@app/guards/chat.guard';
import { DisplayChatMessage } from '@app/interfaces/communication/chat.interface';
import { ChatPlayerContextService } from '@app/services/chat-player-context/chat-player-context.service';
import { MessageType } from '@app/types/chat.type';

@Component({
    selector: 'app-chat-message',
    imports: [CommonModule],
    templateUrl: './chat-message.component.html',
    styleUrls: ['./chat-message.component.scss'],
})
export class ChatMessageComponent {
    isCurrentUser = computed(
        () => isRegularMessage(this.message()) && (this.message() as DisplayChatMessage).senderId === this.chatPlayerContext.getCurrentPlayerId(),
    );

    senderName = computed(() => {
        if (!isRegularMessage(this.message())) return '';
        return this.chatPlayerContext.getPlayerName((this.message() as DisplayChatMessage).senderId);
    });

    isSystemMessage = computed(() => !isRegularMessage(this.message()));

    message = input.required<MessageType>();
    private readonly chatPlayerContext = inject(ChatPlayerContextService);

    formattedTime(date: Date): string {
        return date.toLocaleTimeString(CHAT_ROOM_TIME_LOCALE, CHAT_ROOM_TIME_FORMAT_OPTIONS);
    }
}
